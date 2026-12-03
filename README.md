[![1142923-HW06 封面](https://1142923.github.io/1142923-HW06/cover.svg)](https://1142923.github.io/1142923-HW06/)

# 1142923-HW06 — Surgical Record 井字棋

> **🎮 [點這裡直接玩遊戲（免安裝）](https://1142923.github.io/1142923-HW06/)**
>
> 單人模式：`https://1142923.github.io/1142923-HW06/game.html?mode=single`　｜　雙人模式：`https://1142923.github.io/1142923-HW06/game.html?mode=two`

以 **ASP.NET Core Web App (Razor Pages) / C#** 製作的井字棋網頁遊戲，風格為 **Surgical Record（手術病歷）**：病號為**蘇阿琳**（身份證字號 `1142923`），診斷為 **A 型流感（A 流）**；棋盤是 X 光片／病歷表，玩家是**主治醫師**，對手是**病毒**。

## 作業需求對應

| 需求 | 實作方式 |
| --- | --- |
| 標題加入學號 + HW06 | 標題與頁面標題皆含 `1142923-HW06`，首頁標題為 `1142923-HW06 - Surgical Record` |
| 電腦後手且完美防守 | 首頁「繳交模式」為玩家先手 ✕、病毒後手 ○；C# 後端使用 **Minimax** 完美防守。已用程式枚舉 951 條玩家進攻路線驗證：玩家勝 0、病毒勝 386、平手 183 |
| Web 版並放置 GitHub | Razor Pages 專案，可部署至 GitHub / Azure / 任何 ASP.NET Core 主機 |
| 下棋動態與變化（加分） | CSS 圈圈叉叉、十字定位線、心電圖即時跑動、落子尖峰、勝線波形拉高、開場像素病房動畫、復古街機 BGM |
| 雙人同機（加值） | 首頁另一張卡片可選「雙人同機會診」，玩家 1 先手 ✕、玩家 2 後手 ○ |
| 戰績統計 | Session 保存單人（主治醫師／病毒／穩定）與雙人（玩家 1／玩家 2／穩定）兩組戰績，可清空 |

## 頁面流程

1. **首頁 `Index`**：CASE #HW06 病歷封面 → 住院像素病房與 A 流小故事 → 選擇模式 → 查看手術須知與病歷戰績 → 進入手術室
2. **遊戲頁 `Game`**：開場像素動畫與住院小故事 → X 光片棋盤 + 心電圖監視器 → 結束後出現「病歷結語」結尾故事 → 即時戰績 → 重新開刀／回病歷／音效／音樂／清空戰績

## 視覺與音效

- **配色**：無菌白 `#f7fafc`、手術藍 `#0b7285`、心電綠 `#22c55e`、病歷紅 `#dc2626`
- **棋子**：圈圈叉叉 ✕ / ○，以 CSS 畫出，保留手術病歷的十字定位線與圈選質感
- **心電圖**：Canvas 即時繪製；每次落子觸發尖峰，連成三格時波形持續拉高
- **結果文字**：`OPERATION SUCCESSFUL` / `OPERATION FAILED` / `STABLE CONDITION`
- **音效**：Web Audio 合成的心電圖嗶聲、器械喀噠、勝利／失敗音階
- **背景音樂**：Web Audio 合成的 32 步復古街機迴圈（square 旋律 + triangle 低音 + noise 鼓點），可獨立開關
- **開場動畫**：像素病房（巡房醫師、點滴、心電圖、心跳）＋ 進度條 `病歷載入中 · CASE #HW06`；故事分兩段：首頁病歷放第一段，按「開始手術」時在開場畫面浮現第二段
- **病人動畫**：遊戲頁心電圖下方顯示蘇阿琳像素小動畫（眨眼、揮手、讀資料結構／計網課本）
- **結尾故事**：棋局結束後以彈出動畫顯示「DISCHARGE SUMMARY / 結尾病歷」，由 C# 依勝／敗／平手（含雙人會診）產生不同的病毒病歷小結；第二章的蘇阿琳不只繼續住院，還要讀資料結構跟計算機網路，與開場住院故事呼應

音效與背景音樂各自有開關，偏好存於 `localStorage`。受限於瀏覽器自動播放政策，BGM 會在首次點擊（開場按鈕或音樂開關）後開始。

## 技術結構

- `Services/GameService.cs` — 規則、勝線判定、Minimax 完美防守、Session 狀態與戰績模型
- `Pages/Index.cshtml(.cs)` — 首頁病歷封面、模式選擇與戰績
- `Pages/Game.cshtml(.cs)` — 手術室畫面、病毒決策、結尾故事與 JSON handlers
- `Pages/Shared/_PixelWard.cshtml` — 住院病房像素小動畫
- `Pages/Shared/_WardStory.cshtml` — A 流住院小故事（開場）
- `wwwroot/css/site.css` — Surgical Record 主題、CSS 棋子、心電圖面板、像素動畫、RWD
- `wwwroot/js/site.js` — 棋盤互動、AJAX、Web Audio 音效與 BGM、Canvas 心電圖

API（Razor Page handlers，含 antiforgery 保護）：

- `POST /Game?handler=Move` — `{ "cell": 0~8 }`
- `POST /Game?handler=NewGame`
- `POST /Game?handler=ResetStats`

## 本機執行

需要 .NET SDK：

```bash
dotnet restore
dotnet run
```

開啟終端機顯示的網址（例如 `http://localhost:5152`），點擊「進入手術室」，再點擊「開始手術」即可啟動配樂。

## 上傳到 GitHub

使用 GitHub Desktop：

1. 在 GitHub Desktop 開啟本專案資料夾
2. 填寫 Summary 後按 `Commit to main`
3. 按 `Push origin`

## 版權與授權說明

- 本專案為學校課程作業，**非商業用途**。
- 井字棋邏輯、Minimax 防守策略、Surgical Record CSS/JS、心電圖與 Web Audio 配樂皆為原創撰寫；未使用任何品牌 Logo 圖檔。
- 第三方套件：ASP.NET Core、Bootstrap、jQuery 皆為 **MIT 授權**，授權條款請見 `wwwroot/lib/` 各套件目錄下的 LICENSE 檔案。

## 繳交建議格式

1. 作業標題：`1142923-HW06 - Surgical Record 井字棋`
2. GitHub Repository 網址：`https://github.com/1142923/1142923-HW06`
3. 執行畫面截圖：首頁病歷、開場像素動畫、A 流住院小故事、X 光片棋盤、心電圖尖峰、勝利波形
4. 簡短說明：電腦後手、Minimax 完美防守、Surgical Record 主題、音效／BGM 與雙人加值功能
