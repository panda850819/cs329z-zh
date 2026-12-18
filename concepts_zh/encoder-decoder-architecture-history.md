---
title: 從 n-gram 查表到 decoder-only Transformer
en_title: From n-gram lookup to decoder-only Transformers
question: 語言模型的架構是怎麼從 n-gram 查表一路演變成今天的 decoder-only Transformer？每一步解決了什麼問題、又留下什麼限制？
---

## 核心概念

以下內容大多是追溯這套架構歷史的外部研究，不是課程內容的摘要。文中各處都附了引用，完整書目見文末的參考文獻。

### 最深的根：一個通訊工程問題

Shannon 想解決的是一個通訊工程問題：如何透過頻寬有限、有雜訊的通道（例如電話線或電報），把訊息從一點準確地傳到另一點。這個問題牽涉的是編碼、頻寬和訊號品質——一開始跟「語言」一點關係都沒有。

結果發現，要有效又準確地傳輸，背後是一個數學問題：有效率的編碼方案必須先知道一則訊息實際上帶有多少資訊。如果文字裡每個字母出現機率都一樣、彼此毫無關聯（純隨機），每個字母帶的資訊量就相同，也就無法壓縮。真實的語言不是這樣——「Q」後面極有可能接「U」。這種統計規律代表英文文字沒有表面上那麼隨機；原因不是可能的組合數很少，而是這些組合出現的機率並不相等。

**動機：** Shannon 需要一個方法，具體展示真實語言到底有多少統計規律，才能回答「一則訊息理論上最少需要多少位元來編碼」。

**方法：** 他建構了一系列逐步逼近英文的近似——從隨機字母、依頻率加權的字母，到雙字母（digram）結構、三字母（trigram）結構——顯示考慮的前文越多，生成的文字就越接近真正的英文。這證明英文的統計結構是真實且可量化的；這個量後來成為**熵（entropy）**，正是 Shannon 回答壓縮／傳輸效率問題真正需要的東西。*（作者的詮釋，不是 Shannon 本人的主張：這種「根據前文預測下一個符號」的框架，也是今天所謂生成式 AI 的核心機制。）*

**一句話總結：** 為了解決有效傳輸的工程問題，Shannon 需要量化語言的統計規律；而他的方法——用越來越長的上下文來逼近真實語言——意外成為後來所有生成式語言模型的共同祖先。

### 2003 — Bengio 等人，*A Neural Probabilistic Language Model* [1]

1. **先前做法：** n-gram 查表——記錄訓練資料中出現過的每個詞組合，以及它後面接什麼詞的機率。
2. **問題：** 詞的組合數量呈組合爆炸；再大的訓練語料也不可能涵蓋全部，所以遇到沒看過的組合就查不到。
3. **提出的解法：** 用神經網路取代查表。把每個詞表示成一個向量，再根據固定視窗內前面幾個詞的向量，預測下一個詞的機率分布。
4. **為什麼有效：** 語意相近的詞有相近的向量，所以模型可以靠向量相似度、而不是精確查表，推廣到沒看過的組合。
5. **仍存在的限制：** 仍然受限於固定長度的上下文視窗——用來預測下一個詞沒問題，但不適合翻譯這類任務，因為輸入和輸出是長度不同、彼此沒有對齊的序列。

**n-gram 與神經網路——估計的是同一件事，只是做法不同：**

| | n-gram 查表 | 神經網路 |
|---|---|---|
| 估計的對象 | 給定上下文時，下一個詞的機率 | 相同 |
| 怎麼估計 | 離散計數：出現次數 ÷ 總數 | 連續向量 + 可訓練的函數 |
| 沒看過的組合 | 表裡沒有這一格，查不到 | 只要該組合在向量空間中接近看過的組合，仍可給出機率 |
| 本質上是什麼 | 統計估計 | 統計估計（另一種實作） |

### 2013–2015 — 從固定長度到可變長度：幾個團隊殊途同歸到 encode/decode

