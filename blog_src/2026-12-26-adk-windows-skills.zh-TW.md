---
type: post
title: 傳給 Google ADK 兩個參數，Python 怎麼收到三個？
date: 2026-12-26
rss_time: 01:58:40+08:00
description: 我讓一支 Python 腳本印出收到的參數。兩個單引號分別跑到不同的字串裡。再把工作目錄從 work 換成 work space，這次連第一行都沒跑到。
tags: [開源貢獻, Google ADK, Python, Windows, 軟體測試]
---

前幾天在 Windows 上試 [AstrBot 怎麼找 pnpm](/blog/zh-tw/2026-12-22-astrbot-pnpm-windows/)，連版本號都印不出來。這次換成 Google ADK，程式有跑起來，印出來的東西卻有點奇怪。

我在一個 skill 裡放了一支只做一件事的 Python 腳本。

```python
import sys
print(sys.argv[1:])
```

交給 `RunSkillScriptTool` 的是 `["hello world", "last"]`。拿掉腳本名稱之後，我看到的是這三個參數。

```text
["'hello", "world'", 'last']
```

仔細看第一個字串，開頭還有一個單引號。另一個單引號跑到第二個字串的尾巴。

## 把空格放到目錄裡

[原本組指令的程式](https://github.com/google/adk-python/blob/229e79b64a74cfabbec5672c37380e4289f97979/src/google/adk/tools/skill_toolset.py#L2030-L2047)用 `shlex.join` 把參數接起來。要是交給 POSIX shell，`'hello world'` 兩端的單引號會讓中間的空格留在同一個參數裡。我這台 Windows 11 上的 `LocalEnvironment` 用的是 `cmd.exe`。單引號一路跟進了 Python。

同一段程式也會替工作目錄加上引號，因為執行腳本前要先 `cd` 到 skill 的資料夾。我只換了目錄名稱，其他都照舊。

```text
'work' 0 ["'hello", "world'", 'last']
Script at expected path: True
'work space' 1 The filename, directory name, or volume label syntax is incorrect.
Script at expected path: True
```

兩次的檔案都在。第二次連目錄都切不過去，腳本自然沒機會印出參數。用 Python 3.13.13 測，PyPI 的 2.17.1 和當時的 `main` 各跑了五次，結果都一樣。我把[完整重現程式放在 #8950](https://github.com/google/adk-python/issues/8950)。

## 換成 Python 3.11，連 True 都變了

原本多印最後那行，只是想確認檔案有寫進去。換到 3.11.15，兩次卻都印出 `False`。去找 `show.py`，才發現路徑裡重複了一段工作目錄。

把問題縮小，在 Windows 上只要看這兩種寫法。

```python
import os
from pathlib import Path, PurePosixPath

p = PurePosixPath("C:/work/skills/demo")
print(Path(p).is_absolute())
print(Path(os.fspath(p)).is_absolute())
```

| Python | `Path(p)` | 先轉字串 |
| --- | --- | --- |
| 3.11.15 | `False` | `True` |
| 3.13.13 | `True` | `True` |

3.11 直接轉出來的是 `C:work\skills\demo`，磁碟機代號後面少了一個 `\`。ADK 把它當成相對路徑，又在前面接了一次工作目錄。只改引號，3.11 還是找不到要跑的檔案。

[這次送出的修改](https://github.com/google/adk-python/pull/8951)在[解析本機路徑時](https://github.com/google/adk-python/blob/17c3d25cd5e0144b772a395591e58585bc3fb6a9/src/google/adk/environment/_local_environment.py#L245-L257)先拿到路徑字串。[組指令時](https://github.com/google/adk-python/blob/17c3d25cd5e0144b772a395591e58585bc3fb6a9/src/google/adk/tools/skill_toolset.py#L1841-L1854)還多看了一件事。就算 ADK 跑在 Windows 上，腳本也可能是在遠端的 POSIX 環境執行。只有 Windows 本機的 `LocalEnvironment` 會用到 `cd /d` 和 Windows 的引號處理方式。

這次我也把 `python3` 從搜尋路徑拿掉。虛擬環境裡只有 `python.exe` 時，腳本就用 `sys.executable` 找到正在跑 ADK 的那一份 Python。兩個版本都印出了同樣的四行。

```text
'work' 0 ['hello world', 'last']
Script at expected path: True
'work space' 0 ['hello world', 'last']
Script at expected path: True
```

## 另一份少了一項的清單

同一天我還回報了 [#8948](https://github.com/google/adk-python/issues/8948)。這回少掉的是評估案例裡原本要求呼叫的工具。

我讓實際的對話從頭到尾都沒查庫存，再把 `check_stock` 加進預期的工具清單。照理說，少查了庫存就該失敗。結果只要把評估案例存起來再讀回來，這段對話就拿到了滿分。

我先用 `data.tool_uses.append(call)` 加入這次呼叫，最後再換成 `data.tool_uses = [call]`，直接指定整份清單。

| 操作 | 預期工具 | 分數 |
| --- | --- | ---: |
| 存檔前 | `check_stock` | 0.0 |
| 追加後存檔再讀回 | 空清單 | 1.0 |
| 指定後存檔再讀回 | `check_stock` | 0.0 |

存出來的 JSON 裡只剩下 `"intermediate_data": {}`。原地修改預設的空清單，Pydantic 的 `model_fields_set` 裡沒有多出 `tool_uses`。而 [ADK 寫入檔案時](https://github.com/google/adk-python/blob/229e79b64a74cfabbec5672c37380e4289f97979/src/google/adk/evaluation/local_eval_sets_manager.py#L339-L344)剛好用了 `exclude_unset=True`。這個實驗連模型都沒接，改變分數的是存檔前後那份答案。

[有人詢問能不能接手 #8948](https://github.com/google/adk-python/issues/8948#issuecomment-8071569752)，我[回覆對方，這題我沒有在改](https://github.com/google/adk-python/issues/8948#issuecomment-8071653449)。這次我送的是 Windows 那支 PR。

送出時，兩個 Python 版本各有 38 項相關測試通過。整份 `test_skill_toolset.py` 在 3.11 還有 7 項失敗，3.13 有 6 項。我把失敗的測試名稱逐一跟原版對過，兩邊都只有一項從失敗變成通過，正是原有的 `test_run_skill_script_environment_quotes_shell_metacharacters`。於是我在 [#8951 的測試紀錄](https://github.com/google/adk-python/pull/8951)放了修改前後的數字，「新舊測試都通過」那格就留白了。
