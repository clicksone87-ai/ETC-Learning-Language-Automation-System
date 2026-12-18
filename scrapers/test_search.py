"""Synthetic offline tests for the public search and group bridges."""
import sys
import types
import unittest
from datetime import datetime, timezone
from unittest.mock import MagicMock, patch

import app


class SearchTests(unittest.TestCase):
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
