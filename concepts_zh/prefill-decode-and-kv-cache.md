---
title: Prefill、Decode 與 KV 快取
en_title: Prefill, decode, and the KV cache
question: 為什麼很長的 prompt 會延後回應開始的時間，而很長的答案則是在回應開始之後才花時間？
---

## 核心概念

**推論的兩個階段。** **Prefill（預填）**處理 prompt，並為其中的 token 準備好 attention 所需的資訊。許多 prompt 位置可以一起處理。接著 **decode（解碼）**依序生成輸出 token：每個下一個 token 都取決於已經生成的 token。講次的時間軸 [[L02:123]] 把 prefill 放在一連串重複的 decode 步驟之前。

這個區分帶出兩個有用的量測 [[L02:135]]：

- **第一個 token 的時間（time to first token）：**使用者要等多久才看到輸出。prompt 處理會影響它，排隊和第一個 decode 步驟也會。
- **每個輸出 token 的時間（time per output token）：**模型開始輸出之後，接下來產生得多快。

對使用完整 attention 的模型，**KV 快取（KV cache）**會儲存先前算好的 key 和 value，讓 decode 可以重複使用，而不必每次都重新計算整段歷史。這節省了計算，但會使用隨上下文增長的記憶體 [[L02:133]]。講次也指出，更動一段已經被快取的前綴，可能讓快取無法重用；在穩定的前綴之後追加新資訊，通常比把它插到那些 token 之前更便宜 [[L02:168-169]]。

**要分清楚的名稱：***decoder-only Transformer* 是一種架構；*解碼方法（decoding method）*是從機率中挑選 token 的方式；*decode 階段*則是推論中逐個 token 生成的那一段。

**為什麼這對代理人很重要。** 代理人可能反覆送出一段越來越長的歷史，並收到很多簡短的回應。這種模式會讓 prefill 的成本變得重要，即使每個答案都很短。在決定要縮短輸入、更換模型或推論服務設定，還是最佳化輸出生成之前，先把兩個階段都量測一下。[[C:inference-time-scaling|推論時擴展]] 處理的是另一個問題：要不要花*更多*計算來改善答案。

## 和實務的連結

有兩份實務筆記描述了每次呼叫都會送出的輸入：

- [[F:cli-calls-inherit-user-config|CLI 設定的實務筆記]] 描述一個網頁應用程式，它的 Claude Code CLI 呼叫除了應用程式的 prompt，還帶上了作者的個人設定。在開發機上進行的一次為期一天、共 10 次執行的 A/B 測試中，用 `--safe-mode` 跳過那份設定，讓每次呼叫的輸入 token 減少約 74,000 個，依 prompt 類型不同，減少 66% 到 84%；筆記中的這些數字來自一份未經獨立驗證的摘要。作者沒有量測延遲，並把這次減少解讀為 "an input-side saving; nothing about the model's generation changed"（輸入端的節省；模型生成的部分沒有任何改變）。
- [[F:two-stage-intent-routing-and-dynamic-tool-gating|兩階段路由的實務筆記]] 描述一個最初版本：每則訊息都送出六個工具 schema，對簡短的行動裝置 prompt 來說，這佔了輸入上下文的 98% 以上。作者報告，在雲端 API 端點上，預填這些 schema 讓第一個 token 時間的中位數從 340 ms 增加到 2,180 ms；現在路由器對一般對話訊息不再送出任何工具 schema。筆記的證據說明指出，各組樣本和設定並不相同，"the comparisons are not a matched A/B trial"（這些比較並不是配對的 A/B 試驗）。

這些是貢獻者自己的系統，不是課程範例。

## 自我檢查

一個代理人等了很久才印出第一個字，之後很快就完成。你會先調查哪個階段？如果它馬上開始輸出，但每個字都印得很慢，情況又有什麼不同？
