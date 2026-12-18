---
title: 工具介面與執行邊界
en_title: Tool interfaces and execution boundaries
question: 當模型提出一個工具呼叫時，是什麼在描述這個工具、由誰執行它、又由誰決定它是否被允許？
---

## 核心概念

### 把各層分開

| 層 | 做什麼 | 例子 |
| --- | --- | --- |
| **後端 API** | 對某個服務執行一項操作。 | 一個天氣 REST endpoint 回傳目前的天氣狀況。 |
| **給模型看的工具定義** | 描述一個可呼叫的操作及其參數。 | `get_weather` 接受一個 `city` 字串。 |
| **宿主應用程式（host application）** | 開放選定的工具、檢查模型提出的呼叫、執行它，並把結果傳回給模型。 | 宿主在檢查參數之後呼叫 `get_weather`。 |
| **MCP client 與 server** | 在宿主和一個提供工具的 server 之間，提供標準的探索與呼叫途徑。 | `tools/list` 描述有哪些工具；`tools/call` 呼叫其中一個。 |

這些層可以同時存在：一個 MCP server 可能透過呼叫 REST API 來實作 `get_weather` [[L04:47-56]]。模型產生的函式呼叫是一個**請求**，不是操作已經執行的證據。宿主決定模型能請求什麼；執行路徑和服務本身決定實際發生什麼事。工具名稱、描述和 schema 能幫助模型挑選並填寫一個呼叫，但 schema 合法並不能證明這個呼叫恰當或經過授權。形狀、意義和權限這幾種不同的檢查，見 [[C:structured-output-and-validation|結構化輸出與驗證]]。至於一篇外部文章如何看待描述和結果讓工具變得可用，見 [[C:tool-legibility|讓工具易讀又好操作]]。

### Agent skill 放在哪裡

以下是與 [[F:alert-investigation|告警調查實務筆記]] 相關的**實務延伸**，不是 Lecture 4 投影片的主張。Agent skill 提供任務專屬的指示：要做哪些檢查、要蒐集什麼證據、如何解讀結果。MCP 提供的是探索與呼叫各種能力的介面。一份 skill 可能會用到透過 MCP、應用程式直接整合或其他介面所提供的工具。Skill 不需要是一個 MCP server，而使用 MCP 也不會自動驗證指示或授予權限。

在告警調查系統中，程式碼針對已知的告警挑選 skill，並處理確定性的步驟；模型則解讀回傳的證據。某項檢查由哪個工具介面承載，和由誰挑選這項檢查，是兩個獨立的選擇；見 [[C:workflows-vs-agents|Workflow 與 Agent]]。

### 存取、授權與揭露是三件事

一個工具的憑證可能讓某個操作在技術上可行，卻不代表它適合使用者的任務。在 Lecture 17 的 GitHub 例子中，攻擊者控制的 issue 文字把代理人導向讀取私有資料，並做出一次公開寫入 [[L17:4]]。攻擊是經由工具結果這個管道傳進來的；這並不會讓 issue 的作者因此獲得授權。

要分清楚：憑證是否允許存取、被請求的操作是否經過授權、產生的資訊是否可以揭露給它的目的地。一個合法的參數或一次成功的讀取，並不能證明後兩者成立。關於限制執行和資訊流動的做法 [[L17:53-57]]，見 [[C:control-flow-and-data-flow-defenses|控制流與資料流防禦]]；關於回傳內容如何試圖取得權限，見 [[C:prompt-injection-and-trust-boundaries|Prompt injection 與信任邊界]]。

## 和實務的連結

[[F:hooks-as-guardrails-skills-as-advice|Hook 當護欄、Skill 當建議的實務筆記]] 描述一個 coding agent 外掛，加入由宿主執行的檢查：一個 `PreToolUse` hook 會在 "between the model's proposal and execution"（模型提出之後、執行之前）檢查模型提出的 shell 指令或檔案寫入。它可以放行這個呼叫、擋下它並把理由回傳給模型，或者（僅限 Claude Code）詢問使用者。這類 hook 是在宿主的權限層加上規則，而 [[C:agent-harness-design|代理人 harness 設計]] 把權限列為 harness 的設計選擇之一。相對地，skill 是由模型決定是否載入並遵循的指示；作者稱之為 "a context mechanism, not an enforcement mechanism"（一種上下文機制，而不是強制機制）。這是一位貢獻者的系統，不是 Lecture 4 投影片的主張。

## 自我檢查

一個 MCP server 提供一個 `post_grade` 工具，其參數符合 schema。哪個元件可以決定要不要呼叫它？哪個系統實際執行成績更新？執行之前還剩下哪些檢查？
