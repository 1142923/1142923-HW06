using Microsoft.AspNetCore.Mvc.RazorPages;
using TicTacToeHW06.Services;

namespace TicTacToeHW06.Pages;

public class IndexModel : PageModel
{
    private GameSession SessionState => new(HttpContext);

    public StatsState Stats { get; private set; } = new();
    public string? LastMode { get; private set; }

    public void OnGet()
    {
        Stats = SessionState.LoadStats();
        LastMode = SessionState.LoadState().Mode;
    }
}