Bengio 式的固定視窗，處理不了輸入和輸出是長度不同、事先也不知道長度的序列的任務。Sutskever 等人直接點名三種這類任務：**機器翻譯**（一句話和它的譯文長度很少對得上）、**語音辨識**（一段音訊對應到一份逐字稿，兩者長度沒有固定關係）、**問答**（問題可能很短、答案很長，反之亦然）。另外兩個常被舉的例子是**摘要**和**對話**，但這篇論文沒有點名。

以下論文按時間順序排列。它們描述的是幾個研究團隊在大約兩年內各自研究密切相關的想法，而不是單一的直接傳承——Sutskever 等人自己描述與其他論文的關係時，用的是 "closely related to"（密切相關）和 "related to"（相關），而不是 "based on"（以之為基礎）。

**2013（10 月）— Kalchbrenner & Blunsom，*Recurrent Continuous Translation Models* [2]**
用卷積網路表示原文句子，用遞迴語言模型生成譯文。作者報告：相對於標準譯文的困惑度（perplexity），比當時最先進的基於對齊的翻譯模型低 43% 以上；用來重新排序 n-best 翻譯清單時，表現可比肩最先進的系統。Sutskever 等人後來形容這篇論文是第一個把整個輸入句子映射成一個向量的研究。

**2014（6 月）— Cho 等人，*Learning Phrase Representations using RNN Encoder–Decoder* [3]**
提出 RNN Encoder–Decoder：一個 RNN 把可變長度的原文序列編碼成固定長度的向量；另一個 RNN 再把這個向量解碼回可變長度的目標序列。在這篇論文裡，模型的輸出只被當成既有片語式統計機器翻譯（SMT）系統評分函數中的一個額外特徵，而不是獨立的翻譯器。論文也提出一種新的閘控隱藏單元，有兩個閘（reset 和 update），並明說它受 LSTM 單元啟發但計算更簡單（LSTM 單元有四個閘控單元）。

**2014（9 月）— Sutskever、Vinyals & Le，*Sequence to Sequence Learning with Neural Networks* [4]**
用同樣的 encoder/decoder 想法，搭配深層 LSTM，直接生成譯文，不經過 SMT 系統。在 WMT'14 英翻法任務上，得到的 BLEU 分數（34.8）超過在同一測試集上評估的片語式 SMT 基線（33.3）。

**2014（9 月）— Cho 等人（第二篇），*On the Properties of Neural Machine Translation: Encoder–Decoder Approaches* [5]**
測試上述論文的 encoder-decoder 做法，發現隨著句子變長、未知詞變多，翻譯品質迅速下降。

**2015 — Bahdanau、Cho & Bengio，*Neural Machine Translation by Jointly Learning to Align and Translate* [6]**
直接引用上面的發現作為動機："Cho et al. (2014b) showed that indeed the performance of a basic encoder–decoder deteriorates rapidly as the length of an input sentence increases."（Cho 等人（2014b）證實，基本 encoder–decoder 的表現確實會隨輸入句子變長而迅速惡化。）提出**注意力機制（attention mechanism）**：在每一個解碼步驟，解碼器對原文句子的每個位置做軟性搜尋，並（軟性地）挑出相關的部分，而不是只依賴單一個固定向量。

### 2017 — Vaswani 等人，*Attention Is All You Need* [7]

1. **先前做法：** 加上注意力的 RNN 式 encoder-decoder。
2. **問題：** RNN 依序計算隱藏狀態（h_t 取決於 h_{t-1}），這本質上就排除了在單一訓練樣本內平行化的可能。
3. **提出的解法：** 完全拿掉遞迴，只用注意力建構模型——也就是 **Transformer**。
4. **為什麼有效：** 沒有遞迴之後，整個序列可以平行處理；注意力仍然能捕捉不論距離多遠的依賴關係。
5. **仍存在的限制：** 仍是完整的 encoder-decoder 架構，適合像翻譯這種輸入和輸出確實是不同東西的任務。

### 2018 — Radford 等人（GPT-1），*Improving Language Understanding by Generative Pre-Training* [8]

