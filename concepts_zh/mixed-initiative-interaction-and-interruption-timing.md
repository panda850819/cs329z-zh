---
title: 混合主導互動與打斷時機
en_title: Mixed-initiative interaction and interruption timing
question: 代理人什麼時候該保持安靜、提出問題、主動提供協助，或直接採取行動？
---

## 核心概念

**權衡「幫上忙的好處」和「判斷錯誤的代價」。** 在**混合主導（mixed-initiative）**系統裡，使用者和系統都可以發起互動。Horvitz 的例子在系統越來越確信使用者有某個特定目標的過程中，比較「採取行動」和「等待」的期望值 [[L19:12-13]]。GUMBO 把類似的想法套用在建議上：它估計一則建議有多大機率幫得上忙，再權衡有用協助的好處、不想要的打斷所造成的代價，以及錯過幫忙機會的代價 [[L19:27]]。參考 [Horvitz 的論文](https://www.microsoft.com/en-us/research/publication/principles-mixed-initiative-user-interfaces/)，以及 Lecture 19 中 GUMBO 的決策規則 [[L19]]。

同樣的信心程度，可以支持不同的選擇。會議開始前幾分鐘的提醒，可能值得立刻顯示；一則沒有截止期限、又不太確定的提醒，也許最好等使用者有空再說。對使用者目標的信心、一則建議「此刻」的價值，以及執行該動作的權限，是三個分開的判斷。

## 和實務的連結

**實務延伸：** 一個行事曆助理發現了時間衝突。如果衝突很可能自己解決，它可以保持安靜；也可以問使用者哪個會議優先；或者提議幫忙起草一封改期訊息。真正寄出這封訊息，則需要另外做一次授權檢查。見 [[C:tool-interfaces-and-execution-boundaries|工具介面與執行邊界]] 和 [[C:evaluating-proactive-assistance|評估主動式協助]]。

## 自我檢查

如果兩個會議都在五分鐘後開始，你的決定會怎麼改變？在寄出訊息之前，你還會檢查什麼？
