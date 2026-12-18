---
title: Lecture 18：程式與軟體工程代理人
en_title: Coding & Software Agents
unit: 程式與主動式代理人
minutes: 60
takeaway: 執行式評測與 harness 共同演化，造就今天的 coding agent。
---

## 什麼是 coding agent？ {slides="2-11"}

這講開頭先把滿街的產品名（OpenHands、Claude Code、Codex、Cursor、Devin……）放一邊，給「coding agent」一個研究上可操作的定義。回想 Lecture 6 的 ReAct：模型在「行動 → 觀察」的迴圈裡跟環境互動，但 ReAct 本身沒規定環境、行動、觀察是什麼。coding agent 就是把它具體化：環境是終端機，行動是 bash 指令，觀察是標準輸出（stdout）。

第 9–11 頁用 ProgramBench 的軌跡一步步示範。這裡要分清兩件事：有的指令只是「看」（列目錄、讀 help），只帶回資訊；有的指令會「改」（寫檔、刪檔），改變了之後指令所面對的工作區。不管哪一種，下一步怎麼走都取決於上一步看到或改到了什麼。

第 8 頁也點出評測任務的範圍：從修一個 GitHub issue，到從零寫出整個 codebase（也就是 vibecoding）。只要能在終端機裡做的事，都能放進這個框架，所以後來任務範圍越長越大。

::: term
**Coding agent**（程式代理人）：環境為終端機、行動為 bash 程式碼的 ReAct 實例，靠執行結果決定下一步。
:::

## 會寫程式的機器：一段簡史 {slides="12-25"}

這段的副標是「在 AI coding 還不叫 AI coding 之前」。1950 年代的編譯器常被視為第一台會寫程式的機器：你給它 Fortran，它幫你寫出組合語言，當時叫「自動程式設計」。1960 年代起，程式語言領域出現程式合成（program synthesis），目標是從「規格」自動產生程式。

規格的形式決定了做法。歸納式合成（inductive synthesis）拿輸入／輸出範例當規格，把程式當成搜尋空間來找。第 18 頁的例子很好懂：目標是 `1→2`、`2→5`、`3→10`，候選 `x*x + x` 跟 `x + 1` 各只對第一組，把前者的平方項和後者的常數拼起來，得到 `x*x + 1`，三組全對。但要注意：符合範例不代表在新輸入上也對。演繹式合成（deductive synthesis，1980 年代）則從形式化規格（限制條件、不變量）出發，靠證明或保持正確性的改寫一步步推導，所以「構造即正確」，前提是規格本身寫對了。

2010 年代開始有人主張自然語言也可以當規格，程式語言和自然語言其實沒那麼不同。接著方法神經化：code2vec 從 word2vec 得到靈感，把方法本體轉成向量來預測方法名稱；NL2Bash 把英文需求翻成 shell 指令，但仍是一次生成、拿文字相似度打分，離 agent 還很遠；CodeBERT 學程式與自然語言的共同表示；CodeBLEU 則把 BLEU 改造成考慮語法結構和資料流的程式相似度指標。

::: term
**Program synthesis**（程式合成）：依據規格（範例、形式化條件或自然語言）自動產生程式。
:::

## 評測第一部：別比長得像，要跑起來看 {slides="26-33"}

到 2020 年左右，我們已經有能生成程式的神經模型，評測方式則是比較輸出和參考答案的文字相似度（例如 CodeBLEU）。接下來投影片用三個「觀察」，說明評測如何從語意相似度一路走到在 GitHub repo 上執行驗證。

觀察一：程式長得像不重要。第 29 頁的階乘例子：遞迴版長得跟迴圈版參考答案完全不同，`factorial(5)` 照樣回傳 120；另一個版本跟參考答案幾乎一樣，卻少乘最後一項，回傳 24。相似度分數會被騙，執行一下就抓得到。

HumanEval 就是這個想法的落實：164 題獨立的 Python 函式題（難度大約是技術面試等級），用單元測試驗證，不再看文字相似度。第 33 頁再指出，同一題模型每次寫的解法都不一樣，所以要多取樣幾次，用 pass@k 衡量「k 個樣本中至少一個通過」的機率。

