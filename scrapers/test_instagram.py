"""Synthetic, offline fixtures for the pinned Instagram hashtag response."""
import unittest
from unittest.mock import call, patch
from urllib.error import HTTPError

import app


def post(**fields):
    return {"caption": "SYNTHETIC English lesson request", "id": "123", "code": "sample", **fields}


class InstagramTests(unittest.TestCase):
    def fetch(self, *pages):
        with patch.object(app, "get_json", side_effect=pages) as fetch:
            return app.ighashtags("synthetic", "en"), fetch.call_args_list

    def test_pinned_parser_shape(self):
        link = "https://www.instagram.com/reel/sample/"
        rows, _ = self.fetch({"posts": [post(
            published_at="2024-01-01T00:00:00Z", link=link, owner={"username": "fixture"},
        )]})
        self.assertEqual(rows[0]["published"], "2024-01-01T00:00:00+00:00")
        self.assertEqual(rows[0]["url"], link)
        self.assertEqual(rows[0]["authorUrl"], "https://www.instagram.com/fixture/")

    def test_utc_and_missing_profile(self):
        for fields in ({"taken_at": 1704067200}, {"timestamp": "1704067200000"},
                       {"published_at": "2024-01-01T05:00:00+05:00"}):
            with self.subTest(fields=fields):
                rows, _ = self.fetch({"posts": [post(owner=None, **fields)]})
                self.assertEqual(rows[0]["published"], "2024-01-01T00:00:00+00:00")
                self.assertNotIn("authorUrl", rows[0])
                self.assertEqual(rows[0]["url"], "https://www.instagram.com/p/sample/")

    def test_invalid_or_missing_dates_never_use_fetch_time(self):
        bad = [None, "", {}, True, "yesterday", "2024-02-31T00:00:00Z", "2024-01-01",
               "2024-01-01T00:00:00", "2999-01-01T00:00:00Z", 10**40]
        rows, _ = self.fetch({"posts": [post()] + [post(published_at=t) for t in bad]})
        self.assertEqual(len(rows), len(bad) + 1)
        self.assertTrue(all("published" not in row for row in rows))

    def test_bounded_pagination_and_malformed_neighbors(self):
        rows, calls = self.fetch(
            {"posts": [None, post(owner="unavailable")], "next_cursor": "one", "has_more": True},
            {"posts": [post(id="234", caption={"text": "SYNTHETIC second page"})],
             "next_cursor": "two", "has_more": True},
        )
        self.assertEqual([row["externalId"] for row in rows], ["123", "234"])
        self.assertEqual(calls, [
            call(app.IG, "/hashtags/posts", tag="synthetic"),
            call(app.IG, "/hashtags/posts", tag="synthetic", cursor="one"),
        ])
        _, calls = self.fetch({"posts": [post()], "has_more": False, "next_cursor": "unused"})
        self.assertEqual(len(calls), 1)

    def test_throttling_stops_pagination(self):
        with patch.object(app, "get_json", side_effect=HTTPError(app.IG, 429, "limited", {}, None)) as fetch:
            with self.assertRaises(HTTPError):
                app.ighashtags("synthetic", "en")
            fetch.assert_called_once()

    def test_public_details_require_both_identifiers_and_obey_bound(self):
        records = [post(link=f"https://www.instagram.com/reel/sample{i}/", code=f"sample{i}",
                        id=str(i), published_at=None) for i in range(5)]
        dated = dict(published_at="2024-01-01T00:00:00Z")
        rows, calls = self.fetch({"posts": records}, dict(records[0], **dated),
                                 dict(records[1], id="other", **dated), dict(records[2], code="other", **dated))
        self.assertEqual(len(calls), 4)
        self.assertEqual(rows[0]["published"], "2024-01-01T00:00:00+00:00")
        self.assertTrue(all("published" not in row for row in rows[1:]))
        self.assertEqual(calls[1], call(app.IG, "/posts/details", timeout=25, post="sample0"))
        for status in (429, 503):
            with self.assertRaises(HTTPError):
                self.fetch({"posts": records}, HTTPError(app.IG, status, "limited", {}, None))

    def test_invalid_legacy_list_date_cannot_be_overridden_by_details(self):
        for invalid in ({"taken_at": "2999-01-01T00:00:00Z"}, {"timestamp": "invalid"}):
            rows, calls = self.fetch({"posts": [post(published_at=None,
                link="https://www.instagram.com/p/sample/", **invalid)]}, post(timestamp=1704067200))
            self.assertEqual(len(calls), 1)
            self.assertNotIn("published", rows[0])

    def test_legacy_detail_dates_keep_identity_and_publication_checks(self):
        record = post(link="https://www.instagram.com/p/sample/", published_at=None)
        for key, stamp in (("timestamp", "1704067200000"), ("taken_at", 1704067200)):
            detail = dict(record, **{key: stamp})
            rows, _ = self.fetch({"posts": [record]}, detail)
            self.assertEqual(rows[0]["published"], "2024-01-01T00:00:00+00:00")
            for override in ({"id": "other"}, {"code": "other"}, {"published_at": "2999-01-01T00:00:00Z"}):
                rows, _ = self.fetch({"posts": [record]}, dict(detail, **override))
                self.assertNotIn("published", rows[0])


if __name__ == "__main__":
    unittest.main()
