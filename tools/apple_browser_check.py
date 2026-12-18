"""Exercise the rendered homepage in Safari and/or an iPhone Simulator on macOS."""

import argparse
import json
import queue
import re
import subprocess
import time
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

SITE = Path(__file__).resolve().parents[1] / "_site"

# Run the same check in both browsers, inside the actual top-level viewport.
# This script is added in memory only and never becomes part of the published page.
PROBE = r"""<script>
window.addEventListener('DOMContentLoaded', async () => {
  const html = document.documentElement, $ = selector => document.querySelector(selector);
  const result = {
    ua: navigator.userAgent, width: html.clientWidth, changes: 0, minContrast: 21,
    systemDark: matchMedia('(prefers-color-scheme: dark)').matches
  };
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  // Composite CSS sRGB layers directly. Reading a canvas backing store may
  // fail in Safari when a CI runner has no accelerated display.
  function over(base, color) {
    const srgb = color.startsWith('color(srgb ');
    check(srgb || /^rgba?\(/.test(color), 'Unsupported color ' + color);
    const channels = color.match(/[\d.]+(?:e-?\d+)?/g).map(Number);
    const a = channels[3] ?? 1;
    return base.map((x,i) => x*(1-a) + a*channels[i]*(srgb ? 255 : 1));
  }
  function luminance(rgb) {
    const [r,g,b] = rgb.map(x => {
      const v = x / 255;
      return v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4;
    });
    return .2126*r + .7152*g + .0722*b;
  }
  function readable(node) {
    const box = node.getBoundingClientRect();
    check(box.width && box.height && box.left >= -1 && box.right <= html.clientWidth+1 &&
          box.top >= -1 && box.bottom <= html.clientHeight+1, 'Text outside viewport');
    const layers = [];
    for (let el = node; el; el = el.parentElement) {
      const style = getComputedStyle(el);
      check(style.visibility === 'visible' && Number(style.opacity) > 0, 'Hidden text');
      layers.unshift(style.backgroundColor);
    }
    const background = layers.reduce(over, [255,255,255]);
    const style = getComputedStyle(node);
    const bg = luminance(background);
    const fg = luminance(over(background, style.webkitTextFillColor || style.color));
    const ratio = (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
    result.minContrast = Math.min(result.minContrast, ratio);
    check(ratio >= 4.5, 'Low contrast on ' + node.textContent.trim() + ': ' + ratio.toFixed(2));
  }
  try {
    const app = window.NIANSIA_APP;
    app.setMotion(false);
    for (const [theme, skin, scheme] of [
      ['dark', '', 'dark'], ['glass-night', '', 'dark'], ['sakura', 'halloween', 'dark'],
      ['dark', 'christmas', 'light'], ['sakura', 'nye', 'dark'],
      ['glass-night', 'newyear', 'light'], ['sakura', '', 'light']
    ]) {
      app.runCommand('festival off');
      app.setTheme(theme);
      if (skin) app.runCommand('festival ' + skin);
      for (const [locale, label, home] of [
        ['zh-TW', '繁', '首頁'], ['zh-CN', '简', '首页'], ['en', 'EN', 'Home']
      ]) {
        result.current = {theme, skin, locale};
        $('[data-language-menu]').click();
        await pause(120);
        const items = document.querySelectorAll('[data-language-option]');
        check(items.length === 3, 'Missing language options');
        // Safari may focus the nearest focusable ancestor on pointer down.
        // DOM click() alone skips this part of the native event sequence.
        const wrapper = $('main#quarto-document-content');
        wrapper.tabIndex = -1;
        wrapper.focus({preventScroll:true});
        check($('[data-language-menu]').getAttribute('aria-expanded') === 'true',
              'Wrapper focus dismissed the language menu');
        items.forEach(readable);
        $('[data-language-option="' + locale + '"]').click();
        await pause(150);
        const heading = $('.welcome-copy h1');
        heading.getBoundingClientRect();
        await document.fonts.ready;
        const loaded = [...document.fonts].filter(f => f.status === 'loaded');
        check(![...document.fonts].some(f => f.status === 'error'), 'Font failed to load');
        const names = loaded.map(f => f.family.replace(/["']/g,''));
        if (locale !== 'en') {
          check(names.includes('Niansia Round' + (locale === 'zh-CN' ? ' SC' : '')), 'Wrong regional UI font');
        }
        check(heading.scrollWidth <= heading.clientWidth + 1, 'Heading overflow');
        check(html.lang === locale && app.locale() === locale, 'Language did not change');
        check(html.dataset.theme === theme && (html.dataset.fskin || '') === skin,
              'Unexpected theme/skin: ' + html.dataset.theme + '/' + html.dataset.fskin);
        check(getComputedStyle(html).colorScheme === scheme, 'Unexpected color scheme');
        const text = $('[data-language-menu] span');
        check(text?.textContent.trim() === label, 'Stale language label');
        readable(text);
        const active = $(html.clientWidth <= 760
          ? '.phone-tabs [aria-current=page]' : '.explorer nav .is-current');
        check(active?.innerText.trim() === home, 'Home link was not translated');
        const pane = $('.terminal-output');
        check(html.scrollWidth <= html.clientWidth + 1 && pane.scrollWidth <= pane.clientWidth + 1,
              'Horizontal page overflow');
        result.changes++;
      }
    }
    delete result.current;
    for (const mode of ['readable','theme']) {
      app.openStyles();
      $('[data-type-mode-pick="' + mode + '"]').click();
      check(html.dataset.typeMode === mode, 'Type preference');
      const face = getComputedStyle($('.welcome-copy h1')).fontFamily;
      check(face.includes('Niansia Display') === (mode === 'theme'), 'Title type');
      app.toggleStyles(false);
    }
    result.fonts = [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family);
    result.ok = true;
  } catch (err) {
    result.error = String(err) + ' ' + String(err.stack).slice(0,600);
  }
  await fetch('/__probe', {method:'POST', body:JSON.stringify(result)});
});
</script>"""


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=str(SITE))

    def log_message(self, fmt, *args):
        pass

    def do_GET(self):
        if urlsplit(self.path).path != "/":
            return super().do_GET()
        body = self.server.page
        print("Homepage opened by", self.headers.get("User-Agent"), flush=True)
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        # Keep live stats, analytics and other third-party requests offline.
        self.send_header("Content-Security-Policy",
                         "default-src 'self'; style-src 'self' 'unsafe-inline'; "
                         "script-src 'self' 'unsafe-inline'; img-src 'self' data: blob:")
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        if (self.path != "/__probe" or self.headers.get("Origin") != self.server.origin
                or not 0 < length <= 4096):
            return self.send_error(403)
        data = json.loads(self.rfile.read(length))
        self.send_response(204)
        self.end_headers()
        self.server.results.put(data)


