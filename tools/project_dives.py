"""Render the same hand-written walkthrough in the terminal and share pages."""
import json
from html import escape
from pathlib import Path

LABELS = {
    "en": ("Project deep dive", "Under the hood", "Where it stops", "Project overview"),
    "zh-TW": ("作品技術解析", "技術細節", "使用限制", "專案摘要"),
    "zh-CN": ("作品技术解析", "技术细节", "使用限制", "项目摘要"),
}


def load(root: Path, simplify):
    entries = {}
    for path in sorted((root / "projects_src").glob("dive-*.json")):
        for pid, versions in json.loads(path.read_text(encoding="utf-8")).items():
            if pid in entries:
                raise ValueError(f"Duplicate project dive for {pid}")
            for lang in ("en", "zh-TW"):
                article = versions[lang]
                steps = article["steps"]
                if len(steps) != 3 or not all(len(step) == 2 for step in steps):
                    raise ValueError(f"Expected three stages for {pid} ({lang})")
                fields = [article[k] for k in ("question", "story", "technical", "limit")]
                if not all(isinstance(s, str) and s.strip() for s in fields + sum(steps, [])):
                    raise ValueError(f"Empty deep-dive field in {pid} ({lang})")
            tw = versions["zh-TW"]
            versions.setdefault("zh-CN", {k: simplify(v) if isinstance(v, str)
                                           else [[simplify(s) for s in pair] for pair in v]
                                           for k, v in tw.items()})
            entries[pid] = versions
    return entries


def render(article, lang, description):
    label, technical, limit, overview = LABELS[lang]
    steps = "".join(
        f'<li><b aria-hidden="true">0{i}</b><h3>{escape(stage)}</h3><p>{escape(body)}</p></li>'
        for i, (stage, body) in enumerate(article["steps"], 1))
    return (
        '<section id="deep-dive" class="project-description project-dive" aria-labelledby="dive-title">'
        '<div class="dive-caption"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" '
        'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        '<path d="M10 3h6v10h-6zM11 1h4m-3 12v2h2v-2M10 7a7 7 0 0 0 1 14h9M4 21h16m-10-4h9"/></svg>'
        f'{label}</div><h2 id="dive-title">{escape(article["question"])}</h2>'
        f'<p class="dive-story">{escape(article["story"])}</p><ol>{steps}</ol>'
        f'<details><summary>{technical}<span aria-hidden="true"></span></summary>'
        f'<p>{escape(article["technical"])}</p>'
        f'<p><strong>{overview}</strong>{escape(description)}</p></details>'
        f'<p class="dive-limit"><strong>{limit}</strong>{escape(article["limit"])}</p></section>')
