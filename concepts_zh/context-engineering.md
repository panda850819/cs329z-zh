---
title: 代理人的上下文工程
en_title: Context engineering for agents
question: 代理人在每一步該把什麼放進模型的上下文，什麼該排除或留待之後再檢索？
---

## 核心概念

代理人的上下文（context）可以包含指令、對話歷史、記憶、工具結果和檔案 [[L02:162]]。上下文工程（context engineering）就是針對「眼前這個決策」去挑選並安排這些材料。它不只是寫一份好的 system prompt：每次工具呼叫之後，有用的資訊都可能改變。

課堂上的 context rot（上下文腐化）例子 [[L02:163-164]] 說明了：資訊塞得進視窗並不代表就夠了。過長的歷史會讓真正相關的事實更難被利用，處理成本也更高。模型為什麼能吃下很長的輸入、卻仍漏掉其中某個細節，可參考 [[C:attention-and-usable-context|注意力與可用上下文]]。實務上的選擇有四種：

- **挑選（Select）：** 放入現在需要的指令和證據；相關的記憶或檔案用檢索（retrieve）的方式，而不是全部載入 [[L02:166-167]]。
- **排序（Order）：** 可行時，把新材料接在穩定的前綴（prefix）之後，讓快取的計算可以重複使用。但不要讓快取效率凌駕正確性 [[L02:168-169]]。
- **壓縮（Compact）：** 如果歷史必須縮短，要保留下一步行動所需的事實和限制。摘要若漏掉一條關鍵需求，就可能改變行為 [[L02:171]]。
- **評估（Evaluate）：** 在具代表性的任務上比較不同的上下文做法，而不是假設上下文越多（或越少）一定越好 [[L02:170]]。

這堂課也介紹了**遞迴語言模型（recursive language models）**：它們會檢視、並分派處理那些放在單一模型上下文之外的材料 [[L02:172-173]]。這是另一種設計選項，不是預設做法。

Lecture 6 提出兩條上下文管理的指導原則：讓上下文聚焦在當前任務需要的東西上；並維持連續性，讓需求、限制、進度和有用的發現能在多次呼叫之間延續下去 [[L06:59]]。它把設計選擇歸納成五種可以組合使用的模式：持久的事件日誌（persistent event log）、記憶卸載（memory offloading）、壓縮（compaction）、觀察遮蔽（observation masking），以及上下文隔離（context isolation）[[L06:61-71]]。這些模式如何改變「實際送到模型的內容」、同時仍可保留原始紀錄，請見 [[C:stored-history-and-model-context|儲存的歷史與模型上下文]]。

## 和實務的連結

[[F:alert-investigation|告警調查實務筆記]] 描述的做法是：在程式碼裡選定一個已知的 skill，並把已知的參數值一路帶下去，而不是讓模型從越來越長的歷史中自己重建。這是降低「依賴模型記住每個細節」的一種方式；這是實務上的觀察，不是課程本身的主張。

[[F:cli-calls-inherit-user-config|CLI 呼叫繼承使用者設定的實務筆記]] 描述一個 web app：在本機開發時，送到模型的內容 "had two authors: the app wrote the prompt, and the CLI added my personal configuration."（有兩個作者：app 寫了 prompt，CLI 又加上我的個人設定）。app 自己的日誌只記錄它送出的 prompt，而被加進去的設定是在 CLI 的 session 紀錄裡才找到的："Checking the assembled context, not the prompt the code sends, is what found the gap."（檢查最終組裝好的上下文，而不是程式碼送出的 prompt，才找到了這個落差。）

在 [[F:personal-agent-os-memory|個人 agent OS 記憶的實務筆記]] 中，設計上固定了哪些檔案永遠在上下文裡、哪些按需載入；但作者預期每次新對話都會出現的一份精簡記憶檔，其實從來沒有被自動載入。作者的結論是 "an assumed injection should be verified against the harness"（假設會被注入的內容，應該對照 harness 實際驗證）。作者改用的各專案交接檔（handoff files）是寫給下一個 session 讀的；其中一份在 "when old progress snapshots began to confuse new sessions"（舊的進度快照開始讓新 session 混淆時）被拆開，而作者為這些檔案寫下的第一條明確規則，就是排除逐項進度和逐檔變更之類的細節。

[[F:openwrt-directory-selection|OpenWrt 目錄挑選的實務筆記]] 描述作者如何事先準備程式助理的上下文：用指令檔說明一套以 OpenWrt 為基礎的 SDK 中哪些目錄要讀、哪些跳過，並用簡短摘要代替部分目錄的完整內容，只有當助理處理該目錄的檔案時才附上。作者對所有問題都用同一份「讀／跳過」清單，並提問這份清單是否該依問題類型而變："A directory that is noise for one kind of problem may hold the evidence for another."（某個目錄對一類問題是雜訊，對另一類問題卻可能藏著證據。）

[[F:code-specs-for-agent-assisted-development|程式碼規格文件輔助 agent 開發的實務筆記]] 記錄了一個沒有規格文件的案例：一個 agent 在加入韌體鎖時，另外做了第二套鎖服務，而沒有重用既有的 mutex 介面。作者現在讓 agent 維護模組規格文件，人和 agent 都先讀規格再讀程式碼；作者認為規格文件本可以讓 agent 先讀到既有介面，但筆記標明這個替代做法尚未驗證。筆記也提到規格文件可能漏掉某些條件，這正是本頁對壓縮摘要點出的同一種風險。作者警告："Outdated or unchecked specifications can give people and agents more false confidence than no specifications at all."（過時或未經檢查的規格文件，給人和 agent 的虛假信心可能比完全沒有規格還多。）

[[F:user-story-and-engineering-change-boundaries|使用者故事與工程變更邊界的實務筆記]] 探討 AI 輔助開發工具在提出 ticket 或 pull request 之前，應該拿到什麼上下文。在某個 user story 上，這個工具似乎是沿著三個看得見的產品區塊來切分工作，但這三塊其實共用部分計算和商業規則。作者會提供給它：被多個區塊共用的規則、讀取或顯示同一個狀態的畫面，以及必須一起變動的實作部分，並由人來確認變更邊界。這個提議尚未驗證，而且這份筆記是工具使用者（而非開發者）的一次回顧。

**延伸閱讀：** [Route Context Just in Time](https://github.com/lopopolo/harness-engineering/blob/trunk/docs/just-in-time-context/README.md) 是外部實務者的觀點，不是 Stanford 課程材料。其中關於把 `AGENTS.md` 當作地圖、分階段提供上下文、讓執行者自己發現下一層的段落，示範了如何用很小的起始上下文，在需要時把 agent 引導到相關文件。文章後段的 context-curator sidecar 和發布控管，屬於超出 Lecture 2 範圍的進階設計提案。

## 自我檢查

一個 agent 累積了很長的工具結果歷史，但只有其中一筆和下一個決策有關。你會把什麼留在立即上下文裡？什麼可以留在「可檢索」的狀態？哪些需求無論怎麼壓縮都必須保留下來？
