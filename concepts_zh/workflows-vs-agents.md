---
title: Workflow 與 Agent
en_title: Workflows versus agents
question: 下一步由誰決定？是程式碼固定好流程（workflow），還是讓模型自己決定步驟（agent）？
---

## 核心概念

**下一步由誰決定？** 依 Lecture 1 的區分，workflow 由程式碼固定步驟順序，agent 則讓模型決定步驟 [[L01:56]]。兩者都可以把語言模型和工具、其他元件組合起來。這個區分描述的是*控制權在哪裡*，而不是系統有沒有用到 LLM。

**為什麼重要。** 當任務有已知路線、可重複的檢查時，程式碼能一致地執行這些決策。模型則適合用在「下一步取決於如何解讀模糊證據」的地方。實際的系統可以混合兩種做法，並明確定義模型可以做哪些決策。

舉例來說，一個事故處理系統可以用程式碼把告警導到某份 runbook、執行規定好的檢查，再用模型解釋結果。如果模型提議一個會改動系統的動作，可以由另一個獨立的核准步驟決定是否執行。一種實作方式見 [[F:alert-investigation|告警調查實務筆記]]。

下圖示意這種混合架構；這是對課程區分的詮釋，不是課程投影片的重製：

![混合式事故處理系統：程式碼選擇 skill 並執行規定的檢查，模型解讀證據，提議的系統變更送交人工核准。核准的變更會被執行；被拒絕的變更，以及沒有提議任何變更的情況，都以一份調查發現報告收尾。](../resources/workflow-agent-hybrid.svg)

[[F:pdf-document-extraction|PDF 文件擷取實務筆記]] 探討另一條決策邊界：當擷取出的資訊不確定時，下一個檢查該由程式碼規定，還是由模型依證據自行選擇？這份筆記取材自實作經驗，並用一個簡化的教學例子說明程式碼和模型如何分擔驗證決策。

**Lecture 1 的例子。** 投影片 [[L01:56]] 列了三個系統。**Agentless** 和 **AlphaCode 2** 是 workflow：程式碼固定步驟。**SWE-agent** 是 agent：由 LLM 決定步驟。Agentless 和 SWE-agent 都在同一個 benchmark——SWE-bench——上評估，其中每一題都是一個要解決的真實 GitHub issue。Lecture 1 的 workflow 與 agent 範例補充導讀 [[L01]] 逐一介紹了這三個來源及其結果。

**Lecture 5 的 LangGraph 例子。** Lecture 5 的 LangGraph 段落 [[L05]] 用同一個函式庫示範了區分的兩邊。在它的行事曆 workflow 裡，有一個路由函式，程式碼註解寫著 "plain Python decides where to go next"（由一般的 Python 決定下一步去哪），由它決定擷取之後是否繼續 [[L05:69-70]]。相對地，它的 agent 架構是在 LLM 節點和工具節點之間循環，所以模型的輸出會參與決定路線 [[L05:58]]。

**Lecture 6 的版本。** Lecture 6 第一部分問 "Where does the control flow lie?"（控制流程在哪裡？），並把模型、workflow（或 compound AI system，複合式 AI 系統）、agent 放在一條光譜上 [[L06:9-12]]。Lecture 6 第一部分的導讀 [[L06]] 逐張講解這些投影片。

**實務延伸：Anthropic 的定義。** Lecture 6 介紹了 "Anthropic Workflow Taxonomy"（Anthropic 的 workflow 分類），並附上 Anthropic 的 [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)（2024 年 12 月）[[L06:14]]。這套分類的五種模式見 [[C:workflow-composition-patterns|組合 workflow 模式]]。該文也定義了這兩個詞：它把兩者都歸在 "agentic systems"（代理人式系統）之下，並畫出 "an important architectural distinction"（一個重要的架構區分）：

- "Workflows are systems where LLMs and tools are orchestrated through predefined code paths."（Workflow 是透過預先定義的程式路徑來編排 LLM 和工具的系統。）
- "Agents, on the other hand, are systems where LLMs dynamically direct their own processes and tool usage, maintaining control over how they accomplish tasks."（另一方面，agent 是由 LLM 動態主導自身流程和工具使用、並掌控如何完成任務的系統。）

