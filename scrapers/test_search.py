"""Synthetic offline tests for the public search and group bridges."""
import sys
import types
import unittest
from datetime import datetime, timezone
from unittest.mock import MagicMock, patch

import app


class SearchTests(unittest.TestCase):
    def facebook_sdk(self):
        class Denied(Exception):
            pass
        return types.SimpleNamespace(
            FacebookAccessException=Denied, LoginRequiredError=type("LoginRequiredError", (Denied,), {}),
            SessionExpiredError=type("SessionExpiredError", (Exception,), {}),
            RateLimitExceededError=type("RateLimitExceededError", (Exception,), {}),
            SchemaChangedError=type("SchemaChangedError", (Exception,), {}),
            DocIdStillInvalidError=type("DocIdStillInvalidError", (Exception,), {}),
            FacebookNotFoundError=type("FacebookNotFoundError", (Exception,), {}),
            EmptyNodeError=type("EmptyNodeError", (Exception,), {}),
            Group=MagicMock(), SearchEngine=MagicMock())

    def test_facebook_iterator_failure_stops_and_reports_without_private_detail(self):
        sdk = self.facebook_sdk()
        for source in ("fbsearch", "fbgroups"):
            for failure, status in ((sdk.RateLimitExceededError, 429), (sdk.SessionExpiredError, 401),
                                    (sdk.LoginRequiredError, 401), (sdk.FacebookAccessException, 403),
                                    (RuntimeError, 502)):
                with self.subTest(source=source, failure=failure):
                    records = MagicMock()
                    records.__iter__.side_effect = lambda: records
                    records.__next__.side_effect = failure("SYNTHETIC private detail")
                    sdk.SearchEngine.return_value.general.search.return_value = records
                    sdk.Group.from_group_id.return_value.get_posts.return_value = records
                    handler = MagicMock()
                    handler.path = "/search?source=" + source + "&q=SYNTHETIC"
                    handler.reply = lambda *args: app.Handler.reply(handler, *args)
                    with patch.dict(sys.modules, {"facebook_gql_scraper": sdk}), \
                            patch.object(app, "fb_context", return_value=(sdk, None)), \
                            patch.dict(app.os.environ, {"FACEBOOK_GROUPS": "1,2"}), \
                            patch.object(app, "secret") as secret, patch.object(app.subprocess, "run") as fallback:
                        app.Handler.do_GET(handler)
                    handler.send_response.assert_called_once_with(status)
                    records.__next__.assert_called_once()
                    secret.assert_not_called()
                    fallback.assert_not_called()
                    self.assertNotIn(b"private detail", handler.wfile.write.call_args.args[0])

    def test_facebook_lazy_failure_and_genuine_empty_search(self):
        sdk = self.facebook_sdk()
        search = sdk.SearchEngine.return_value.general.search

        class SyntheticPost:
            text = "SYNTHETIC sample post"
            failure = sdk.FacebookNotFoundError

            @property
            def owner(self):
                raise self.failure("SYNTHETIC")

        with patch.dict(sys.modules, {"facebook_gql_scraper": sdk}), \
                patch.object(app, "fb_context", return_value=(sdk, None)):
            search.return_value = []
            self.assertEqual(app.fbsearch("SYNTHETIC", "en"), [])
            search.return_value = [SyntheticPost()] * 26
            results = app.fbsearch("SYNTHETIC", "en")
            self.assertEqual(len(results), 25)
            self.assertEqual(results[0], {"text": SyntheticPost.text})
            SyntheticPost.failure = sdk.RateLimitExceededError
            with self.assertRaises(app.urllib.error.HTTPError) as caught:
                app.fbsearch("SYNTHETIC", "en")
            self.assertEqual(caught.exception.code, 429)

    def test_group_schema_compatibility_still_has_isolated_fallback(self):
        sdk = self.facebook_sdk()
        sdk.Group.from_group_id.side_effect = sdk.SchemaChangedError("SYNTHETIC")
        with patch.dict(sys.modules, {"facebook_gql_scraper": sdk}), \
                patch.object(app, "fb_context", return_value=(sdk, None)), \
                patch.dict(app.os.environ, {"FACEBOOK_GROUPS": "1"}), \
                patch.object(app, "secret", return_value="/SYNTHETIC"), \
                patch.object(app.subprocess, "run") as fallback:
            fallback.return_value.stdout = '[{"text":"SYNTHETIC group post"}]'
            self.assertEqual(app.fbgroups("", "en"), [{"text": "SYNTHETIC group post"}])
            fallback.assert_called_once()

    def test_synthetic_bridge_passes_only_supported_wait_headers(self):
        for status, value, permitted in [
                (429, "172800", True), (503, "Fri, 18 Dec 2026 12:00:00 GMT", True),
                (503, "120\r\nInjected: yes", False), (403, "120", False), (404, "120", False)]:
            handler = MagicMock()
            handler.path = "/search?source=synthetic"
            handler.reply = lambda *args: app.Handler.reply(handler, *args)
            error = app.urllib.error.HTTPError("https://synthetic.invalid", status, "private", {"Retry-After": value}, None)
            with patch.dict(app.SOURCES, {"synthetic": MagicMock(side_effect=error)}):
                app.Handler.do_GET(handler)
            handler.send_response.assert_called_once_with(502 if status == 404 else status)
            waits = [c.args[1] for c in handler.send_header.call_args_list if c.args[0] == "Retry-After"]
            self.assertEqual(waits, [value] if permitted else [])
            self.assertNotIn(b"private", handler.wfile.write.call_args.args[0])

    def test_late_groups_survive_cap(self):
        stamp = datetime.now(timezone.utc).isoformat()
        batches = [[{"group": i, "published": stamp} for _ in range(10)] for i in range(10)]
        batches[0].insert(0, {"group": 0, "published": "invalid"})
        rows = app.group_results(batches)[:50]
        self.assertEqual([r["group"] for r in rows], list(range(10)) * 5)

    def test_synthetic_group_week_inclusive(self):
        now = 1_800_000_000
        def row(hours):
            stamp = datetime.fromtimestamp(now - hours * 3600, timezone.utc)
            return {"published": stamp.isoformat(), "hours": hours}
        with patch.object(app.time, "time", return_value=now):
            rows = app.group_results([[row(169), row(168), row(48)]])
        self.assertEqual([r["hours"] for r in rows], [168, 48, 169])

    def test_week_search_empty_and_failure_are_distinct(self):
        class Failure(Exception):
            pass
        search = MagicMock()
        with patch.dict(sys.modules, {"ddgs": types.SimpleNamespace(DDGS=lambda: search),
                                      "ddgs.exceptions": types.SimpleNamespace(DDGSException=Failure)}):
            search.text.return_value = [{"title": "SYNTHETIC", "published": "2025-01-01T00:00:00Z"}]
            self.assertEqual(app.duckduckgo("SYNTHETIC", "en")[0]["published"], "2025-01-01T00:00:00Z")
            self.assertNotIn("mojeek", search.text.call_args.kwargs["backend"])
            self.assertEqual(search.text.call_args.kwargs["timelimit"], "w")
            search.text.side_effect = Failure("No results found.")
            self.assertEqual(app.duckduckgo("SYNTHETIC", "en"), [])
            search.text.side_effect = Failure("Rate limited")
            with self.assertRaises(Failure):
                app.duckduckgo("SYNTHETIC", "en")
