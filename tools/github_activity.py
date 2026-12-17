"""Refresh the public development dashboard. Run before rendering the site.

GH_TOKEN is optional for local use. Failed refreshes leave the checked-in
snapshot intact and return a nonzero status so scheduled deploys can stop.
"""
import json
import os
import re
import sys
import time
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

USER = "niansia"
BASE = f"https://github.com/{USER}"
OUT = Path(__file__).resolve().parents[1] / "assets/data/github-activity.json"
TAIPEI = timezone(timedelta(hours=8))
UTC = timezone.utc


def stamp(dt):
    return dt.astimezone(UTC).isoformat(timespec="seconds").replace("+00:00", "Z")


def title(text):
    # Never publish a commit body, signature, or author contact details.
    line = (text or "").strip().partition("\n")[0]
    line = re.sub(r"\S+@\S+\.\S+", "…", line)
    return " ".join(line.split())[:180]


class GitHub:
    def __init__(self):
        self.deadline = time.monotonic() + 90
        self.headers = {"Accept": "application/vnd.github+json",
                        "User-Agent": "niansia-public-dashboard"}
        token = os.getenv("GH_TOKEN")
        if token:
            self.headers["Authorization"] = "Bearer " + token

    def get(self, path, **params):
        # Construct requests locally. Never forward credentials to URLs in
        # repository metadata, release notes or pagination links.
        url = "https://api.github.com" + path + "?" + urlencode(params)
        for attempt in range(3):
            remaining = self.deadline - time.monotonic()
            if remaining <= 0:
                raise TimeoutError("Refresh took longer than 90s")
            try:
                with urlopen(Request(url, headers=self.headers), timeout=min(12, remaining)) as reply:
                    return json.load(reply)
            except HTTPError as exc:
                if exc.code == 409 and path.endswith("/commits"):
                    if b"Git Repository is empty" in exc.read():
                        return []
                if exc.code not in (500, 502, 503, 504) or attempt == 2:
                    raise
            except (URLError, TimeoutError):
                if attempt == 2:
                    raise
            time.sleep(attempt + 1)

    def pages(self, path, **params):
        page = 1
        while True:
            items = self.get(path, page=page, per_page=100, **params)
            if not isinstance(items, list):
                raise ValueError(f"Unexpected response for {path}")
            yield from items
            if len(items) < 100:
                return
            page += 1


def owned_public(repo):
    return (repo["owner"]["login"].lower() == USER and repo["visibility"] == "public"
            and not repo["private"] and not repo["fork"])


def snapshot(api, now):
    end = now.astimezone(TAIPEI).replace(microsecond=0)
    start = (end - timedelta(days=364)).replace(hour=0, minute=0, second=0)
    days = {(start.date() + timedelta(days=d)).isoformat(): 0 for d in range(365)}
    languages = Counter()
    repos, commits, releases = [], [], []

    for repo in api.pages(f"/users/{USER}/repos", type="owner"):
        if not owned_public(repo):
            continue
        name = repo["name"]
        if not re.fullmatch(r"[\w.-]+", name) or name in (".", ".."):
            raise ValueError("Unexpected repository name")
        path = f"/repos/{USER}/{name}"
        url = f"{BASE}/{name}"
        languages.update(api.get(f"{path}/languages"))

        # GitHub's profile contribution totals can include private activity.
        # Instead, count only the owner's public default-branch commit history.
        daily = Counter()
        latest = None
        history = api.pages(f"{path}/commits", author=USER, sha=repo["default_branch"],
                            since=stamp(start), until=stamp(end))
        for item in history:
            if (item.get("author") or {}).get("login", "").lower() != USER:
                continue
            commit = item["commit"]
            date = datetime.fromisoformat(commit["committer"]["date"].replace("Z", "+00:00"))
            if not start <= date <= end:
                continue
            key = date.astimezone(TAIPEI).date().isoformat()
            daily[key] += 1
            days[key] += 1
            sha = item["sha"]
            entry = {"repo": name, "sha": sha, "url": f"{url}/commit/{sha}",
                     "message": title(commit["message"]), "date": stamp(date)}
            commits.append(entry)
            if latest is None or entry["date"] > latest["date"]:
                latest = entry

        repos.append({"name": name, "url": url, "description": title(repo["description"]),
                      "language": repo["language"], "stars": repo["stargazers_count"],
                      "forks": repo["forks_count"], "pushedAt": repo["pushed_at"],
                      "commits": sum(daily.values()), "daily": dict(sorted(daily.items())),
                      "latest": latest})

        published = (r for r in api.pages(f"{path}/releases")
                     if not r["draft"] and r["published_at"])
        release = max(published, key=lambda r: r["published_at"], default=None)
        if release and release["html_url"].startswith(f"{url}/releases/"):
            releases.append({"repo": name, "tag": release["tag_name"],
                             "name": title(release["name"] or release["tag_name"]),
                             "url": release["html_url"], "date": release["published_at"]})

    if not repos or not sum(languages.values()):
        raise ValueError("Missing public repository or language data")

    return {"generatedAt": stamp(end), "from": start.date().isoformat(), "to": end.date().isoformat(),
            "days": [{"date": k, "count": v} for k, v in days.items()],
            "languages": [{"name": k, "bytes": v} for k, v in languages.most_common()],
            "repos": sorted(repos, key=lambda r: r["pushedAt"] or "", reverse=True),
            "commits": sorted(commits, key=lambda c: c["date"], reverse=True)[:20],
            "releases": sorted(releases, key=lambda r: r["date"], reverse=True)}


def main():
    try:
        data = snapshot(GitHub(), datetime.now(UTC))
        OUT.parent.mkdir(parents=True, exist_ok=True)
        tmp = OUT.with_suffix(".tmp")
        tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
                       encoding="utf-8")
        tmp.replace(OUT)
    except (OSError, ValueError, KeyError, TypeError) as exc:
        print(f"GitHub activity refresh failed ({exc}), keeping previous snapshot.", file=sys.stderr)
        return 1
    print(f"{data['generatedAt']} - {len(data['repos'])} public repositories, "
          f"{sum(d['count'] for d in data['days'])} commits in 365 days.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