該文建議 "finding the simplest solution possible, and only increasing complexity when needed."（找出盡可能簡單的解法，只在必要時才增加複雜度。）當確實需要更多複雜度時，"workflows offer predictability and consistency for well-defined tasks, whereas agents are the better option when flexibility and model-driven decision-making are needed at scale."（對定義明確的任務，workflow 提供可預測性和一致性；而當需要大規模的彈性和由模型驅動的決策時，agent 是較好的選擇。）

**Lecture 8 延伸到多 agent。** Lecture 8 的開場 [[L08]] 把模型、workflow（或 compound AI system）、agent 放在由簡單到複雜的尺度上，並在 agent 之後加上第四個位置：多 agent 系統 [[L08:8-9]]。在它的工程 swarm 案例中，控制權分在兩個層級：一個 shell 迴圈持續啟動 agent session 並記錄輸出，而 agent 自己選擇要認領哪些任務 [[L08:85]]、[[L08:87]]。

## 和實務的連結

其他實務筆記把邊界畫在不同的位置：

- [[F:agent-pipeline-verification-gates|Agent 流水線驗證關卡的實務筆記]] 讓四個 coding agent 依固定的 PM、SA、PG、QA 順序執行，每個角色只在自己的階段內做決策："the sequence lives in files, the judgment lives in the model."（順序寫在檔案裡，判斷交給模型。）
- [[F:auditor-event-extraction|Auditor 事件擷取的實務筆記]] 讓模型選擇要讀哪個欄位，因為只靠程式碼的解析器必須事先為每一種上游事件格式寫規則。作者把這個選擇歸因於每個案例都不同的證據，"not because every part of extraction needed to move to the model."（而不是因為擷取的每個環節都需要交給模型。）
- [[F:bug-fixing-agent|修 bug 的 agent 實務筆記]] 用 Markdown skill 檔規定[[C:learning-and-reusing-procedures|可重複的程序]]，由 agent 解讀 QA 報告並提出修正："The skill text guides the model but does not control execution the way a coded workflow would."（skill 文字引導模型，但不像寫成程式的 workflow 那樣控制執行。）
- [[F:hooks-as-guardrails-skills-as-advice|Hook 當護欄、Skill 當建議的實務筆記]] 把「控制權在哪裡」這個問題套用到一個 coding agent 外掛的規則上，作者標明這是自己的延伸：每當事件觸發，宿主程式都會執行 hook；而 skill 只有在模型決定載入並遵循時才會生效。在一次模擬執行中，模型默默跳過了一個適用的 skill。它也略過了一個不適用的 skill，作者認為這是正確的；如果是依使用者用字觸發的 hook，在那裡就會被觸發。
- [[F:gemini-langgraph-research-agent|Gemini LangGraph quickstart 研究]] 展示由模型判斷研究證據是否足夠，而路線、扇出（fan-out）和硬性的迴圈上限都由程式碼定義。這份筆記主張，這種劃分比把整張圖籠統稱為「模型控制」或「確定性」更精確。[[C:agentic-retrieval-and-stopping|代理人式檢索與停止]] 把這個迴圈的結束條件解讀為一條停止規則：在筆記的示意執行紀錄中，迴圈在證據仍不足時就達到上限，而程式碼會像證據充足時一樣，把流程導向最終回答步驟。
- [[F:two-stage-intent-routing-and-dynamic-tool-gating|兩階段意圖路由與動態工具管控的實務筆記]] 用確定性規則路由部分對話輪次，其餘的由一個小模型在有限的逾時內分類，之後才給主模型一組縮減過的工具。

這些是貢獻者自己的系統，不是課程範例。

## 自我檢查

找一個你熟悉的系統，列出它做的三個決策。哪些是寫死在程式碼裡的？哪些取決於模型的判斷？如果你把其中一個決策移到邊界的另一邊，會發生什麼事？
