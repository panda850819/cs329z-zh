---
title: 持久執行與重試
en_title: Durable execution and retries
question: 一個多步驟的工作流程（workflow），要怎麼撐過呼叫失敗、worker 重啟或長時間等待，又不必把已完成的步驟全部重做？
---

## 核心概念

**Activity、歷史紀錄與重播。** 課堂上的 Temporal 例子把兩件事分開：**workflow** 負責串接步驟、決定順序；**activity** 負責執行可能失敗的工作，例如模型呼叫和寫入行事曆 [[L05:95-98]]。Worker 執行任務，伺服器則保存佇列和執行歷史。如果某個 worker 停了，另一個 worker 可以從這份歷史重建進度。

這種重建叫做**重播（replay）**，不是要求把每個外部動作都重新執行一次。Workflow 程式碼在重播時必須做出相同的排程決策；已完成的 activity 結果是從歷史紀錄讀出來的。像 LLM 呼叫和外部 I/O 這類非確定性的工作，應該放在 activity 裡 [[L05:102]]（另見 [Temporal 的 workflow 文件](https://docs.temporal.io/workflow-definition)）。

**重試（retry）**解決的是另一個問題：activity 本身失敗或逾時。示範中有一個不穩定的「選 emoji」activity，一直重試到第三次才成功 [[L05:107-111]]。重試不會讓一個爛的模型回答變好。對會改變系統的 activity 來說，呼叫端可能不知道那次逾時的嘗試是否其實已經生效。要使用冪等（idempotent）的操作，或一個穩定的去重鍵（deduplication key），讓重試不會造成重複的效果（見 [Temporal 的冪等性說明](https://docs.temporal.io/glossary#idempotency)）。

穩定的去重鍵讓執行寫入的那個服務能把每次重試都認成同一個請求：它把鍵和它建立的事件一起記下來，同一個鍵再來時就回傳那個事件。放在呼叫端的「已完成」旗標做不到這點，因為如果某次嘗試在行事曆已經接受事件之後才逾時，這個旗標根本不會被寫入。投影片裡重試 `add_to_calendar` 時沒有用鍵 [[L05:101-102]]。這一段和下面的例子描述的是從 Temporal 文件推導出的工程意涵，不是課堂上的主張。

<details>
<summary>例子：在課堂的行事曆 activity 裡，鍵要放在哪裡</summary>

[Temporal 的 Activity 文件](https://docs.temporal.io/activity-definition#idempotency) 指出，冪等鍵 "are enforced by the service you are calling from your Activity, not by the Activity itself"（是由你從 Activity 呼叫的那個服務來執行，而不是由 Activity 本身），並建議把 Workflow Run ID 和 Activity ID 組合起來——兩者在多次重試之間保持不變，但在不同的 workflow 執行之間會不同。Activity 不必改函式簽名就能組出這個鍵：

```python
@activity.defn
def add_to_calendar(details: dict, emoji: str) -> str:  # PDF page 101
    info = activity.info()
    key = f"{info.workflow_run_id}-{info.activity_id}"
    # idempotency_key is hypothetical: the slides do not show tinycal's API
    tinycal.add_event(**details, emoji=emoji, idempotency_key=key)
    return "added to calendar"
```

[[L05:102]] 裡 workflow 呼叫 `add_to_calendar` 的方式不需要改。在服務端，由行事曆、或掌管這次寫入的包裝層來使用這個鍵。它必須在同一步內完成「檢查並記錄鍵」，因為重試開始時，那次逾時的嘗試可能還在執行：

```text
key already recorded -> do not write again; return the existing event
key not recorded     -> write the event and record the key
```

（鍵已記錄 → 不再寫入，回傳既有事件；鍵未記錄 → 寫入事件並記錄鍵。）

投影片沒有顯示示範用的行事曆本身是否會去重。

</details>

提醒事項的例子 [[L05:113-117]] 展示了**持久計時器（durable timer）**：worker 在等待期間停掉，workflow 仍維持執行中，之後由某個 worker 接手繼續，而不需要為了恢復狀態而重做已完成的模型呼叫。

## 和實務的連結

[[F:alert-investigation|告警調查工作流程]] 在執行會改變系統的動作前，會暫停等待人工核准。這帶出兩個不同的設計問題：如何讓待核准狀態在重啟後保留下來，以及如果執行在故障前已經開始，如何避免重複執行該動作。這份實務筆記並沒有說這個系統用了 Temporal；課堂上的持久執行模型只是幫忙框定這些問題。軌跡與結果檢查見 [[C:evaluating-tool-use|評估工具使用]]；要量測重試和復原是否有效，見 [[C:evaluating-long-running-agents|評估長時間執行的代理人任務]]。

[[F:ambiguous-agent-dispatch-timeout|模糊的派工逾時實務筆記]] 從呼叫端具體呈現了重複執行的疑慮：呼叫端報告逾時，同時同一份任務 prompt 卻在兩個重疊的代理人 session 裡執行。作者無法確認第二個 session 是由什麼啟動的；它和逾時後重送之間的關聯 "remains a hypothesis"（仍是一個假設）。作者把這次逾時視為 "an observation about a **waiting boundary**, not necessarily about the state of work beyond it"（對**等待邊界**的觀察，不一定反映邊界之外工作的狀態），並提議使用穩定的操作識別碼，搭配一張可以單獨查詢的受理收據。筆記標明這是設計上的意涵，不是該事件中的系統已實作的東西；也指出只用 prompt 文字去重，會擋掉刻意的重新執行。

[[F:testing-non-deterministic-agents|測試非確定性代理人的實務筆記]] 描述一個模型包裝層：當模型回傳空白或格式錯誤的輪次時，最多重試三次；作者把這兩種情況都視為伺服器端的隨機故障。空白輪次 "looks like success at every layer"（在每一層看起來都像成功），所以只有檢查回傳內容才能觸發這次重試。空白輪次是單純重試的例外：作者追查到它們源自前一個函式呼叫輪次，並指出原封不動重發同一個呼叫時，約有 76% 仍會回傳空白；因此包裝層改為重新生成那個函式呼叫輪次，讓空白率降到約 4%。這份筆記描述的不是持久執行引擎，但這個設計回答了本頁針對「模型呼叫失敗」的問題：只有模型輸出會重新生成，而 "the tool is not re-run"（工具不會重新執行），沿用它快取的回應。

## 自我檢查

一個寫入行事曆的 activity，在行事曆已經接受事件、但 worker 還沒收到確認時逾時了。造成重複風險的是 workflow 重播，還是 activity 重試？你會在寫入行事曆的那個邊界做什麼改變？
