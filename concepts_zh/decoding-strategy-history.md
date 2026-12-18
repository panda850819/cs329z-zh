---
title: 解碼策略簡史：從 beam search 到 nucleus sampling
en_title: "Decoding strategy history: from beam search to nucleus sampling"
question: beam search 為什麼會產生重複、空泛的文字？後來的解碼方法又是如何一步步解決這個問題的？
---

## 核心概念

Lecture 2 指出解碼是一種設計選擇 [[L02]]。貪婪解碼（greedy decoding）和 beam search 比神經語言模型早得多，但下面要談的問題——beam search 產生重複、空泛的文字——直到 **2016 年**、開放式生成（寫故事、對話）成為常見應用之後，才開始受到持續的研究關注。對於翻譯這類有明確方向的生成任務，輸出被輸入緊緊限定，這個問題就不太明顯，這可能就是它這麼晚才浮現的原因。以下大部分內容是外部研究，不是課程內容；各處都附有引用。

### 2016 — Vijayakumar 等人，*Diverse Beam Search* [1]

1. **先前的做法：** beam search——貪婪地保留機率最高的前 B 個候選序列。
2. **問題：** 保留下來的候選彼此幾乎一模一樣，浪費運算，也無法反映任務本身的多樣性。
3. **提出的解法：** 在目標函數中加入一個鼓勵多樣性的項，強迫候選之間彼此不同。
4. **為什麼有效：** 明確獎勵「和其他候選不同」，迫使搜尋去探索不同的可能性，而不是聚集在同一個局部最佳解附近。
5. **剩下的限制：** 仍然只是在 beam search 框架內打補丁，不是一種不同的 token 選擇邏輯。

### 2017 — Shao 等人，*Generating High-Quality and Informative Conversation Responses with Sequence-to-Sequence Models* [2]

1. **先前的做法：** 搭配 MAP 解碼的 beam search。
2. **問題：** 在對話生成上，它會產生簡短、空泛的回應——不連貫（"The sun is in the center of the sun"，太陽在太陽的中心）、重複（"i like cake and cake"，我喜歡蛋糕和蛋糕），或自相矛盾（"I don't own a gun, but I do own a gun"，我沒有槍，但我有槍）；即使用很多個 beam，beam search 產出的 beam 多樣性仍然很低。
3. **提出的解法：** (1) 逐段重新排序（rerank），更早注入多樣性；(2) 用**取樣（sampling）**取代確定性的 MAP 解碼。
4. **為什麼有效：** 如果模型真的學到了回應的分布，那麼用取樣——而不是永遠選機率最高的那一個——就能產生更多樣的回應。
5. **剩下的限制：** 這個取樣方案仍然搭配一套複雜的逐段重新排序流程，不是一條簡單的規則。

### 2018 — Fan、Lewis 與 Dauphin，*Hierarchical Neural Story Generation*（top-k）[3]

1. **先前的做法：** beam search（即使加上多樣性懲罰，本質仍是「保留最好的候選」的邏輯）。
2. **問題：** 容易產生訓練資料中的常見片語和重複的文字。
3. **提出的解法：** **top-k 取樣**——只從機率最高的 k 個候選中隨機取樣。
4. **為什麼有效：** 取樣引入隨機性，打破了因為永遠選「最安全」選項而造成的重複迴圈。
5. **剩下的限制：** k 是固定的，不會隨機率分布的形狀調整。

### 2019 — Holtzman 等人，*The Curious Case of Neural Text Degeneration*（top-p）[4]

1. **先前的做法：** top-k 取樣，永遠從固定大小的候選集合中抽取。
2. **問題：** 當分布很平坦時，太小的 k 會丟掉合理的選項；當分布很尖時，太大的 k 會放進不合理的選項。
3. **提出的解法：** **nucleus（top-p）取樣**——用累積機率門檻 p 動態決定候選集合的大小。
4. **為什麼有效：** 候選集合的大小會自動適應分布的形狀。
5. **剩下的限制：** 這純粹是推論時的修正；它沒有處理模型為什麼一開始就偏向產生重複文字——作者指出未來的工作應該結合訓練時與推論時的解法，並以 Welleck 等人（2020）作為早期例子。

### 參考文獻

1. Vijayakumar, A. K., et al. (2016). Diverse Beam Search: Decoding Diverse Solutions from Neural Sequence Models. arXiv:1610.02424.
2. Shao, L., et al. (2017). Generating High-Quality and Informative Conversation Responses with Sequence-to-Sequence Models. EMNLP 2017. arXiv:1701.03185.
3. Fan, A., Lewis, M., & Dauphin, Y. (2018). Hierarchical Neural Story Generation. arXiv:1805.04833.
4. Holtzman, A., Buys, J., Du, L., Forbes, M., & Choi, Y. (2020). The Curious Case of Neural Text Degeneration. ICLR 2020. arXiv:1904.09751.

## 和實務的連結

**尚未涵蓋（已知存在，但本頁未查證）：**

- Welleck 等人 2020——一種訓練時的修正（unlikelihood loss），Holtzman 等人 2019 直接點名過。
- Contrastive search（約 2022）、typical sampling（約 2022）。
- 正式環境中常用的實務技巧（重複懲罰／頻率懲罰、較新的 min-p 取樣等）。

## 自我檢查

一個 agent 分別產生一段簡短的事實型回答和一篇開放式故事。你預期 top-p 取樣對兩者的影響一樣大嗎？為什麼？
