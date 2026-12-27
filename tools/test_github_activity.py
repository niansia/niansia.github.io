"""Offline checks for the public-only dashboard. Run python tools/test_github_activity.py."""
import io
import unittest
from contextlib import redirect_stderr
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, patch

from github_activity import GitHub, main, pulls, snapshot


def repo(name, **attrs):
    return dict({"name": name, "visibility": "public", "fork": False, "private": False,
                 "owner": {"login": "niansia"}, "default_branch": "main",
                 "pushed_at": None, "stargazers_count": 0, "forks_count": 0,
                 "description": None, "language": "Python"}, **attrs)


def commit(day, author="niansia"):
    return {"sha": "a" * 40, "author": {"login": author},
            "commit": {"committer": {"date": day}, "message": "Fix tests\n\nprivate body"}}


class ActivityTest(unittest.TestCase):
    def test_pages(self):
        api = GitHub()
        api.get = Mock(side_effect=[list(range(100)), [100]])
        self.assertEqual(list(api.pages("/test", author="a")), list(range(101)))
        api.get.assert_called_with("/test", author="a", page=2, per_page=100)

    def test_visibility_timezone_and_counts(self):
        class API:
            def pages(self, path, **params):
                if path == "/users/niansia/repos":
                    return [repo("a"), repo("b"), repo("fork", fork=True),
                            repo("hidden", private=True), repo("restricted", visibility="internal"),
                            repo("other", owner={"login": "somebody"})]
                if path.endswith("/commits"):
                    return [commit("2025-12-17T15:59:59Z"), commit("2025-12-17T16:00:00Z"),
                            commit("2026-12-16T16:00:00Z"), commit("2026-12-17T07:01:00Z"),
                            commit("2026-12-17T03:00:00Z", "dependabot[bot]")]
                return [{"draft": True, "published_at": None, "name": "secret"}]

            def get(self, path):
                return {"Python": 180, "CSS": 20}

            def search(self, query):
                return []

        data = snapshot(API(), datetime(2026, 12, 17, 7, tzinfo=timezone.utc))
        self.assertEqual([r["name"] for r in data["repos"]], ["a", "b"])
        self.assertEqual(data["releases"], [])
        self.assertEqual(len(data["days"]), 365)
        self.assertEqual(data["days"][0], {"date": "2025-12-18", "count": 2})
        self.assertEqual(data["days"][-1], {"date": "2026-12-17", "count": 2})
        self.assertEqual(sum(d["count"] for d in data["days"]), 4)
        self.assertEqual(data["repos"][0]["daily"], {"2025-12-18": 1, "2026-12-17": 1})
        self.assertEqual(data["repos"][0]["latest"]["message"], "Fix tests")
        self.assertEqual(data["languages"][0], {"name": "Python", "bytes": 360})
        self.assertEqual(data["pulls"], {"merged": [], "open": []})

    def test_search_pages_and_partial_results(self):
        api = GitHub()
        api.get = Mock(side_effect=[
            {"incomplete_results": False, "total_count": 101, "items": list(range(100))},
            {"incomplete_results": False, "total_count": 101, "items": [100]}])
        self.assertEqual(api.search("is:pr"), list(range(101)))
        api.get.assert_called_with("/search/issues", q="is:pr", page=2, per_page=100)
        api.get = Mock(return_value={"incomplete_results": True, "total_count": 9, "items": [1]})
        with self.assertRaises(ValueError):
            api.search("is:pr")

    def test_pulls_are_public_and_upstream(self):
        def item(repo, number, merged=None):
            return {"repository_url": f"https://api.github.com/repos/{repo}", "number": number,
                    "title": "Fix me@example.com", "body": "private", "created_at": "2026-12-01T00:00:00Z",
                    "pull_request": {"merged_at": merged}}

        api = Mock()
        api.search.side_effect = [[item("a/b", 1, "2026-12-02T00:00:00Z"), item("c/d", 2, "2026-12-03T00:00:00Z")],
                                  [item("a/b", 3)]]
        data = pulls(api, datetime(2025, 12, 28, tzinfo=timezone.utc))
        self.assertEqual([p["number"] for p in data["merged"]], [2, 1])
        self.assertEqual(data["open"], [{"repo": "a/b", "number": 3, "title": "Fix …",
                                         "url": "https://github.com/a/b/pull/3", "date": "2026-12-01T00:00:00Z"}])
        for (query,), _ in api.search.call_args_list:
            for part in ("is:public", "author:niansia", "-user:niansia", "-user:zerostel"):
                self.assertIn(part, query)
        self.assertIn("merged:>=2025-12-28", api.search.call_args_list[0][0][0])

        api.search.side_effect = [[item("niansia/secret", 4, "2026-12-02T00:00:00Z")]]
        with self.assertRaises(ValueError):
            pulls(api, datetime(2025, 12, 28, tzinfo=timezone.utc))

    def test_no_snapshot_from_empty_response(self):
        with self.assertRaises(ValueError):
            snapshot(Mock(pages=lambda *a, **kw: []), datetime.now(timezone.utc))

    def test_api_failure_keeps_snapshot(self):
        with TemporaryDirectory() as folder:
            output = Path(folder) / "github-activity.json"
            output.write_bytes(b'{"generatedAt":"previous"}')
            with patch("github_activity.OUT", output), redirect_stderr(io.StringIO()):
                with patch.object(GitHub, "get", side_effect=TimeoutError()):
                    self.assertEqual(main(), 1)
            self.assertEqual(output.read_bytes(), b'{"generatedAt":"previous"}')


if __name__ == "__main__":
    unittest.main()
