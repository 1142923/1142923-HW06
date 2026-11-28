(function () {
    'use strict';

    const initial = window.TTT_INITIAL || {};

    const state = {
        board: String(initial.board || '         ').padEnd(9, ' ').slice(0, 9),
        status: initial.status || '',
        gameOver: !!initial.gameOver,
        winningLine: initial.winningLine || [],
        playerWins: initial.playerWins || 0,
        computerWins: initial.computerWins || 0,
        draws: initial.draws || 0
    };

    let busy = false;

    const boardEl = document.getElementById('board');
    const cells = Array.from(document.querySelectorAll('.cell'));
    const statusBar = document.getElementById('statusBar');
    const statusText = document.getElementById('statusText');
    const winLine = document.getElementById('winLine');
    const tokenInput = document.querySelector('input[name="__RequestVerificationToken"]');
    const scoreEls = {
        player: document.getElementById('playerWins'),
        computer: document.getElementById('computerWins'),
        draw: document.getElementById('draws')
    };

    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    function renderBoard(previousBoard) {
        cells.forEach((cell, index) => {
            const mark = state.board[index];
            const changed = previousBoard && previousBoard[index] !== mark;

            cell.classList.remove('x', 'o', 'just-placed', 'winning');
            if (mark === 'X') cell.classList.add('x');
            if (mark === 'O') cell.classList.add('o');
            if (changed && (mark === 'X' || mark === 'O')) {
                // 重新觸發進場動畫
                void cell.offsetWidth;
                cell.classList.add('just-placed');
            }
            cell.setAttribute('aria-label', `第 ${index + 1} 格${mark === 'X' ? '，你' : mark === 'O' ? '，7-ELEVEN' : '，空白'}`);
        });

        state.winningLine.forEach((i) => cells[i]?.classList.add('winning'));
    }

    function renderStatus(message, winner) {
        statusText.textContent = message;
        statusBar.classList.remove('thinking', 'win', 'lose', 'draw');
        if (winner === 'player') statusBar.classList.add('win');
        else if (winner === 'computer') statusBar.classList.add('lose');
        else if (winner === 'draw') statusBar.classList.add('draw');
    }

    function renderScores(animate) {
        const values = {
            player: state.playerWins,
            computer: state.computerWins,
            draw: state.draws
        };
        Object.entries(scoreEls).forEach(([key, el]) => {
            if (!el) return;
            el.textContent = values[key];
            if (animate) {
                el.classList.remove('bump');
                void el.offsetWidth;
                el.classList.add('bump');
            }
        });
    }

    function clearWinLine() {
        winLine.style.opacity = '0';
        winLine.style.transform = 'rotate(0deg) scaleX(0)';
        winLine.style.width = '0px';
    }

    function drawWinLine(line) {
        if (!line || line.length !== 3) return;

        const boardRect = boardEl.getBoundingClientRect();
        const from = cells[line[0]].getBoundingClientRect();
        const to = cells[line[2]].getBoundingClientRect();
        const startX = from.left + from.width / 2 - boardRect.left;
        const startY = from.top + from.height / 2 - boardRect.top;
        const endX = to.left + to.width / 2 - boardRect.left;
        const endY = to.top + to.height / 2 - boardRect.top;
        const length = Math.hypot(endX - startX, endY - startY);
        const angle = Math.atan2(endY - startY, endX - startX) * 180 / Math.PI;

        winLine.style.width = `${length}px`;
        winLine.style.left = `${startX}px`;
        winLine.style.top = `${startY}px`;
        winLine.style.transform = `rotate(${angle}deg) scaleX(0)`;
        winLine.style.opacity = '1';

        // 等瀏覽器套用起始狀態後再展開，產生「畫線」動畫
        const expand = () => {
            winLine.style.transform = `rotate(${angle}deg) scaleX(1)`;
        };
        requestAnimationFrame(() => requestAnimationFrame(expand));
        setTimeout(expand, 60); // 背景分頁不觸發 rAF 時的備援
    }

    function applyData(data) {
        state.board = data.board;
        state.status = data.status;
        state.gameOver = data.gameOver;
        state.winningLine = data.winningLine || [];
        state.playerWins = data.playerWins;
        state.computerWins = data.computerWins;
        state.draws = data.draws;
    }

    function celebrate() {
        const colors = ['#e4002b', '#f58220', '#00843d', '#ffd100', '#ffffff'];
        for (let i = 0; i < 44; i++) {
            const piece = document.createElement('span');
            piece.className = 'confetti-piece';
            piece.style.left = `${Math.random() * 100}vw`;
            piece.style.background = colors[i % colors.length];
            piece.style.animationDelay = `${Math.random() * 0.45}s`;
            piece.style.animationDuration = `${1.2 + Math.random() * 0.8}s`;
            document.body.appendChild(piece);
            setTimeout(() => piece.remove(), 2400);
        }
    }

    async function post(handler, body) {
        const headers = {};
        if (tokenInput) headers['RequestVerificationToken'] = tokenInput.value;
        if (body !== undefined) headers['Content-Type'] = 'application/json';

        const response = await fetch(`?handler=${handler}`, {
            method: 'POST',
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
    }

    async function commit(data) {
        const previousBoard = state.board;
        applyData(data);
        renderBoard(previousBoard);
        renderStatus(state.status, data.winner);
        renderScores(true);

        clearWinLine();
        if (state.winningLine.length === 3) {
            setTimeout(() => drawWinLine(state.winningLine), 140);
        }
        if (data.winner === 'player' || data.winner === 'draw') celebrate();
    }

    async function makeMove(index) {
        if (busy || state.gameOver || state.board[index] !== ' ') return;

        busy = true;
        boardEl.classList.add('thinking');
        statusBar.classList.add('thinking');
        statusText.textContent = '7-ELEVEN 店員正在思考中…';

        try {
            await delay(320); // 動態效果：短暫的思考時間
            const data = await post('Move', { cell: index });
            await commit(data);
        } catch (error) {
            statusBar.classList.remove('thinking');
            statusText.textContent = '連線失敗，請重新整理頁面後再試。';
            console.error(error);
        } finally {
            busy = false;
            boardEl.classList.remove('thinking');
            statusBar.classList.remove('thinking');
        }
    }

    async function newGame() {
        if (busy) return;
        busy = true;
        try {
            const data = await post('NewGame');
            await commit(data);
        } catch (error) {
            statusText.textContent = '連線失敗，請重新整理頁面後再試。';
            console.error(error);
        } finally {
            busy = false;
        }
    }

    async function resetScore() {
        if (busy) return;
        busy = true;
        try {
            const data = await post('ResetScore');
            await commit(data);
        } catch (error) {
            statusText.textContent = '連線失敗，請重新整理頁面後再試。';
            console.error(error);
        } finally {
            busy = false;
        }
    }

    cells.forEach((cell) => {
        cell.addEventListener('click', () => makeMove(Number(cell.dataset.cell)));
    });
    document.getElementById('newGameBtn')?.addEventListener('click', newGame);
    document.getElementById('resetScoreBtn')?.addEventListener('click', resetScore);

    window.addEventListener('resize', () => {
        if (state.winningLine.length === 3) drawWinLine(state.winningLine);
    });

    // 初始畫面
    renderBoard(null);
    renderStatus(state.status, '');
    renderScores(false);
    if (state.winningLine.length === 3) setTimeout(() => drawWinLine(state.winningLine), 120);
})();
