# 概念頁中文版：撰寫規格

> `<wiki>` 是 [bohr109/cs329z-learning-notes](https://github.com/bohr109/cs329z-learning-notes) 的本機 clone（`build.py` 預設放在 `.cache/cs329z-learning-notes`）。其他路徑都相對於本 repo 根目錄。

把社群 wiki 的英文概念頁改寫成繁體中文（台灣用語），給正在讀 CS 329Z 的初學者看。不是逐字翻譯，但**不能增刪事實**；英文原文有的論點、例子、引用都要保留（可以精簡措辭）。不要上網。

來源：`<wiki>/concepts/<slug>.md`
輸出：`concepts_zh/<slug>.md`

格式（Pandoc markdown）：

```
---
title: <中文標題>
en_title: <英文原標題>
question: <一句話：這頁回答的問題>
---

## 核心概念

...

## 和實務的連結

...

## 自我檢查

...
```

連結改寫規則（重要，網站靠這些產生可點的連結）：
- 原文連到投影片 PDF 頁的（`lectureNN.pdf#page=X`，或寫 "PDF pages X-Y"），改寫成 `[[LNN:X-Y]]`（單頁就 `[[LNN:X]]`），例如 `[[L02:160-173]]`。放在句中對應位置，像引用標記。
- 原文連到其他概念頁的（`other-slug.md`），改寫成 `[[C:other-slug|中文名稱]]`。
- 原文連到講次導讀（`../lectures/NN-...md`）但沒給 PDF 頁的，改寫成 `[[LNN]]`。
- 連到 field notes（實務筆記）的，改寫成 `[[F:檔名不含.md|中文簡述]]`。
- 外部網址保留成一般 markdown 連結。
- 直接引用的英文原句（引號內）保留英文，後面用括號附中文意思。
- 「Course source」那一行不用寫，網站會自動處理。

寫完重新讀一次，確認 front matter 正確、所有 `[[...]]` 語法完整。

## 統一譯名（必須遵守）

| 英文 | 用這個 | 不要用 |
|---|---|---|
| agent | 代理人（工程語境可直接寫 agent） | 代理、智能體、Agent 開頭大寫的中文句 |
| context / context window | 上下文 / 上下文視窗 | 脈絡、語境 |
| prompt | prompt（不翻） | 提示詞 |
| harness | harness（不翻） | 外殼、駕馭 |
| retrieval / retrieve | 檢索 | 取回、擷取 |
| trajectory | 軌跡 | 路徑 |
| reward / reward hacking | 獎勵 / reward hacking（獎勵駭客） | 回報 |
| judge / LLM-as-judge | 評審 / LLM 當評審 | 裁判 |
| benchmark | 基準測試（benchmark） | 標竿 |
| tool call | 工具呼叫 | 工具調用 |
| workflow | 工作流程（workflow） | 工作流 |
| evaluation | 評估 | 評測 |
| fine-tuning | 微調 | |
| field note | 實務筆記 | |
