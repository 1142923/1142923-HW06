# 1142923 HW06 — Surgical Record 井字棋

以 **ASP.NET Core Web App (Razor Pages) / C#** 製作的井字棋網頁游戏，風格為 **Surgical Record（手術病歷）**：棋盤是 X 光片／病歷表，玩家是**主治醫師**，電腦是 **AI 住院醫師**。

## 作業需求對應

| 需求 | 實作方式 |
| --- | --- |
| 標題加入學號 + HW06 | 標題與頁面標題皆含 `1142923 HW06`，首頁標題為 `1142923 HW06 - Surgical Record` |
| 電腦後手且不敗 | 首頁「繳交模式」鎖定玩家先手 ✕、AI 後手 ○；C# 後端使用 **Minimax** 完美防守。已用程式枚舉 951 條玩家進攻路線驗證：玩家勝 0、AI 勝 386、平手 183 |
| Web 版並放置 GitHub | Razor Pages 專案，可部署至 GitHub / Azure / 任何 ASP.NET Core 主機 |
| 下棋動態與變化（加分） | CSS 手術刀／病灶圈選、十字定位線、心電圖即時跑動、落子尖峰、勝線波形拉高、開場像素動畫、復古街機 BGM |
| 雙人同機（加值） | 首頁另一張卡片可選「雙人同機會診」，玩家 1 先手 ✕、玩家 2 後手 ○ |
| 戰績統計 | Session 保存單人（主治醫師／AI 住院醫師／穩定）與雙人（玩家 1／玩家 2／穩定）兩組戰績，可清空 |

> 雙人模式為額外加分功能；繳交示範與預設皆為「單人對 AI、玩家先手、不敗 AI」。

## 頁面流程

1. **首頁 `Index`**：CASE #HW06 病歷封面 → 選擇模式 → 查看手術須知與病歷戰績 → 進入手術室
2. **遊戲頁 `Game`**：開場像素動畫（點擊後啟動 BGM）→ X 光片棋盤 + 心電圖監視器 → 即時戰績 → 重新開刀／回病歷／音效／音樂／清空戰績

## 視覺與音效

- **配色**：無菌白 `#f7fafc`、手術藍 `#0b7285`、心電綠 `#22c55e`、病歷紅 `#dc2626`
- **棋子**：已拋棄傳統 ✕/○；玩家為 CSS 畫出的**手術刀**（藍色刀柄 + 紅色刀刃），AI 為 CSS 畫出的不規則**病灶**（綠藍膿瘍 + 紅色小病灶點）
- **心電圖**：Canvas 即時繪製；每次落子觸發尖峰，連成三格時波形持續拉高
- **結果文字**：`OPERATION SUCCESSFUL` / `OPERATION FAILED` / `STABLE CONDITION`
- **音效**：Web Audio 合成的心電圖嗶聲、器械喀噠、勝利／失敗音階
- **背景音樂**：Web Audio 合成的 32 步復古街機迴圈（ square 旋律 + triangle 低音 + noise 鼓點），可獨立開關
- **開場動畫**：像素進度條 + `SYSTEM BOOT · LOADING CASE #HW06`，點擊「開始手術」後啟動配樂

音效與背景音樂各自有開關，偏好存於 `localStorage`。受限於瀏覽器自動播放政策，BGM 會在首次點擊（開場按鈕或音樂開關）後開始。

## 技術結構

- `Services/GameService.cs` — 規則、勝線判定、Minimax、Session 狀態與戰績模型
- `Pages/Index.cshtml(.cs)` — 首頁病歷封面、模式選擇與戰績
- `Pages/Game.cshtml(.cs)` — 手術室畫面、AI 決策與 JSON handlers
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
- 井字棋邏輯、Minimax AI、Surgical Record CSS/JS、心電圖與 Web Audio 配樂皆為原創撰寫；未使用任何品牌 Logo 圖檔。
- 第三方套件：ASP.NET Core、Bootstrap、jQuery 皆為 **MIT 授權**，授權條款請見 `wwwroot/lib/` 各套件目錄下的 LICENSE 檔案。

## 繳交建議格式

1. 作業標題：`1142923 HW06 - Surgical Record 井字棋`
2. GitHub Repository 網址：`https://github.com/1142923/HW06-TicTacToe`
3. 執行畫面截圖：首頁病歷、開場像素動畫、X 光片棋盤、心電圖尖峰、勝利波形
4. 簡短說明：電腦後手、Minimax 不敗策略、Surgical Record 主題、音效／BGM 與雙人加值功能
