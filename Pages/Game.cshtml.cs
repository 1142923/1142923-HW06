using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using TicTacToeHW06.Services;

namespace TicTacToeHW06.Pages;

public class GameModel : PageModel
{
    private GameSession SessionState => new(HttpContext);

    public GameState Current { get; private set; } = new();
    public StatsState Stats { get; private set; } = new();
    public string ResultText { get; private set; } = "";

    public void OnGet(string? mode)
    {
        var state = SessionState.LoadState();

        if (!string.IsNullOrEmpty(mode))
        {
            // 從首頁點「開始手術」時，一律開新局並套用選擇的模式
            var selected = mode == GameService.Two ? GameService.Two : GameService.Single;
            state = NewState(selected);
            SessionState.SaveState(state);
        }
        else if (string.IsNullOrEmpty(state.Board.Trim()))
        {
            state = NewState(state.Mode);
            SessionState.SaveState(state);
        }

        Current = state;
        Stats = SessionState.LoadStats();
        ResultText = ResultLabel(Current);
    }

    public IActionResult OnPostMove([FromBody] MoveRequest request)
    {
        var state = SessionState.LoadState();
        var stats = SessionState.LoadStats();

        if (!state.GameOver && request.Cell is >= 0 and < 9 && state.Board[request.Cell] == GameService.Empty)
        {
            var board = state.Board.ToCharArray();
            var mark = state.Turn;
            board[request.Cell] = mark;
            state.LastMove = request.Cell;
            state.LastOpponentMove = -1;

            var (winner, line) = GameService.Evaluate(board);

            if (winner != "")
            {
                EndGame(state, winner, line, stats);
            }
            else if (state.Mode == GameService.Single)
            {
                // 繳交版本規則：玩家先手 X，住院醫師後手 O，Minimax 完美防守
                var opponentMove = GameService.BestMove(board);
                board[opponentMove] = GameService.Circle;
                state.LastOpponentMove = opponentMove;
                (winner, line) = GameService.Evaluate(board);

                if (winner != "") EndGame(state, winner, line, stats);
                else
                {
                    state.Turn = GameService.Cross;
                    state.Status = "輪到主治醫師（✕），請選擇下一格。";
                }
            }
            else
            {
                // 雙人同機（加值功能）
                state.Turn = mark == GameService.Cross ? GameService.Circle : GameService.Cross;
                state.Status = state.Turn == GameService.Cross
                    ? "輪到玩家 1（✕）。"
                    : "輪到玩家 2（○）。";
            }

            state.Board = new string(board);
            SessionState.SaveState(state);
            SessionState.SaveStats(stats);
        }

        return GameResponse(state, stats);
    }

    public IActionResult OnPostNewGame()
    {
        var state = NewState(SessionState.LoadState().Mode);
        SessionState.SaveState(state);
        return GameResponse(state, SessionState.LoadStats());
    }

    public IActionResult OnPostResetStats()
    {
        var stats = new StatsState();
        SessionState.SaveStats(stats);
        return GameResponse(SessionState.LoadState(), stats);
    }

    private static GameState NewState(string mode) => new()
    {
        Mode = mode == GameService.Two ? GameService.Two : GameService.Single,
        Status = mode == GameService.Two
            ? "玩家 1（✕）先手，請選擇一格。"
            : "主治醫師先手（✕）。住院醫師（○）待命。"
    };

    private static string ResultLabel(GameState state)
    {
        if (!state.GameOver) return "";
        if (state.Winner == "draw") return "STABLE CONDITION";
        if (state.Mode == GameService.Two) return "OPERATION SUCCESSFUL";
        return state.Winner == "X" ? "OPERATION SUCCESSFUL" : "OPERATION FAILED";
    }

    private static void EndGame(GameState state, string winner, int[] line, StatsState stats)
    {
        state.GameOver = true;
        state.Winner = winner;
        state.WinningLine = line;
        state.Turn = ' ';

        if (state.Mode == GameService.Single)
        {
            if (winner == "X")
            {
                state.Status = "OPERATION SUCCESSFUL — 主治醫師完成手術。";
                stats.SinglePlayerWins++;
            }
            else if (winner == "O")
            {
                state.Status = "OPERATION FAILED — 住院醫師接管。";
                stats.SingleComputerWins++;
            }
            else
            {
                state.Status = "STABLE CONDITION — 平手，病況穩定。";
                stats.SingleDraws++;
            }
        }
        else
        {
            if (winner == "X")
            {
                state.Status = "OPERATION SUCCESSFUL — 玩家 1 獲勝。";
                stats.TwoPlayer1Wins++;
            }
            else if (winner == "O")
            {
                state.Status = "OPERATION SUCCESSFUL — 玩家 2 獲勝。";
                stats.TwoPlayer2Wins++;
            }
            else
            {
                state.Status = "STABLE CONDITION — 平手。";
                stats.TwoDraws++;
            }
        }
    }

    private static JsonResult GameResponse(GameState state, StatsState stats)
        => new(new
        {
            board = state.Board,
            status = state.Status,
            turn = state.Turn.ToString(),
            gameOver = state.GameOver,
            winner = state.Winner,
            winningLine = state.WinningLine,
            lastMove = state.LastMove,
            lastOpponentMove = state.LastOpponentMove,
            mode = state.Mode,
            result = ResultLabel(state),
            singlePlayerWins = stats.SinglePlayerWins,
            singleComputerWins = stats.SingleComputerWins,
            singleDraws = stats.SingleDraws,
            twoPlayer1Wins = stats.TwoPlayer1Wins,
            twoPlayer2Wins = stats.TwoPlayer2Wins,
            twoDraws = stats.TwoDraws
        });
}