1. **先前做法：** 大多數 NLP 任務依賴監督式學習，每個任務都從頭用標註資料訓練；當時最有說服力的利用無標註文字的嘗試，僅限於詞層級的預訓練詞向量（word embeddings）。
2. **問題：** 大多數 NLP 任務的標註資料都很稀少，人工標註又慢又貴。
3. **提出的解法：** 兩階段做法——先做非監督式的生成式預訓練（語言模型目標），再做監督式微調。架構是 Transformer，具體來說是 decoder-only 變體——這是一個既有的設計選擇，搭配語言模型目標使用。模型本身在各任務間保持不變（與任務無關，task-agnostic）；微調時則搭配「任務感知的輸入轉換」（task-aware input transformations），把每個任務的結構化輸入轉成單一的 token 序列，只需對架構做極少的修改。
4. **為什麼有效：** 預訓練已經學到廣泛的語言知識，所以微調只需要少量標註資料就能適應；相較於先前為每個任務設計專屬架構的做法，這讓同一個模型架構可以跨任務推廣，只改輸入格式，不改架構本身。

**生成式預訓練和微調各做什麼：**

1. **生成式預訓練：** 模型先在大量無標註文字上訓練一件簡單的事——預測下一個詞。例如給定「今天天氣非常」，模型學會預測下一個詞可能是「好」、「晴朗」、「冷」等等。這個階段完全不需要人工標註，因為文字本身就含有「下一個詞是什麼」的答案。模型在這個階段學到廣泛的語言知識。
2. **微調：** 預訓練之後，只需要少量標註資料就能讓模型適應每個特定任務。重點是**模型架構本身不變**（同一個模型可以用在情緒分類、意圖分類或問答上）——改變的是**輸入格式**，它被轉成每個任務專屬的 token 序列（這就是「任務感知的輸入轉換」）。

**不同的輸入格式如何轉成單一 token 序列：**

先前的做法是在遷移過來的表示之上，再加一個任務專屬的架構（論文引用為 [43][44] 的那類做法）；GPT-1 改用純粹的輸入格式轉換取代這一步，模型架構幾乎不動。論文為四種任務類型給出具體的轉換方式，都用特殊 token（開始 ⟨s⟩、結束 ⟨e⟩、分隔符 $）把輸入變成一段連續的序列：

- **分類：** 輸入本來就是一段連續文字，不需轉換。
- **文字蘊含（textual entailment）：** 把前提 p 和假設 h 串接，中間放分隔符：`⟨s⟩ p $ h ⟨e⟩`。
- **相似度：** 因為「A 和 B 相似」等同於「B 和 A 相似」，順序不該影響答案，所以兩種順序都跑一次（`⟨s⟩ A $ B ⟨e⟩` 和 `⟨s⟩ B $ A ⟨e⟩`），把得到的兩個表示相加後再送進輸出層。
- **問答／常識推理：** 給定文件 z、問題 q 和每個候選答案 a_k，各自組成一段序列 `⟨s⟩ z q $ a_k ⟨e⟩`，每個候選答案獨立送進模型。

**最後的預測如何解碼：**

序列通過模型後，取最後一個位置的隱藏狀態，送進一個線性層，再依任務解讀：

- 分類／蘊含：線性層對每個類別輸出一個分數，經過 softmax 得到機率分布；機率最高的類別就是預測結果。
- 相似度：先把兩個方向的表示加總，再經過線性層和 softmax。
- 問答／常識推理：每個候選答案各得一個分數，所有候選的分數一起經過 softmax；機率最高的候選就是模型選的答案。

## 和實務的連結

**標註資料稀缺在實務上長什麼樣，以及和先前做法的對比（GPT-1 一節的例子）：**

