---
title: Agent harness 設計
en_title: Agent harness design
question: 如果兩個代理人用的是同一個模型，為什麼它們可能採取不同的行動、得到不同的結果？
---

## 核心概念

**Harness 決定了什麼。** Harness 是包在模型「觀察—行動」迴圈外面的那層軟體。課程特別點出幾類選擇：工具、記憶、上下文管理、執行方式 [[L05:80-81]]。比較不同 harness 時，可以這樣問：

| 設計選擇 | 對代理人來說改變了什麼？ |
| --- | --- |
| **工具介面（tool surface）** | 它可以要求哪些動作，以及這些動作如何被描述。 |
| **歷史與上下文** | 哪些先前的訊息、事件、檔案或記憶會進到下一次模型呼叫。 |
| **執行環境** | 指令是共用一個持續存在的 session，還是各自獨立執行。 |
| **控制與停止** | 迴圈何時繼續、結束、逾時，或要求核准。 |
| **權限** | 在宿主程式的政策下，哪些被要求的動作真的可以執行。 |

課程中的 Mini SWE-Agent、OpenHands、Pi Agent 和 OpenClaw 範例，在這些面向上做了不同的選擇 [[L05:82-85]]。這些範例是課程當時的快照，不是目前的功能排名。Terminal-Bench 2 的圖表 [[L05:86]] 顯示，即使是同一個模型，成功率和成本也會因 harness 不同而變化。這個結果取決於任務和設定；選擇 harness 之前，應該在你自己的工作負載上比較。

Lecture 10 的共同詞彙 [[L10]] 區分了 agent harness——"system that enables a model to act as an agent"（讓模型能以代理人身分行動的系統）——以及評估 harness——"infrastructure that runs evals end-to-end"（端到端執行評估的基礎設施）[[L10:42]]。本頁講的是 agent harness。

Lecture 13 的評估協定 [[L13]] 會問：agent harness 是固定的，還是自備（bring-your-own）？允許使用哪些工具？是否允許連網？[[L13:37]]。課程的檢查清單會問：評估是否使用了基準測試（benchmark）自己的 harness？模型快照和 harness 版本是否 "pinned and recorded"（鎖定並記錄）？[[L13:69]]。固定 harness 與自備 harness 的比較分別回答什麼問題，見 [[C:benchmark-tasks-and-evaluation-protocols|基準測試任務與評估協定]]。

Harness 設計和 [[C:workflows-vs-agents|Workflow 與 Agent]] 互補：後者問的是*誰選擇下一步*，而 harness 決定有哪些選擇和觀察可用、以及它們如何執行。它也和 [[C:context-engineering|代理人的上下文工程]]、[[C:tool-interfaces-and-execution-boundaries|工具介面與執行邊界]] 有交集。

Lecture 18 的 SWE-agent 案例 [[C:agent-computer-interfaces-for-coding|寫程式用的代理人—電腦介面]] 更仔細地檢視 harness 裡的代理人—電腦介面：它展示代理人的搜尋結果、檔案檢視和編輯回饋如何改變，以及研究者如何測試這些改變的效果。

**跨 session 維持一個團隊。** Lecture 8 的工程 swarm [[L08]] 把 harness 設計延伸到多個工作者 [[L08:85-89]]。一個程式化的迴圈維持執行，而代理人自己挑選要做的工作。透過 Git 同步的任務認領來表達所有權；各自獨立的 clone 提供編輯空間；README 和進度檔把知識帶到之後的 session。

投影片的心得強調：強健的回歸測試、可拆分的工作、精簡的錯誤摘要、可搜尋的日誌、以及快速的測試子集。只有當代理人能辨識進度時，持續執行才有用。光靠重啟迴圈，並不能決定哪些工作有價值、或專案何時算完成。

**實務延伸：** 為長時間執行加上明確的上限和升級（escalation）管道。把快速測試子集當作迭代時的回饋，在接受整合後的變更前再跑更完整的檢查。團隊相關的邊界見 [[C:shared-state-and-task-ownership|共享狀態與任務歸屬]] 和 [[C:workspace-isolation-and-integration|工作區隔離與整合]]。

