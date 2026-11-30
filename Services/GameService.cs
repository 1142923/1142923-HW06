using System.Text.Json;

namespace TicTacToeHW06.Services;

/// <summary>井字棋規則、Minimax 完美防守與 Session 狀態。</summary>
public static class GameService
{
    public const char Empty = ' ';
    public const char Cross = 'X';
    public const char Circle = 'O';
    public const string Single = "single";
    public const string Two = "two";

    public static readonly int[][] WinLines =
    [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];

    public static char GetWinner(char[] board)
    {
        foreach (var line in WinLines)
        {
            var a = board[line[0]];
            if (a != Empty && a == board[line[1]] && a == board[line[2]]) return a;
        }
        return Empty;
    }

    public static int[] FindWinningLine(char[] board)
    {
        foreach (var line in WinLines)
        {
            var a = board[line[0]];
            if (a != Empty && a == board[line[1]] && a == board[line[2]]) return [.. line];
        }
        return [];
    }

    public static bool IsFull(char[] board) => board.All(c => c != Empty);

    /// <summary>回傳 (winner, line)：winner 為 "X" / "O" / "draw" / ""。</summary>
    public static (string Winner, int[] Line) Evaluate(char[] board)
    {
        var winner = GetWinner(board);
        if (winner != Empty) return (winner.ToString(), FindWinningLine(board));
        if (IsFull(board)) return ("draw", []);
        return ("", []);
    }

    /// <summary>Minimax：住院醫師（○）完美防守，深度加分讓勝利更快、失敗更慢。</summary>
    public static int BestMove(char[] board)
    {
        var bestScore = int.MinValue;
        var bestMove = -1;

        for (var i = 0; i < 9; i++)
        {
            if (board[i] != Empty) continue;

            board[i] = Circle;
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
        if (winner == Circle) return 10 - depth;
        if (winner == Cross) return depth - 10;
        if (IsFull(board)) return 0;

        if (maximizing)
        {
            var best = int.MinValue;
            for (var i = 0; i < 9; i++)
            {
                if (board[i] != Empty) continue;
                board[i] = Circle;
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
                board[i] = Cross;
                best = Math.Min(best, Minimax(board, depth + 1, true));
                board[i] = Empty;
            }
            return best;
        }
    }
}

public sealed class GameState
{
    public string Board { get; set; } = new string(GameService.Empty, 9);
    public string Mode { get; set; } = GameService.Single;
    public char Turn { get; set; } = GameService.Cross;
    public bool GameOver { get; set; }
    public string Winner { get; set; } = "";
    public int[] WinningLine { get; set; } = [];
    public int LastMove { get; set; } = -1;
    public int LastOpponentMove { get; set; } = -1;
    public string Status { get; set; } = "主治醫師先手（✕），請選擇一格。";
}

public sealed class StatsState
{
    public int SinglePlayerWins { get; set; }
    public int SingleComputerWins { get; set; }
    public int SingleDraws { get; set; }
    public int TwoPlayer1Wins { get; set; }
    public int TwoPlayer2Wins { get; set; }
    public int TwoDraws { get; set; }
}

public sealed class MoveRequest
{
    public int Cell { get; set; }
}

/// <summary>以 Session 保存棋局、模式與累計戰績。</summary>
public sealed class GameSession(HttpContext context)
{
    private const string StateKey = "ttt_state_v2";
    private const string StatsKey = "ttt_stats_v2";

    public GameState LoadState()
    {
        var json = context.Session.GetString(StateKey);
        return string.IsNullOrEmpty(json)
            ? new GameState()
            : JsonSerializer.Deserialize<GameState>(json) ?? new GameState();
    }

    public void SaveState(GameState state)
        => context.Session.SetString(StateKey, JsonSerializer.Serialize(state));

    public StatsState LoadStats()
    {
        var json = context.Session.GetString(StatsKey);
        return string.IsNullOrEmpty(json)
            ? new StatsState()
            : JsonSerializer.Deserialize<StatsState>(json) ?? new StatsState();
    }

    public void SaveStats(StatsState stats)
        => context.Session.SetString(StatsKey, JsonSerializer.Serialize(stats));
}
