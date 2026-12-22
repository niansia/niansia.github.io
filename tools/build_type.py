"""Refresh the redistributable type subsets. Run explicitly, not per page build.

python -m pip install fonttools==4.65.0 brotli==1.2.1
python tools/build_type.py [--cache DIRECTORY]
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import urllib.request

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / "assets/fonts"
JS = ROOT / "assets/js"
DATA = Path(__file__).with_name("type-sources.json")
CJK = re.compile(r"[\u3001-\u303f\u3400-\u9fff\uff01-\uff60]")


def source(cache, name, spec):
    file = cache / name
    if not file.is_file():
        with urllib.request.urlopen(spec["url"], timeout=180) as response:
            data = response.read()
        if sha256(data).hexdigest() != spec["sha256"]:
            raise ValueError("Unexpected download for " + name)
        file.write_bytes(data)
    if sha256(file.read_bytes()).hexdigest() != spec["sha256"]:
        raise ValueError("Check cached " + name)
    return file


def pack(path, family, file, codes, axes=None):
    f = TTFont(path, recalcTimestamp=False)
    if axes:
        instantiateVariableFont(f, axes, inplace=True)
    # Keep original copyright, trademark, licence and attribution records.
    # All derived names, including the internal family and PostScript name,
    # differ from upstream's reserved names.
    opts = subset.Options()
    opts.name_IDs = [0, 5, 7, 8, 9, 10, 11, 12, 13, 14]
    opts.name_languages = ["*"]
    opts.hinting = False
    opts.recalc_timestamp = False
    opts.layout_features = ["kern", "liga", "mark", "mkmk"]
    use = subset.Subsetter(options=opts)
    use.populate(unicodes=codes)
    use.subset(f)
    slug = family.replace(" ", "")
    for i, value in {1: family, 2: "Regular", 3: slug+"-1.0", 4: family, 6: slug+"-Regular"}.items():
        f["name"].setName(value, i, 3, 1, 0x409)
    f.flavor = "woff2"
    out = FONTS / (file + ".woff2")
    f.save(out)
    print(file, len(f.getBestCmap()), "characters,", out.stat().st_size, "bytes")
    return set(f.getBestCmap())


def extra_ranges(core, extra):
    # Firefox can start the fallback download while the primary face is
    # still loading. Group adjacent sections without spanning a core glyph.
    groups = []
    for code in sorted(extra):
        if (groups and code - groups[-1][1] <= 64 and
                core.isdisjoint(range(groups[-1][1] + 1, code))):
            groups[-1][1] = code
        else:
            groups.append([code, code])
    intervals = [f"U+{a:X}" + (f"-{b:X}" if a != b else "") for a, b in groups]
    return ",\n    ".join(",".join(intervals[i:i + 10]) for i in range(0, len(intervals), 10))



def main(cache):
    cache.mkdir(exist_ok=True, parents=True)
    for key, spec in json.loads(DATA.read_text()).items():
        item = source(cache, key, spec)
        if item.suffix == ".txt":
            notice = "\n".join(line.rstrip() for line in item.read_text("utf8").splitlines())
            (FONTS / (item.stem + "-LICENSE.txt")).write_text(notice.rstrip() + "\n", encoding="utf8", newline="\n")

    # No punctuation or Latin overlap with the CJK faces. Keep emoji,
    # arrows, equations and uncommon letters in the platform fallback.
    latin = set(range(32, 127)) | set(range(160, 256)) | set(map(ord, "’‘“”–—…"))
    pack(cache/"playpensans.ttf", "Niansia Display", "notebook", latin, {"wght": 720})
    pack(cache/"dynapuff.ttf", "Yuki Pop", "yuki-pop", latin, {"wght": 560, "wdth": 94})

    js = {p.stem: p.read_text("utf-8") for p in JS.glob("*.js")
          if p.stem not in ("cv-data", "yuki-brain", "submissions-data")}
    primary = Path(__file__).with_name("type-core.txt").read_text("utf-8")
    festivals = js["festivals"]
    headings = "".join(re.findall(r"name: \{([^}]+)\}", festivals))
    greetings = "".join(re.findall(r"(?:hello|petHint|chatTitle|petName):\s*['\"]([^'\"]+)", js["terminal-copy"]))
    # Characters for the initial shell are a separate face, so opening
    # controls or reading a new page never delays the first headline.
    ui = set(CJK.findall(primary + festivals + greetings + '結束預覽和一起慶祝结束预览庆跨年元旦节日節日歡迎欢迎'))
    pen = set(CJK.findall(headings + greetings + "嗨我是。繁简字體隨主題手寫閱讀易讀字体随主题手写阅读晚安好夢梦喵嗚呜！～？、，「」"))
    other = set(CJK.findall("".join(js.values())))
    voice = set(CJK.findall("".join(v for k,v in js.items()
                    if k in ("yuki-pet","yuki-journey","yuki-panels","yuki-acts","yuki-lines","yuki-tour",
                             "terminal-copy","festivals","seasons","engineer-eggs"))))
    sheet = ROOT / "assets/css/typefaces.css"
    css = sheet.read_text("utf-8")
    for locale, rounded in [("tc", "huninn"), ("sc", "chillround")]:
        suffix = "" if locale == "tc" else " SC"
        for key, family, src, core, all_chars in [
            ("round", "Niansia Round", rounded, ui, other),
            ("pen", "Niansia Pen", "wenkai-"+locale, pen, voice)
        ]:
            file = key + "-" + locale
            path = cache/(src+".ttf")
            primary_codes = pack(path, family+suffix, file, set(map(ord, core)))
            extra = pack(path, family+suffix+" More", file+"-more", set(map(ord, all_chars-core)))
            pattern = r'(' + file + r'-more\.woff2"[^}]+unicode-range:)[^;]+'
            css, count = re.subn(pattern, lambda m: m[1] + extra_ranges(primary_codes, extra), css)
            if count != 1:
                raise ValueError("Missing or duplicate CSS for " + file)
    sheet.write_text(css, encoding="utf8", newline="\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=Path.home()/".cache"/"niansia-type")
    main(parser.parse_args().cache)