**訓練可能教會模型 harness 專屬的習慣。** Lecture 11 的「Harness 過度擬合」[[L11]] 說明為什麼軌跡教給模型的不只是解題能力 [[L11:69-71]]。動作格式、工具名稱、觀察的慣例、完成訊號，都和有用的決策一起出現。一個被訓練成輸出帶標籤指令區塊的模型，可能在一個預期結構化函式呼叫的部署 harness 裡仍沿用那種格式，即使它想執行的指令本身合理，也會因此無法執行。

課程建議混合來自多個 harness 的 rollout、在訓練前把軌跡正規化，或讓訓練和部署的介面一致。這些做法處理的是介面不匹配的問題，但沒有一個能保證遷移到每一種新設定。應該把模型和它預定搭配的 harness 一起評估，並把「任務能力」和「與動作介面的相容性」分開看。見 [[C:agent-trajectories-and-loss-masking|代理人軌跡與 loss masking]] 和 [[C:synthetic-demonstrations-and-data-provenance|合成示範與資料來源]]。

## 和實務的連結

在 [[F:alert-investigation|告警調查實務筆記]] 裡，由程式碼選擇對應的 skill 並把已知參數往下傳；一個驗證器檢查提議的值，而會改動系統的動作由人核准。這些外圍規則在不改變模型本身的情況下塑造了模型的行為。這份筆記描述的是真實系統，不是課程投影片的案例。

[[F:agent-pipeline-verification-gates|Agent 流水線驗證關卡的實務筆記]] 展示了多代理人寫程式流水線中的 harness 選擇：每個角色各自可寫入的位置、工具呼叫的斷路器、平行代理人使用互不重疊的檔案集合，以及只有負責編排的那條執行緒可以 commit 的規則。這些都是上表中的權限和停止決策，寫在檔案裡，而不是交給模型。

還有更多實務筆記展示這些設計選擇：

- [[F:two-stage-intent-routing-and-dynamic-tool-gating|兩階段路由的實務筆記]] 透過分類每則訊息的意圖，為主力模型挑選工具，而逾時會改變這個工具介面。如果第二階段的分類器超過 1.0 秒，路由器就指派 `CHAT`，"which strips all tools (`[]`) and allows the flagship model to answer conversationally"（這會移除所有工具（`[]`），讓主力模型以對話方式回答）。作者稱這個逾時為 "a bounded cancellation threshold for the pre-classification stage rather than a hard real-time guarantee"（預分類階段的有界取消門檻，而不是硬性的即時保證）。
- [[F:cli-calls-inherit-user-config|CLI 設定的實務筆記]] 描述一個 web app，在本機開發時透過 Claude Code CLI 執行模型呼叫。App 寫了 prompt，但 CLI 做了上表中的一個「歷史與上下文」決策：它把作者的個人設定載入每一次呼叫。作者的解讀是："the CLI was acting as a harness that the app had not designed, and its defaults were set for interactive use."（CLI 扮演了一個 app 沒有設計過的 harness，而它的預設值是為互動式使用而設的。）
- [[F:bug-fixing-agent|修 bug 的 agent 實務筆記]] 在 harness 裡設了兩個控制與停止上限：代理人要在 30 分鐘的時限內修改程式碼，"to prevent excessive token consumption"（以避免過度消耗 token）；另一個輕量的審查代理人檢查修正，最多兩輪。先前曾嘗試用一個徹底的 code-review skill，結果 "consumed too much of the 30-minute budget"（耗掉太多 30 分鐘的預算），所以作者簡化了審查者。作者提出的問題是：要如何判斷這種取捨是否值得？
- [[F:hooks-as-guardrails-skills-as-advice|Hook 當護欄、Skill 當建議的實務筆記]] 在 Claude Code 和 Codex 上安裝同一組 hook 檔，其中 `PreToolUse` hook 會在各個宿主程式的權限層加入規則。Codex 截至 0.166.0 版不支援 hook 的 "ask" 決策，所以在那裡回傳 "ask" 的 hook 會讓指令照樣執行。作者的變通做法是擋下指令，並要模型在聊天中詢問使用者："The hook still guarantees the model is interrupted and told; it no longer guarantees the user is consulted."（hook 仍保證模型會被打斷並被告知；但不再保證會徵詢使用者。）

## 自我檢查

一個代理人重複執行同一個失敗的指令。哪些 harness 選擇能幫你檢查這個迴圈並讓它停下來？為什麼只換模型，會讓某些原因原封不動？
