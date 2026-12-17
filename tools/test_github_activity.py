"""Offline checks for the public-only dashboard. Run python tools/test_github_activity.py."""
import io
import unittest
from contextlib import redirect_stderr
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, patch

from github_activity import GitHub, main, snapshot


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
