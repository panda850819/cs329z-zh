---
title: 結構化輸出與驗證
en_title: Structured output and validation
question: 如果模型回傳了一個合法的工具呼叫或 JSON 物件，就可以放心使用嗎？
---

## 核心概念

**三種不同的檢查。** 一個複合式系統的元件之間需要一份**契約（contract）**：有哪些欄位、各是什麼型別、每個欄位代表什麼意思 [[L02:151-159]]。課程示範了幾種產生或挑選結構化輸出的方式：[[C:lm-programs-and-optimization|型別化的 signature]]、受限解碼（constrained decoding），以及分類器 [[L02:153-158]]。它們提供的保證不能互換。型別化的 signature 描述想要的欄位；受限解碼可以在生成時強制格式；分類器則是從定義好的標籤或候選中挑一個。

在依某個輸出採取行動之前，先把這幾個問題分開：

1. **形狀（Shape）：** 程式能解析它嗎？它符合 schema 嗎？
2. **意義（Meaning）：** 選擇的動作和數值在這個情境下合理嗎？一個數字欄位可能型別正確、數值卻是錯的。
3. **權限（Authority）：** 就算數值都合法，這個動作現在可以執行嗎？有些動作需要一道人工核准的關卡。

工具呼叫的例子 [[L02:159]] 說明了前兩項檢查的動機。第三項是依動作風險而定的系統設計選擇，不是 JSON schema 自己能決定的。[[C:tool-interfaces-and-execution-boundaries|工具介面與執行邊界]] 把「模型的工具呼叫請求」和「負責檢查並執行它的宿主程式」分開。

![示意的退款例子：一筆 1,000 美元的退款工具呼叫通過了形狀和意義檢查，但卡在權限檢查，因為超過 500 美元的退款需要人工核准。](../resources/concepts-visualization/structured-output-and-validation.gif)

Lecture 4 的 AST 檢查 [[L04]] 顯示只能解析還不夠：把一個呼叫的抽象語法樹（AST）和 API 目錄比對，可以檢查它是否用了真實存在的介面和必要參數，所以一個呼叫可能是合法的 Python，卻仍然失敗 [[L04:43]]。Lecture 4 用這種比對在評估中量測幻覺；它不是在執行時授權動作的檢查。

## 和實務的連結

在 [[F:alert-investigation|告警調查系統]] 裡，調查節點回傳特定於該工作流程（workflow）的結構化輸出。一個程式化的驗證器檢查提議的數值，接著工作流程把計畫呈現給人，等核准後才由程式化的執行節點改動系統。這是作者的個人經驗，和課程範例無關。

[[F:ocr-to-erp-validation-gates|OCR 到 ERP 的實務筆記]] 描述一個抽取器，它回傳格式正確的欄位，但沒有逐欄位的信心分數。服務端的程式碼會為選定的金額推導出第二個值，例如把支票上用文字書寫的金額轉成數字，客戶端程式碼再把其中一些和模型的值比對；權限由機器人讀取的一個排除旗標決定，而有些被替換成佔位值的資料通過了這個旗標，警告只寫在 log 裡。這是貢獻者在一次交付中的經驗，不是課程範例。

其他實務筆記也用了同樣這三種檢查：

- [[F:agent-pipeline-verification-gates|驗證關卡的實務筆記]] 事後把一條 coding 流水線的規則對應到形狀、意義和權限。測試必須先被證明會失敗（形狀）；全綠的測試結果被當作一個需要驗證的說法（意義）；由主執行緒重新驗證並 commit，不接受子 agent 自己報告的數字（權限）。
- [[F:bug-fixing-agent|修 bug 的 agent]] 只有在即時部署檢查通過時，才會不經人工就提交修正。即使一個修正在形狀和意義上看起來都對，證據的強度仍決定 agent 能否自行行動。同一份筆記也描述了一個意義層級的失敗："the agent's output had the right shape but pointed at the wrong component."（agent 的輸出形狀正確，卻指向錯誤的元件。）
- [[F:auditor-event-extraction|Auditor 的實務筆記]] 檢查形狀，也部分檢查意義，例如 `fileid-123` 是否為檔案 ID，而不是長得很像的主機識別碼。它還沒有程式化的意義檢查："A field being filled is not evidence that the recorded activity is correct."（欄位有填值，不代表記錄的活動是正確的。）
- [[F:testing-non-deterministic-agents|測試非確定性 agent 的筆記]] 有執行時的形狀檢查和人工確認關卡，"but no real meaning gate."（但沒有真正的意義關卡。）一個錯誤的帳號 ID 可以在執行時通過，因為 grounding 只檢查敘述內容是否與工具的回應一致。
- [[F:two-stage-intent-routing-and-dynamic-tool-gating|兩階段路由的實務筆記]] 把「露出一個工具」和「授權一次變更」分開。關鍵字規則可能連筆記中的反例「我不想記帳」都會露出記帳工具，所以會改變狀態的動作要等使用者確認預覽卡片。
- [[F:fail-closed-memory-critic|fail-closed 記憶 critic 的實務筆記]] 用一個 critic 把關記憶寫入，並問：當 critic 沒有回傳可用的判定時，應該允許什麼？"The critic is a meaning check; my reading is that a failed check is a fourth state, and deciding what it permits is an authority question."（critic 是意義檢查；我的解讀是，檢查失敗是第四種狀態，而決定它允許什麼是權限問題。）
- [[F:hooks-as-guardrails-skills-as-advice|Hook 與 Skill 的實務筆記]] 把一個 coding agent 外掛中的兩條 hook 規則對應到意義與權限，並註明這個對應是作者的、不是課程的。外掛的密鑰掃描是用程式碼做的意義檢查，因為 "a write can be well-formed and still contain something that must not be written"（一次寫入可以格式正確，卻仍包含不該寫入的東西）；它很窄，只認得已知的金鑰格式，但它是確定性的。在 `DROP TABLE` 之前詢問使用者的 hook 是權限檢查，它 "moves the decision from the model to a person."（把決定權從模型移到人身上。）
- [[F:model-grader-verification|模型評分者的實務筆記]] 把這些檢查套用到評分者的回覆上。評分程式可以讀到每個欄位，卻仍然對某個評分標準項目給出錯誤的分數。由人決定哪些錯誤需要審查。

## 自我檢查

一個工具呼叫的欄位和型別都正確，但用了錯誤的服務識別碼。是哪一項檢查失敗了？只靠人工核准，能取代對那個識別碼的程式化檢查嗎？
