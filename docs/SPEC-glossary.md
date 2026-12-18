# wiki 詞彙表翻譯規格

> `<wiki>` 是 [bohr109/cs329z-learning-notes](https://github.com/bohr109/cs329z-learning-notes) 的本機 clone（`build.py` 預設放在 `.cache/cs329z-learning-notes`）。其他路徑都相對於本 repo 根目錄。

來源：`<wiki>/GLOSSARY.md`（每個 `### 詞` 下面一段英文解釋，再一行 *Course reference*）。
輸出：`glossary_zh.json`，格式：

{"<### 後面的原始標題，一字不改>": {"zh": "<中文譯名，沒有慣用譯名就給最常見的說法；縮寫可寫『思維鏈』之類>", "def": "<繁體中文解釋，台灣用語，給初學者看；保留原文所有事實，可精簡，不要新增原文沒有的事實>", "group": "<所屬 ## 分類的中文名稱>"}, ...}

- 91 個詞全部都要有。Course reference 不用翻，網站會自己解析。
- 寫完用 python3 -c "import json;d=json.load(open('.../glossary_zh.json'));print(len(d))" 確認是合法 JSON 且數量對。不要上網。

## 寫法（避免單次輸出過長）
分批處理：每處理完一個 `##` 分類，就把該分類的詞存成 `glossary_parts/<序號>.json`（同樣格式的 JSON 物件）。11 個分類都做完後，用一段 python3 把所有 part 合併成 glossary_zh.json 並驗證總數 91。
