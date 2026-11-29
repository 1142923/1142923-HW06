# 1142923 HW06 — VHS 井字棋（Tic-Tac-Toe）

以 **ASP.NET Core Web App (Razor Pages) / C#** 製作的井字棋網頁遊戲，主打 **VHS 類比故障（Analog Glitch）** 視覺風格，搭配 Web Audio 音效。

## 作業需求對應

| 需求 | 實作方式 |
| --- | --- |
| 標題加入學號 + HW06 | 標題與頁面標題皆為 `1142923 HW06 - VHS 井字棋` |
| 電腦後手且不敗 | 首頁「繳交模式」鎖定玩家先手 ✕、電腦後手 ○；C# 後端使用 **Minimax** 完美防守，深度加分讓勝利更快、失敗更慢，電腦永不失敗（玩家最佳結果為平手） |
| Web 版並放置 GitHub | Razor Pages 專案，可部署至 GitHub / Azure / 任何 ASP.NET Core 主機 |
| 下棋動態與變化（加分） | VHS 故障抖動、像素化 pop-in、掃描線／軌跡條、勝線掃過、時間碼、戰績跳動、Web Audio 音效 |
| 雙人同機（加值） | 首頁另一張卡片可選「雙人同機」，玩家 1 先手 ✕、玩家 2 後手 ○ |
| 戰績統計 | Session 保存單人（你／控制中心／平手）與雙人（玩家 1／玩家 2／平手）兩組戰績，可清空 |

> 雙人模式為額外加分功能；繳交示範與預設皆為「單人對電腦、玩家先手、不敗 AI」。

## 頁面流程

1. **首頁 `Index`**：選擇玩法 → 顯示玩法說明與累計戰績 → 按「開始錄影」
2. **遊戲頁 `Game`**：3×3 棋盤、狀態列、即時戰績、重新錄影／回設定／清空戰績／音效開關

## 技術結構

- `Services/GameService.cs` — 規則、勝線判定、Minimax、Session 狀態與戰績模型
- `Pages/Index.cshtml(.cs)` — 首頁設定與戰績
- `Pages/Game.cshtml(.cs)` — 遊戲畫面、AI 決策與 JSON handlers
- `wwwroot/css/site.css` — VHS 主題、glitch 動畫、RWD
- `wwwroot/js/site.js` — 棋盤互動、AJAX、Web Audio 音效

API（Razor Page handlers，含 antiforgery 保護）：

- `POST /Game?handler=Move` — `{ "cell": 0~8 }`
- `POST /Game?handler=NewGame`
- `POST /Game?handler=ResetStats`

## 音效說明

全部由 **Web Audio API** 即時合成，無外部音效檔：

- 落子：短促嗶聲
- 電腦落子：雜訊 + 低頻鋸齒波
- 勝利：上行音階
- 失敗：下行音階
- 平手：兩聲提示音

首頁與遊戲頁都有 `🔊 音效：開／關` 按鈕，設定存於 `localStorage`。

## 本機執行

需要 .NET SDK：

```bash
dotnet restore
dotnet run
```

開啟終端機顯示的網址（例如 `http://localhost:5152`）。

## 上傳到 GitHub

使用 GitHub Desktop：

1. 在 GitHub Desktop 開啟本專案資料夾
2. 填寫 Summary 後按 `Commit to main`
3. 按 `Push origin`

## 版權與授權說明

- 本專案為學校課程作業，**非商業用途**。
- 井字棋遊戲邏輯、Minimax AI、VHS 風格 CSS/JS 與音效合成均為原創撰寫；未使用任何品牌 Logo 圖檔。
- 第三方套件：ASP.NET Core、Bootstrap、jQuery 皆為 **MIT 授權**，授權條款請見 `wwwroot/lib/` 各套件目錄下的 LICENSE 檔案。

## 繳交建議格式

1. 作業標題：`1142923 HW06 - VHS 井字棋`
2. GitHub Repository 網址：`https://github.com/1142923/HW06-TicTacToe`
3. 執行畫面截圖（首頁設定、棋盤、glitch 效果、勝線）
4. 簡短說明：電腦後手、Minimax 不敗策略、VHS 主題、音效與雙人加值功能
