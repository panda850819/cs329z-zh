# 學習路線中文版：撰寫規格

> `<wiki>` 是 [bohr109/cs329z-learning-notes](https://github.com/bohr109/cs329z-learning-notes) 的本機 clone（`build.py` 預設放在 `.cache/cs329z-learning-notes`）。其他路徑都相對於本 repo 根目錄。

來源：`<wiki>/STUDY_GUIDE.md` 的兩大段：`## Learn a topic in order`（3 條路線）與 `## Answer a specific question`（10 條問題路徑）。其餘段落不用。
輸出：`studyguide_zh.md`（Pandoc markdown），結構：

```
## 照主題讀

### <路線中文名> {#route-1 time="約 1.5 小時"}
**適合：** ...
1. **<步驟標題>** ...
...
**讀完你應該能：** ...

## 從問題出發

### <問題，用中文問句> {#q-stopping time="約 45 分鐘"}
**要分清楚：** ...
1. ...
**動手試試：** ...
```
（路線 id 依序 route-1..3；問題 id 用英文 slug：q-stopping, q-approval, q-tool-failure, q-return-control, q-workflow-or-model, q-skill-loading, q-wrong-outcomes, q-missing-evidence, q-selective-context, q-checking-improvement。）

規則：
- 繁體中文、台灣用語，給初學者看。保留原文所有步驟、提問與限制說明（例如「這只是一個人的事件，不代表普遍發生率」），不增加原文沒有的事實。
- 一律寫「Lecture N」，不要寫「第 N 講」。統一譯名：agent=代理人（工程語境可寫 agent）、context=上下文、prompt/harness 不翻、retrieval=檢索、workflow=工作流程、evaluation=評估。
- 連結改寫（網站靠這些產生連結）：
  - 講次導讀連結：錨點或文字含投影片頁（slides-6-23、pdf-pages-55-75）→ `[[L02:6-23|原連結文字的中文]]`；沒有頁碼 → `[[L04|原連結文字的中文]]`。
  - 概念頁 `concepts/x.md` → `[[C:x|中文名]]`；實務筆記 `field-notes/x.md` → `[[F:x|中文簡述]]`；`examples/...` → `[[E:examples/路徑|中文簡述]]`。
  - 指向本文件其他段落的錨點（#workflow-or-model-decision 等）→ `[[G:對應的新 id|中文名]]`。
  - 圖片不要。
- 寫完自己重讀，確認 13 個 `###` 都有 id 與 time，所有 `[[...]]` 語法完整。不要上網。
