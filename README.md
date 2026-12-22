# CS 329Z 中文陪讀

Stanford CS 329Z（AI 代理人）的繁體中文陪讀網站。左邊是官方投影片，右邊是標好頁碼的中文導讀。

**線上閱讀：<https://panda850819.github.io/cs329z-zh/>**

這個網站不是官方網站，與 Stanford 無關。內容改編自社群 wiki [bohr109/cs329z-learning-notes](https://github.com/bohr109/cs329z-learning-notes)。

## 網站內容

- **17 份 Lecture 導讀**（`guides/`）：每一節都標出對應的投影片頁碼。
- **72 篇概念頁**（`concepts_zh/`）：wiki 概念頁的中文版，連回對應的 Lecture 和投影片。
- **詞彙表**（`glossary_zh.json`）：wiki 詞彙表的中文版，標出每個詞出現在哪幾個 Lecture。
- **怎麼讀**（`studyguide_zh.md`）：三條主題路線、十個從問題出發的閱讀清單，以及讓 AI 助理帶你讀的方法。

你可以搜尋、選字加註解、記錄閱讀進度，也可以切換白天和黑夜模式。註解和進度只存在你的瀏覽器裡。

## 線上版和本機版的投影片不同

投影片版權屬 Stanford CS 329Z 課程。這個 repo 和線上網站都不放投影片檔案。

| | 線上版 | 本機版 |
| --- | --- | --- |
| 投影片來源 | 嵌入 Stanford 官網的 PDF | `build.py` 從 Stanford 官網下載 PDF，再轉成圖片 |
| 翻頁 | 點導讀裡的頁碼，PDF 會重新載入 | 捲動導讀時自動翻頁，也可以點頁碼 |
| 螢幕寬 760px 以下 | 點頁碼，在新分頁開啟 PDF | 投影片改成橫向捲動 |
| 搜尋投影片文字 | 不支援 | 支援 |

## 在自己的電腦上打開

先安裝 Python 3、git、[pandoc](https://pandoc.org/) 和 poppler。以下是 macOS 的指令：

```sh
brew install pandoc poppler
git clone https://github.com/panda850819/cs329z-zh.git
cd cs329z-zh
python3 build.py                 # 第一次會下載投影片、clone wiki，需要幾分鐘
python3 -m http.server 8000 --directory site --bind 127.0.0.1
```

打開 <http://localhost:8000/>。

如果本機已有 wiki 的 clone，用 `CS329Z_WIKI=/path/to/cs329z-learning-notes python3 build.py` 跳過下載 wiki。

## 更新線上網站

1. 執行 `python3 build.py --web`，產生不含投影片檔案的 `dist/`。
2. 把 `dist/` 的內容推到 `gh-pages` 分支，GitHub Pages 就會更新。

## 其他檔案

- `index.html`、`app.js`、`app.css`：網站本體，不用外部套件。
- `build.py`：產生 `site/`（本機版）和 `dist/`（線上版）。
- `docs/`：撰寫與翻譯規格，含統一譯名表。導讀的 `## 標題 {slides="a-b"}` 寫法見 `docs/SPEC.md`。

## 授權

- 導讀和翻譯：[CC BY 4.0](LICENSE)，改編自 [bohr109/cs329z-learning-notes](https://github.com/bohr109/cs329z-learning-notes)（CC BY 4.0）。
- 程式碼：[MIT](LICENSE-CODE)。
- CS 329Z 的投影片和錄影屬原作者所有，不在上述授權範圍內。
