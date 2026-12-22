---
type: post
title: pnpm 明明裝好了，Python 怎麼還說找不到檔案？
date: 2026-12-22
rss_time: 22:55:00+08:00
description: 我在 Windows 上重現了 AstrBot 打包時可能碰到的 WinError 2。送出 Code Review 後，作者問我，換回原本的 npm 會怎樣？
tags: [開源貢獻, AstrBot, Code Review, Windows, Python]
---

「[方便试一下npm有这个问题吗](https://github.com/AstrBotDevs/AstrBot/pull/12126#issuecomment-7949665578)」

這是我送出 AstrBot [PR #12126 的 Code Review](https://github.com/AstrBotDevs/AstrBot/pull/12126#pullrequestreview-6458292657) 後，作者回我的問題。原本我只測了這次要換上的 pnpm，倒是沒試過把前面那個 p 拿掉。

## 連版本號都印不出來

這支 PR 要把打包流程裡的 npm 換成 pnpm。設定 `ASTRBOT_BUILD_DASHBOARD=1` 後，[打包腳本](https://github.com/AstrBotDevs/AstrBot/blob/f2a2a5b54c5bfabd97a525d9b72bd973d9571dc8/scripts/hatch_build.py#L47-L62) 會在需要時安裝前端依賴，再執行 `pnpm run build`。兩個地方都直接把 `"pnpm"` 交給 Python 的 `subprocess.run`。

我的電腦已經裝了 pnpm。我開了一個空的暫存資料夾當作 `dashboard`，把安裝和建置都換成 `--version`，先看 Python 能不能啟動它。

```python
import shutil
import subprocess

subprocess.run(["pnpm", "--version"])  # FileNotFoundError: [WinError 2]
```

換掉第一個參數，版本號就出來了。

```python
subprocess.run([shutil.which("pnpm"), "--version"])  # 11.25.0
```

在我這台 Windows 11 上，`shutil.which("pnpm")` 從 `PATH` 找到的是 `pnpm.CMD` 的完整路徑。我在 Review 裡附了[當時的測試輸出](https://github.com/user-attachments/files/36708543/verification.txt)，建議沿用 [#12128](https://github.com/AstrBotDevs/AstrBot/pull/12128) 的做法，先找一次路徑，安裝和建置都用它。

## 拿掉那個 p 呢？

看到作者的問題後，我用同一個 Python 3.13.13、同一個工作目錄，把兩個工具各跑了兩次。

| 指令 | 直接傳指令名稱 | 傳入 `shutil.which()` 找到的完整路徑 |
| --- | --- | --- |
| `pnpm --version` | `WinError 2` | `pnpm.CMD` 印出 `11.25.0` |
| `npm --version` | `WinError 2` | `npm.CMD` 印出 `10.9.8` |

**在我這台電腦上，換回 npm 也一樣。** [原本的程式](https://github.com/AstrBotDevs/AstrBot/blob/a40a715924592903f4e605b84cdbc590d7456491/scripts/hatch_build.py#L47-L62) 直接呼叫 `"npm"` 就可能遇到這個問題。還好作者多問了這一句，讓我補上了舊版的對照。

[完整腳本和輸出](/assets/data/astrbot-review/windows-cli-12126.txt)只驗證了這台機器上的命令查找與啟動。這次沒有安裝依賴、建置前端或打包 AstrBot。

12 月 22 日晚間，[#12126 的最後一版](https://github.com/AstrBotDevs/AstrBot/blob/f5c9a0fa9b221dd1b458b769d0735b1931079b5b/scripts/hatch_build.py#L47-L72) 已經先檢查能否找到 pnpm，再把完整路徑用在兩處。這支 PR 後來關閉了，沒有合併。

前一天我還寫了[另外兩次 AstrBot Code Review，從第二個附件到 499,500 次走訪](/blog/zh-tw/2026-12-21-astrbot-code-review/)。
