---
title: 代理式檢索與停止
en_title: Agentic retrieval and stopping
question: 要不要檢索、搜尋什麼、什麼時候證據已經足夠可以停下來——這些由誰決定？
---

## 核心概念

**把檢索當成一個決策。** 基本的 RAG 流程是先檢索、再回答。在代理式 RAG（agentic RAG）中，檢索也可以是迴圈中採取的一個動作 [[L03:56-61]]。課程強調三個選擇：**要檢索還是直接回答**、**下一個查詢怎麼寫**、**判斷結果是否足夠**。Self-RAG 訓練模型去檢索，並批判自己的證據和輸出；CRAG 加上一個評判檢索品質的評審；Search-R1 訓練一個多輪的搜尋策略。這些是控制檢索的不同做法，並不是說每個系統都必須使用學習而來的搜尋。

一條可用的停止規則要同時回答決策的兩面：證據什麼時候足以支持一個答案，以及系統什麼時候應該說明不確定、或轉交出去。額外的搜尋可能增加延遲和誤導性的上下文；太早停止則可能掩蓋缺少的證據。實務上的設計應該規定：允許的來源、搜尋次數或時間預算、證據充足性的檢查，以及預算用完時的備案。追蹤每一個查詢、回傳的證據，以及「繼續或停止」的決定，這樣出問題時才能找到失敗的位置。

## 和實務的連結

[[F:alert-investigation|告警調查系統]] 用程式碼選擇一個 skill。這個 skill 固定了所有的查詢和檢查；到目前為止，還不需要讓模型根據先前的結果再選擇額外的查詢。模型負責解讀蒐集到的證據，而在提議的動作和系統變更之間，還隔著一個程式化的驗證器和人工核准。這是一個有邊界的混合式工作流程（workflow），不是在 skill 上做學習式檢索的例子。決策應該放在哪裡這個更廣的問題，見 [[C:workflows-vs-agents|Workflow 與 Agent]]。

[[F:agent-pipeline-verification-gates|Agent 流水線驗證關卡的實務筆記]] 把一條寫程式流水線中的提問回合，看成是檢索與停止 "applied to asking people rather than searching"（套用在問人而不是搜尋上）。代理人必須先檢查過程式碼庫、專案設定檔、先前的決策紀錄，以及（在提供唯讀連線時）真實的資料庫之後，才可以提問。一個釐清用的 skill 有預算限制："at most three questions per round and five per session"（每回合最多三個問題，每個 session 最多五個）；如果五個問題之後仍未收斂，"it reports the remaining risk instead of continuing"（它會說明剩下的風險，而不是繼續問）。

[[F:gemini-langgraph-research-agent|Gemini LangGraph quickstart 研究]] 在不執行的情況下，閱讀一個開源研究圖（research graph）固定版本的原始碼：由模型撰寫搜尋查詢並判斷證據是否足夠，一旦模型說足夠、或達到迴圈上限，程式碼就把流程導向最終回答步驟。在筆記的示意執行紀錄中，迴圈在證據仍不足時就達到上限，作者觀察到："A sound final answer would preserve that uncertainty; the route alone does not enforce it."（一個可靠的最終答案會保留那份不確定性；光靠路由並不能強制做到這點。）用本頁的說法：預算用完和證據充足會走到同一個步驟；這份筆記建議測試答案在那種情況下是否承認缺少證據。

## 自我檢查

第一次搜尋回傳了一份關於正確服務的文件，但那是上一季的。什麼樣的證據足以支持再搜尋一次、直接回答，或升級處理？這些選擇中，哪些可以由你的應用程式以確定性的方式決定？
