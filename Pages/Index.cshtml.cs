using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace TicTacToeHW06.Pages;

public class IndexModel : PageModel
{
    private const string StateKey = "ttt_state";
    private const string ScoreKey = "ttt_score";

    // 玩家先手為 X，電腦後手為 O（Minimax 完美防守，永不失敗）
    private const char Player = 'X';
    private const char Computer = 'O';
    private const char Empty = ' ';

    private static readonly int[][] WinLines =
    [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // 橫
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // 直
        [0, 4, 8], [2, 4, 6]             // 斜
    ];

    private sealed class GameState
    {
        public string Board { get; set; } = new string(Empty, 9);
        public bool GameOver { get; set; }
        public string Winner { get; set; } = "";
        public List<int> WinningLine { get; set; } = [];
        public string Status { get; set; } = "輪到你了！請選擇一個格子。";
        public int LastPlayerMove { get; set; } = -1;
        public int LastComputerMove { get; set; } = -1;
    }

    private sealed class ScoreState
    {
        public int PlayerWins { get; set; }
        public int ComputerWins { get; set; }
        public int Draws { get; set; }
    }

    public sealed class MoveRequest
    {
        public int Cell { get; set; }
    }

    public string InitialBoard => LoadState().Board;
    public string InitialStatus => LoadState().Status;
    public bool InitialGameOver => LoadState().GameOver;
    public int[] InitialWinningLine => [.. LoadState().WinningLine];
    public int InitialPlayerWins => LoadScore().PlayerWins;
    public int InitialComputerWins => LoadScore().ComputerWins;
    public int InitialDraws => LoadScore().Draws;

    public void OnGet()
    {
        // 第一次進入時確保 Session 中有初始狀態
        LoadState();
        LoadScore();
    }

    public IActionResult OnPostMove([FromBody] MoveRequest request)
    {
        var state = LoadState();
        var score = LoadScore();

        if (!state.GameOver && request.Cell is >= 0 and < 9 && state.Board[request.Cell] == Empty)
        {
            // 玩家落子
            var board = state.Board.ToCharArray();
            board[request.Cell] = Player;
            state.LastPlayerMove = request.Cell;
            state.LastComputerMove = -1;

            if (!ApplyResult(state, board, score))
            {
                // 電腦落子：Minimax 永不敗
                var best = BestMove(board);
                board[best] = Computer;
                state.LastComputerMove = best;
                ApplyResult(state, board, score);
            }

            state.Board = new string(board);
            SaveState(state);
            SaveScore(score);
        }

        return GameResponse(state, score);
    }

    public IActionResult OnPostNewGame()
    {
        var state = new GameState();
        SaveState(state);
        return GameResponse(state, LoadScore());
    }

    public IActionResult OnPostResetScore()
    {
        var score = new ScoreState();
        SaveScore(score);
        return GameResponse(LoadState(), score);
    }

    /// <summary>檢查勝負或平手，並更新戰績；回傳 true 表示遊戲已結束。</summary>
    private static bool ApplyResult(GameState state, char[] board, ScoreState score)
    {
        foreach (var line in WinLines)
        {
            var a = board[line[0]];
            if (a != Empty && a == board[line[1]] && a == board[line[2]])
            {
                state.GameOver = true;
                state.WinningLine = [.. line];
                if (a == Player)
                {
                    state.Winner = "player";
                    state.Status = "你贏了！太神奇了！";
                    score.PlayerWins++;
                }
                else
                {
                    state.Winner = "computer";
                    state.Status = "7-ELEVEN 獲勝！再挑戰一次吧！";
                    score.ComputerWins++;
                }
                return true;
            }
        }

        if (board.All(c => c != Empty))
        {
            state.GameOver = true;
            state.Winner = "draw";
            state.Status = "平手！好事多磨，再來一局！";
            score.Draws++;
            return true;
        }

        state.Status = "輪到你了！請選擇一個格子。";
        return false;
    }

    /// <summary>Minimax：找出電腦(O)的最佳位置，深度加分讓勝利更快、失敗更慢。</summary>
    private static int BestMove(char[] board)
    {
        var bestScore = int.MinValue;
        var bestMove = -1;

        for (var i = 0; i < 9; i++)
        {
            if (board[i] != Empty) continue;

            board[i] = Computer;
            var score = Minimax(board, depth: 0, maximizing: false);
            board[i] = Empty;

            if (score > bestScore)
            {
                bestScore = score;
                bestMove = i;
            }
        }

        return bestMove;
    }

    private static int Minimax(char[] board, int depth, bool maximizing)
    {
        var winner = GetWinner(board);
        if (winner == Computer) return 10 - depth;
        if (winner == Player) return depth - 10;
        if (board.All(c => c != Empty)) return 0;

        if (maximizing)
        {
            var best = int.MinValue;
            for (var i = 0; i < 9; i++)
            {
                if (board[i] != Empty) continue;
                board[i] = Computer;
                best = Math.Max(best, Minimax(board, depth + 1, false));
                board[i] = Empty;
            }
            return best;
        }
        else
        {
            var best = int.MaxValue;
            for (var i = 0; i < 9; i++)
            {
                if (board[i] != Empty) continue;
                board[i] = Player;
                best = Math.Min(best, Minimax(board, depth + 1, true));
                board[i] = Empty;
            }
            return best;
        }
    }

    private static char GetWinner(char[] board)
    {
        foreach (var line in WinLines)
        {
            var a = board[line[0]];
            if (a != Empty && a == board[line[1]] && a == board[line[2]]) return a;
        }
        return Empty;
    }

    private GameState LoadState()
    {
        var json = HttpContext.Session.GetString(StateKey);
        return string.IsNullOrEmpty(json)
            ? new GameState()
            : JsonSerializer.Deserialize<GameState>(json) ?? new GameState();
    }

    private void SaveState(GameState state)
        => HttpContext.Session.SetString(StateKey, JsonSerializer.Serialize(state));

    private ScoreState LoadScore()
    {
        var json = HttpContext.Session.GetString(ScoreKey);
        return string.IsNullOrEmpty(json)
            ? new ScoreState()
            : JsonSerializer.Deserialize<ScoreState>(json) ?? new ScoreState();
    }

    private void SaveScore(ScoreState score)
        => HttpContext.Session.SetString(ScoreKey, JsonSerializer.Serialize(score));

    private static JsonResult GameResponse(GameState state, ScoreState score)
        => new(new
        {
            board = state.Board,
            status = state.Status,
            gameOver = state.GameOver,
            winner = state.Winner,
            winningLine = state.WinningLine,
            lastPlayerMove = state.LastPlayerMove,
            lastComputerMove = state.LastComputerMove,
            playerWins = score.PlayerWins,
            computerWins = score.ComputerWins,
            draws = score.Draws
        });
}