::: term
**Execution-based evaluation**（執行式評估）：把產生的程式實際執行、用測試判斷對錯，而非比對與參考答案的相似度。
:::

## 觀察二：寫程式本來就是互動的 {slides="34-41"}

人寫程式是「寫 → 跑 → 改」的迴圈，但 HumanEval、APPS、MBPP 都是一次交卷的函式補完題。InterCode 的做法是把 ReAct 套上來：給模型一個終端機環境，程式碼是行動、執行結果是觀察，把互動式寫程式包裝成標準的強化學習（RL）環境。第 38–39 頁的 SQL 例子對照了單輪（只交一條指令）與互動（根據回傳結果決定下一條）的差別。

第 40–41 頁的結果是：只要讓模型在終端機裡寫、跑、除錯，各種任務的表現都變好。以 wiki 整理的數字為例，GPT-4 在 Bash 任務上從單輪的 34.0% 升到 Try Again 設定（有執行回饋、最多十輪）的 48.5%。不過增幅會隨模型、任務、輪數上限而不同。講者也把「成功率對輪數」的圖看成早期的測試時運算（test-time compute）曲線：給更多輪，表現能好多少。

## 觀察三：真實的軟體工程難得多 {slides="42-50"}

HumanEval 頂多反映「面試」那一關。真實的 codebase 有龐大的 API、複雜的相依關係、大量文件和維護者；難點包括超長 context、找出 bug 與該改的位置、理解函式之間的關係、遵守既有風格等等。

SWE-bench 把開源專案歷史上的 issue 和合併的 PR 配對轉成任務：模型拿到 issue 和修正前的 repo 快照，交出一個 patch，然後跑測試。fail-to-pass 測試檢查目標行為有沒有修好，pass-to-pass 測試檢查原本正常的功能沒被弄壞。第 47 頁的 SymPy 例子把 issue、測試 patch、歷史上的正解 patch 並排給你看。原始版本有 2,294 題、來自 12 個 Python repo。

第 49 頁的重點是：模型真的很不會做這件事。例如 Claude 3 Opus 產生的 patch 有 46.56% 能套用，但真正解掉的只有 3.79%。「套得上」只代表格式對，「解掉」才代表行為正確。第 50 頁總結：2020 年是直接生成、比相似度；到 2024 年變成在終端機裡開發、用隱藏的單元測試判定。

::: term
**SWE-bench**：以真實 GitHub issue–PR 配對建構的基準，模型交 patch，以 fail-to-pass 與 pass-to-pass 測試判定是否解決。
:::

## SWE-agent 與 agent–computer interface {slides="51-63"}

既然模型表現很受「它怎麼碰到環境」影響，能不能設計中介層來提升表現？SWE-bench 最早的 baseline 是 RAG：用稀疏檢索（BM25）挑出相關檔案，讓模型一次改完，沒有迭代機會。那直接把 GPT-4 接上終端機呢？問題是模型很難消化原始終端機輸出。第 55 頁列出模型和人類的差異：一步一步離散行動、對雜訊敏感、不能靠 GUI，但人類工具的許多好處它其實也用得上。

SWE-agent 把 InterCode 的迴圈套到 SWE-bench，並重新設計給模型用的指令和回饋，這一層就叫 ACI。第 57 頁特別說明：ACI、harness、scaffold、agent 這幾個詞講的是同一件事。第 58–60 頁回答「為什麼原版 InterCode 不夠」：編輯時顯示附近內容，有語法錯就拒絕並說明；搜尋結果一次彙整，太多就請模型縮小範圍；管理歷史，摺疊舊觀察、移除錯誤動作，避免連鎖失敗（cascading failure）。講者舉例：`rm` 沒有輸出，空字串直接丟回去，聊天訓練出來的模型以為使用者不說話了，還一直自責。所以要明確告訴它「指令沒有輸出」。