舉例來說，一家電商公司要建立客服自動化，可能需要三種能力：（1）把顧客訊息分類成正面或負面，（2）分類訊息是關於退貨、運送還是產品規格，（3）根據產品描述回答顧客問題。每個任務都需要自己的人工標註範例，任務越多，標註工作量就越大。在先前的做法下，這三個任務通常各需一份標註資料集、各訓練一個模型——而大量的無標註文字（商品評論、論壇貼文、新聞文章）卻閒置沒用。問題於是變成：這些無標註文字能不能降低每個任務所需的標註資料量？GPT-1 的生成式預訓練加微調，正是對這個問題的回答。

## 尚未涵蓋（已知存在，但本頁尚未查證）

- **LSTM 的起源**（Elman 1990 → Hochreiter & Schmidhuber 1997）——為什麼 RNN 當初會演變出 LSTM 這種閘控設計；這是 Sutskever 等人和 Cho 等人用作 encoder/decoder 的 LSTM 的技術祖先。
- **n-gram 稀疏資料平滑的支線**（Good 1953 → Jelinek & Mercer 1980 → Katz 1987 → Kneser-Ney 1995）——n-gram 查表做法在神經網路接手之前，如何修補自己的稀疏資料問題；這是與 Bengio（2003）不同的另一條系譜。
- **GPT-1 之後的架構分支**（GPT-2/GPT-3、BERT、T5）——decoder-only 確立之後領域如何分化，包括 encoder-only（BERT）和完整 encoder-decoder（T5）等替代方案。
- **GPT-1 本身所引用、支持 decoder-only 生成的原始論點**（該論文的參考文獻 [34]）——GPT-1 實際上據以選擇 decoder-only 的那篇更早的論文，以及那篇論文如何為這個選擇辯護。
- **Hermann and Blunsom（2014）**——同一時期一條平行、非生成式的研究路線，比較的是跨語言的句子表示，而不是對序列做編碼和解碼。
- **Pouget-Abadie 等人（2014）**——作者大致與 Cho 等人（2014b）相同，針對同一個長句品質下降的問題提出另一種修正：用自動分句，而不是注意力。

## 自我檢查

Bengio 2003 年的模型和 GPT-1 都在預測下一個詞的機率分布。兩者之間具體改變了什麼，讓 GPT-1 能處理 Bengio 的模型處理不了的任務？又有什麼*沒有*改變？

## 參考文獻

1. Bengio, Y., Ducharme, R., Vincent, P., & Jauvin, C. (2003). A Neural Probabilistic Language Model. *Journal of Machine Learning Research*, 3, 1137–1155.
2. Kalchbrenner, N., & Blunsom, P. (2013). Recurrent Continuous Translation Models. In *Proceedings of EMNLP 2013*, pages 1700–1709.
3. Cho, K., van Merriënboer, B., Gulcehre, C., Bougares, F., Schwenk, H., & Bengio, Y. (2014). Learning Phrase Representations using RNN Encoder–Decoder for Statistical Machine Translation. EMNLP 2014. arXiv:1406.1078.
4. Sutskever, I., Vinyals, O., & Le, Q. V. (2014). Sequence to Sequence Learning with Neural Networks. arXiv:1409.3215.
5. Cho, K., van Merriënboer, B., Bahdanau, D., & Bengio, Y. (2014). On the Properties of Neural Machine Translation: Encoder–Decoder Approaches. Eighth Workshop on Syntax, Semantics and Structure in Statistical Translation. arXiv:1409.1259.
6. Bahdanau, D., Cho, K., & Bengio, Y. (2015). Neural Machine Translation by Jointly Learning to Align and Translate. ICLR 2015. arXiv:1409.0473.
7. Vaswani, A., Shazeer, N., Parmar, N., Uszkoreit, J., Jones, L., Gomez, A. N., Kaiser, Ł., & Polosukhin, I. (2017). Attention Is All You Need. NeurIPS 2017. arXiv:1706.03762.
8. Radford, A., Narasimhan, K., Salimans, T., & Sutskever, I. (2018). Improving Language Understanding by Generative Pre-Training. OpenAI Technical Report.

Shannon, C. E. (1948). A Mathematical Theory of Communication. *The Bell System Technical Journal*, 27(3), 379–423, 623–656.
