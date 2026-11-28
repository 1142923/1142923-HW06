# 1142923 HW06 — 7-ELEVEN 井字棋（Tic-Tac-Toe）

以 **ASP.NET Core Web App (Razor Pages) / C#** 實作的井字棋網頁遊戲，採用 7-ELEVEN 便利商店視覺風格。

## 作業需求對應

| 需求 | 實作方式 |
| --- | --- |
| 標題加入學號 + HW06 | 標題與頁面標題皆為 `1142923 HW06 - 7-ELEVEN 井字棋` |
| 電腦後手且不敗 | 玩家固定先手（✕），電腦後手（○）；後端使用 **Minimax** 演算法完美防守，深度加分讓勝利更快、失敗更慢，因此電腦永不失敗（玩家最佳結果為平手） |
| Web 版並放置 GitHub | Razor Pages 專案，可部署至 GitHub / Azure / 任何 ASP.NET Core 主機 |
| 下棋動態與變化（加分） | 棋子 pop-in 動畫、勝線繪製動畫、格子 hover 效果、戰績數字跳動、思考中指示燈、紙屑慶祝、跑馬燈、RWD 響應式 |
| 7-11 風格 | 紅／橙／綠三色條、招牌 logo、OPEN 24H 徽章、便利商店跑馬燈與配色 |

## 技術結構

- `Pages/Index.cshtml` — 遊戲畫面（7-ELEVEN 主題）
- `Pages/Index.cshtml.cs` — 遊戲規則、Minimax AI、Session 狀態與戰績、JSON API handlers
- `Program.cs` — 註冊 Razor Pages 與 Session
- `wwwroot/css/site.css` — 全部視覺樣式與動畫
- `wwwroot/js/site.js` — 棋子互動、AJAX 請求與動畫控制

API（Razor Page handlers，含 antiforgery 保護）：

- `POST /?handler=Move` — 傳 `{ "cell": 0~8 }`，回傳更新後的棋盤與狀態
- `POST /?handler=NewGame` — 開新局（玩家仍為先手）
- `POST /?handler=ResetScore` — 重置累計戰績

## 本機執行

需要 .NET SDK（本機使用 11.0.100-rc）：

```bash
dotnet restore
dotnet run
```

開啟終端機顯示的網址（例如 `http://localhost:5152`）。

## 上傳到 GitHub

使用 GitHub Desktop：

1. `File` → `Add Local Repository` → 選擇本專案資料夾
2. 填寫 Summary 後按 `Commit to main`
3. 按 `Publish repository` → 選帳號 → Publish

或使用 Git 指令：

```bash
git add .
git commit -m "HW06 7-ELEVEN Tic-Tac-Toe"
git push -u origin main
```

> `.gitignore` 已排除 `bin/`、`obj/` 等組建暫存檔。

## 版權與授權說明

- 本專案為學校課程作業，**非商業用途**。
- 井字棋遊戲邏輯、Minimax AI、7-11 風格 CSS/JS 均為原創撰寫；畫面上的 `7-ELEVEN / 統一超商` 字樣僅為作業風格的文字重現，**未使用官方 Logo 圖檔**，相關商標權歸原權利人所有。
- 第三方套件：ASP.NET Core、Bootstrap、jQuery 皆為 **MIT 授權**，授權條款請見 `wwwroot/lib/` 各套件目錄下的 LICENSE 檔案。
- 若要公開展示或作為商業用途，請先取得商標權人授權，或將品牌字樣替換為自創便利商店名稱。

## 繳交建議格式

1. 作業標題：`1142923 HW06 - 7-ELEVEN 井字棋`
2. GitHub Repository 網址（含原始碼與 README）
3. 執行畫面截圖（棋盤、戰績、勝線動畫）
4. 簡短說明：電腦後手、Minimax 不敗策略、加分動態設計