成果（第 61–62 頁）：在 SWE-bench Lite 上，GPT-4 Turbo 用 RAG 解 2.67%、純 shell 加示範 11.00%、SWE-agent 18.00%。消融實驗一次只改一個元件：把彙整式搜尋換成逐筆翻頁，降到 12.0%；檢視器改成整檔輸出而非 100 行視窗，降到 12.7%。第 63 頁則分析軌跡：成功的軌跡用了哪些指令、失敗的又敗在哪裡，比只看總解題率更能告訴你該從哪裡下手。

::: term
**Agent–computer interface (ACI)**（代理人–電腦介面）：介於模型和終端機之間、決定可用指令與回饋呈現方式的那一層，也稱 harness 或 scaffold。
:::

## Scaffold 大爆發，然後回歸簡單 {slides="64-73"}

2024 年起 scaffold 創新大量出現，效能更好、更省錢、工具更進階。2024 到 2025 年初，研究者同時嘗試 agent 式和 workflow 式系統；到 2025 年中，幾乎所有 AI coding 系統都是 agent 式。

幾個代表：AutoCodeRover 偏 RAG，嚴格限制搜尋方式；OpenHands 走 SWE-agent 路線，配更廣的工具組與評測，暗示 coding agent 其實就是通用 agent；Agentless 把決策拿掉，固定走「定位 → 修復 → 驗證」，成本低很多卻仍有競爭力；SWE-search 用樹搜尋探索多條軌跡、遇到死路就回溯，以更多測試時運算換成績；mini-SWE-agent 證明模型夠強之後，約 100 行、只用 bash 的 scaffold 就夠了，等於繞回 InterCode；live-SWE-agent 則讓模型在任務中自己寫工具。

第 73 頁總結：系統從偏 workflow 走向以 ReAct 為主、由模型掌舵；模型越強，越不需要人顧（prompt、工具）。scaffold 的創新被拿去訓練模型，模型又能適應各種 scaffold，兩者共同演化。講者的說法是「模型吸收了 harness」：harness 是補模型弱點的權宜之計，弱點被後訓練補掉，harness 就能變簡單。

## 評測第二部：新一代 benchmark 在測什麼 {slides="74-84"}

評測和模型能力已經形成共生循環：評測找出模型還做不好的真實難題 → 大量造出類似環境與任務 → 拿來後訓練 → 再找新難題。新的評測通常是去涵蓋「還沒被追蹤到」的軟體工作。第 76 頁的時間軸把各評測和模型世代並列，但各列任務不同，不能當成同一條分數軸來讀。

接下來幾頁按方向介紹：SWE-bench 的後續擴充語言、repo 和功能涵蓋範圍；Terminal-bench 跳出「改 repo」，改成 70–100 題人工策劃、審查過的大雜燴終端機任務；MLE-bench、PaperBench、PostTrainBench 測模型能不能訓練模型；Commit0、NL2Repo、ProgramBench 測從零寫出整個 codebase；CyBench、CyberGym 聚焦資安（例如 CTF）；SWE-sweep、SWEeper-bench 則把「找出要修的 bug」這件事也交給模型。

讀這些分數時，關鍵是任務給了 agent 什麼起點、verifier 看得到什麼：SWE-bench 的 issue 已經描述症狀，SWE-sweep 連發現問題都是任務的一部分。最後的總結頁把整講串起來：早期是符號式方法，接著是受 LM 研究啟發的神經方法；HumanEval 讓「執行」成為評測核心；InterCode、SWE-bench、SWE-agent 開啟 agentic coding；更難的評測帶來更好的 agent，更好的模型又催生更難的評測。

## 自我檢查 {slides="1"}

1. 為什麼 CodeBLEU 這類相似度指標不足以評估程式？用第 29 頁的階乘例子說明執行式評估多抓到了什麼。
2. InterCode 相對於 HumanEval 改變了什麼？SWE-bench 又在 InterCode 之上改變了什麼？
3. SWE-agent 的 ACI 做了哪些設計來處理「搜尋結果太長」和「編輯引入語法錯誤」？如何用消融實驗確認每個設計真的有用？
4. mini-SWE-agent 只用約 100 行 bash scaffold 就能有好成績，這和「模型吸收了 harness」的說法有什麼關係？
