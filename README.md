# CS 329Z 中文陪讀

Stanford CS 329Z（AI 代理人）的繁體中文陪讀網站：左邊是官方投影片，右邊是對齊頁碼的中文導讀。

**線上閱讀：<https://panda850819.github.io/cs329z-zh/>**

非官方、與 Stanford 無關。內容改編自社群 wiki [bohr109/cs329z-learning-notes](https://github.com/bohr109/cs329z-learning-notes)。

## 裡面有什麼

- **17 份 Lecture 導讀**（`guides/`）：每一節標好對應的投影片頁碼，讀到哪、左邊的投影片就跟到哪。
- **72 篇概念頁**（`concepts_zh/`）：wiki 概念頁的中文版，連回對應的 Lecture 和投影片。
- **詞彙表**（`glossary_zh.json`）：wiki 詞彙表的中文版，標出每個詞出現在哪幾個 Lecture。
- **怎麼讀**（`studyguide_zh.md`）：照主題讀的三條路線、從問題出發的十個問題，以及怎麼讓 AI 助理帶你讀。
- 搜尋（導讀、投影片文字、詞彙、概念）、選字加註解、閱讀進度、白天 / 黑夜模式。筆記只存在你的瀏覽器裡。

## 在自己電腦上打開

需要 Python 3、[pandoc](https://pandoc.org/)、poppler（`pdftoppm`、`pdftotext`）和 git。macOS：

```sh
brew install pandoc poppler
git clone https://github.com/panda850819/cs329z-zh.git
cd cs329z-zh
python3 build.py                 # 第一次會下載投影片、clone wiki，需要幾分鐘
python3 -m http.server 8000 --directory site --bind 127.0.0.1
```

然後打開 <http://localhost:8000/>。

已經有 wiki 的本機 clone，可以用 `CS329Z_WIKI=/path/to/cs329z-learning-notes python3 build.py` 跳過 clone。

## 投影片

投影片版權屬 Stanford CS 329Z 課程，**不放在這個 repo 裡，線上網站也不放**。

- **線上網站**：左邊直接嵌入 Stanford 官網上的 PDF，由瀏覽器內建的 PDF 檢視器顯示，讀到哪一節就翻到對應頁。手機瀏覽器多半不支援內嵌 PDF，會改成點頁碼在新分頁開啟。
- **本機**：`build.py` 會從[官方課程網站](https://cs329z.stanford.edu/)下載 PDF 到 `slides/`，再轉成圖片放進 `site/`，可以看投影片縮圖、搜尋投影片文字。這些資料夾都不進版控。

## 更新線上網站

```sh
python3 build.py --web      # 產生 dist/：不含任何投影片檔案
```

把 `dist/` 的內容推到 `gh-pages` 分支，GitHub Pages 就會更新。

## 檔案結構

| 路徑 | 內容 |
| --- | --- |
| `guides/lectureNN.md` | Lecture 導讀。`## 標題 {slides="a-b"}` 標出投影片範圍 |
| `concepts_zh/<slug>.md` | 概念頁中文版 |
| `glossary_zh.json` | 詞彙表中文版 |
| `studyguide_zh.md` | 怎麼讀 |
| `index.html`、`app.js`、`app.css` | 網站本體，無外部套件 |
| `build.py` | 產生 `site/` |
| `docs/` | 撰寫與翻譯規格，含統一用語表 |

## 授權

- 文字內容（導讀、翻譯）：[CC BY 4.0](LICENSE)，改編自 [bohr109/cs329z-learning-notes](https://github.com/bohr109/cs329z-learning-notes)（CC BY 4.0）。
- 程式碼：[MIT](LICENSE-CODE)。
- CS 329Z 課程資料（投影片、錄影）屬原作者所有，不在上述授權範圍內。