def simctl(*args, timeout=90):
    return subprocess.check_output(["xcrun", "simctl", *args], text=True, timeout=timeout)


def iphone():
    devices = json.loads(simctl("list", "devices", "available", "-j"))["devices"]
    runtimes = [r for r in devices if ".iOS-" in r]
    for runtime in sorted(runtimes, key=lambda r: tuple(map(int, re.findall(r"\d+", r))), reverse=True):
        for phone in devices[runtime]:
            if phone["name"].startswith("iPhone") and phone["state"] == "Shutdown":
                print(runtime, phone["name"], flush=True)
                return phone["udid"]
    raise RuntimeError("No available iPhone Simulator in the selected Xcode installation")


def run(browser):
    page = (SITE / "index.html").read_text(encoding="utf-8")
    if "</head>" not in page:
        raise RuntimeError("Expected a rendered homepage in _site")
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        server.page = page.replace("</head>", PROBE + "</head>", 1).encode()
        server.origin = f"http://127.0.0.1:{server.server_port}"
        server.results = queue.Queue()
        url = server.origin + "/?festival=off&stats=demo"
        threading.Thread(target=server.serve_forever, daemon=True).start()
        device = None
        try:
            if browser == "ios":
                device = iphone()
                simctl("boot", device)
                try:
                    simctl("bootstatus", device, timeout=180)
                except subprocess.TimeoutExpired:
                    # CoreSimulator can stall here even with a responsive SpringBoard.
                    print("Boot status timed out; checking the simulator directly", flush=True)
                simctl("ui", device, "appearance", "dark")
                # SpringBoard can still be indexing apps after bootstatus.
                # Warm up MobileSafari before forwarding the URL, retrying
                # LaunchServices timeouts only during this startup period.
                for attempt in range(3):
                    try:
                        simctl("launch", device, "com.apple.mobilesafari")
                        time.sleep(6)
                        simctl("openurl", device, url)
                        break
                    except (subprocess.TimeoutExpired, subprocess.CalledProcessError):
                        if not server.results.empty():
                            break
                        if attempt == 2:
                            raise
                        time.sleep(8)
            else:
                subprocess.run(["open", "-a", "Safari", url], check=True, timeout=30)
            try:
                result = server.results.get(timeout=90)
            except queue.Empty:
                raise RuntimeError(f"No result received from {browser} within 90 s") from None
            print(browser, json.dumps(result, ensure_ascii=False), flush=True)
            ua = result["ua"]
            if "Safari/" not in ua or "Version/" not in ua or ("iPhone" in ua) != (browser == "ios"):
                raise RuntimeError(f"Unexpected browser: {ua}")
            if browser == "ios" and not (0 < result["width"] <= 500 and result["systemDark"]):
                raise RuntimeError("Expected a portrait iPhone viewport in system dark mode")
            if not result.get("ok"):
                raise RuntimeError(result.get("error", "Missing completion flag"))
        finally:
            server.shutdown()
            if device:
                simctl("shutdown", device)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=["safari", "ios", "both"], default="both")
    choice = parser.parse_args().browser
    for name in (["safari", "ios"] if choice == "both" else [choice]):
        run(name)
