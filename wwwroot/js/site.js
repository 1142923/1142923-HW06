(function () {
    'use strict';

    /* ---------------- VHS 音效（Web Audio，無外部檔） ---------------- */
    const Sound = (() => {
        let ctx = null;
        let enabled = readPref() !== 'off';

        function readPref() {
            try { return localStorage.getItem('ttt-sound') || 'on'; } catch { return 'on'; }
        }
        function writePref(value) {
            try { localStorage.setItem('ttt-sound', value); } catch { /* 忽略 */ }
        }
        function ensure() {
            if (!ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                ctx = new AC();
            }
            if (ctx.state === 'suspended') ctx.resume();
            return ctx;
        }
        function tone(freq, duration, type, volume, delay) {
            if (!enabled) return;
            const c = ensure();
            if (!c) return;
            const t = c.currentTime + (delay || 0);
            const osc = c.createOscillator();
            const gain = c.createGain();
            osc.type = type || 'square';
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.exponentialRampToValueAtTime(volume || 0.05, t + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
            osc.connect(gain);
            gain.connect(c.destination);
            osc.start(t);
            osc.stop(t + duration + 0.03);
        }
        function noise(duration, volume, delay) {
            if (!enabled) return;
            const c = ensure();
            if (!c) return;
            const length = Math.floor(c.sampleRate * (duration || 0.12));
            const buffer = c.createBuffer(1, length, c.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < length; i++) {
                data[i] = (Math.random() * 2 - 1) * (1 - i / length);
            }
            const src = c.createBufferSource();
            src.buffer = buffer;
            const filter = c.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 1400;
            const gain = c.createGain();
            gain.gain.value = volume || 0.03;
            src.connect(filter);
            filter.connect(gain);
            gain.connect(c.destination);
            src.start(c.currentTime + (delay || 0));
        }
        function click() { tone(880, .05, 'square', .05); tone(1320, .04, 'square', .03, .05); }
        function ai() { noise(.14, .035); tone(190, .14, 'sawtooth', .035, .02); }
        function win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .18, 'square', .055, i * .11)); }
        function lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, .2, 'sawtooth', .05, i * .12)); }
        function draw() { tone(440, .16, 'square', .05); tone(440, .16, 'square', .05, .22); }
        function refreshButtons() {
            document.querySelectorAll('#soundToggle').forEach((btn) => {
                btn.textContent = enabled ? '🔊 音效：開' : '🔇 音效：關';
            });
        }
        function toggle() {
            enabled = !enabled;
            writePref(enabled ? 'on' : 'off');
            if (enabled) click();
            refreshButtons();
        }
        refreshButtons();
        return { click, ai, win, lose, draw, toggle };
    })();

    document.querySelectorAll('#soundToggle').forEach((btn) => {
        btn.addEventListener('click', () => Sound.toggle());
    });

    /* ---------------- VHS 時間碼 ---------------- */
    const timecode = document.getElementById('timecode');
    if (timecode) {
        let seconds = 6;
        setInterval(() => {
            seconds++;
            const hh = String(Math.floor(seconds / 3600)).padStart(2, '0');
            const mm = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
            const ss = String(seconds % 60).padStart(2, '0');
            timecode.textContent = `${hh}:${mm}:${ss}`;
        }, 1000);
    }

    /* ---------------- 遊戲邏輯 ---------------- */
    const boardEl = document.getElementById('board');
    if (!boardEl) return;

    const init = window.TTT_INITIAL || {};
    const state = {
        board: String(init.board || '         ').padEnd(9, ' ').slice(0, 9),
        status: init.status || '',
        gameOver: !!init.gameOver,
        winner: init.winner || '',
        winningLine: init.winningLine || [],
        mode: init.mode || 'single',
        turn: init.turn || 'X',
        lastMove: init.lastMove ?? -1,
        lastAiMove: init.lastAiMove ?? -1,
        stats: {
            singlePlayerWins: init.singlePlayerWins || 0,
            singleComputerWins: init.singleComputerWins || 0,
            singleDraws: init.singleDraws || 0,
            twoPlayer1Wins: init.twoPlayer1Wins || 0,
            twoPlayer2Wins: init.twoPlayer2Wins || 0,
            twoDraws: init.twoDraws || 0
        }
    };

    let busy = false;

    const cells = Array.from(document.querySelectorAll('.cell'));
    const statusBar = document.getElementById('statusBar');
    const statusText = document.getElementById('statusText');
    const winLine = document.getElementById('winLine');
    const tokenInput = document.querySelector('input[name="__RequestVerificationToken"]');
    const modeLabel = document.getElementById('modeLabel');
    const statEls = {
        a: document.getElementById('statA'),
        b: document.getElementById('statB'),
        d: document.getElementById('statD'),
        aLabel: document.getElementById('statALabel'),
        bLabel: document.getElementById('statBLabel')
    };

    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const isTwo = () => state.mode === 'two';
    const nameOf = (mark) => {
        if (mark === 'X') return isTwo() ? '玩家 1' : '你';
        return isTwo() ? '玩家 2' : '控制中心';
    };

    function renderBoard(previousBoard) {
        cells.forEach((cell, index) => {
            const mark = state.board[index];
            const changed = previousBoard && previousBoard[index] !== mark;

            cell.classList.remove('x', 'o', 'placed', 'glitching', 'winning');
            if (mark === 'X') cell.classList.add('x');
            if (mark === 'O') cell.classList.add('o');
            if (changed && mark !== ' ') {
                void cell.offsetWidth;
                cell.classList.add('placed', 'glitching');
                setTimeout(() => cell.classList.remove('glitching'), 480);
            }
            cell.setAttribute('aria-label', `第 ${index + 1} 格${mark === ' ' ? '，空白' : `，${nameOf(mark)}`}`);
        });
        state.winningLine.forEach((i) => cells[i]?.classList.add('winning'));
    }

    function renderStatus(message, winner) {
        statusText.textContent = message;
        statusBar.classList.remove('thinking', 'win', 'lose', 'draw');
        if (winner === 'draw') statusBar.classList.add('draw');
        else if (winner === 'X' && !isTwo()) statusBar.classList.add('win');
        else if (winner === 'O' && !isTwo()) statusBar.classList.add('lose');
        else if (winner === 'X' || winner === 'O') statusBar.classList.add('win');
    }

    function renderStats(animate) {
        const s = state.stats;
        const values = isTwo()
            ? { a: s.twoPlayer1Wins, b: s.twoPlayer2Wins, d: s.twoDraws }
            : { a: s.singlePlayerWins, b: s.singleComputerWins, d: s.singleDraws };

        statEls.aLabel.textContent = isTwo() ? '玩家 1' : '你';
        statEls.bLabel.textContent = isTwo() ? '玩家 2' : '控制中心';
        [['a', values.a], ['b', values.b], ['d', values.d]].forEach(([key, value]) => {
            const el = statEls[key];
            if (!el) return;
            el.textContent = value;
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

        const expand = () => { winLine.style.transform = `rotate(${angle}deg) scaleX(1)`; };
        requestAnimationFrame(() => requestAnimationFrame(expand));
        setTimeout(expand, 60);
    }

    function applyData(data) {
        state.board = data.board;
        state.status = data.status;
        state.gameOver = data.gameOver;
        state.winner = data.winner || '';
        state.winningLine = data.winningLine || [];
        state.turn = data.turn || '';
        state.lastMove = data.lastMove;
        state.lastAiMove = data.lastAiMove;
        state.stats = {
            singlePlayerWins: data.singlePlayerWins,
            singleComputerWins: data.singleComputerWins,
            singleDraws: data.singleDraws,
            twoPlayer1Wins: data.twoPlayer1Wins,
            twoPlayer2Wins: data.twoPlayer2Wins,
            twoDraws: data.twoDraws
        };
    }

    function playOutcome(winner) {
        if (!winner) return;
        if (winner === 'draw') Sound.draw();
        else if (isTwo() || winner === 'X') Sound.win();
        else Sound.lose();
    }

    async function commit(data) {
        const previousBoard = state.board;
        applyData(data);
        renderBoard(previousBoard);
        renderStatus(state.status, state.winner);
        renderStats(true);
        if (modeLabel) modeLabel.textContent = isTwo() ? '2P MODE' : '1P MODE';

        clearWinLine();
        if (state.winningLine.length === 3) setTimeout(() => drawWinLine(state.winningLine), 140);

        if (data.lastAiMove >= 0) {
            Sound.ai();
            setTimeout(() => playOutcome(state.winner), 280);
        } else {
            playOutcome(state.winner);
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

    async function makeMove(index) {
        if (busy || state.gameOver || state.board[index] !== ' ') return;
        busy = true;
        boardEl.classList.add('thinking');
        statusBar.classList.add('thinking');
        statusText.textContent = isTwo()
            ? `切換玩家中，請稍候…`
            : '控制中心正在分析訊號…';
        Sound.click();

        try {
            await delay(280);
            const data = await post('Move', { cell: index });
            await commit(data);
        } catch (error) {
            statusBar.classList.remove('thinking');
            statusText.textContent = '訊號遺失，請重新整理頁面。';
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
        Sound.click();
        try {
            await commit(await post('NewGame'));
        } catch (error) {
            statusText.textContent = '訊號遺失，請重新整理頁面。';
            console.error(error);
        } finally {
            busy = false;
        }
    }

    async function resetStats() {
        if (busy) return;
        busy = true;
        Sound.click();
        try {
            await commit(await post('ResetStats'));
        } catch (error) {
            statusText.textContent = '訊號遺失，請重新整理頁面。';
            console.error(error);
        } finally {
            busy = false;
        }
    }

    cells.forEach((cell) => cell.addEventListener('click', () => makeMove(Number(cell.dataset.cell))));
    document.getElementById('newGameBtn')?.addEventListener('click', newGame);
    document.getElementById('resetStatsBtn')?.addEventListener('click', resetStats);

    window.addEventListener('resize', () => {
        if (state.winningLine.length === 3) drawWinLine(state.winningLine);
    });

    renderBoard(null);
    renderStatus(state.status, state.gameOver ? state.winner : '');
    renderStats(false);
    if (state.winningLine.length === 3) setTimeout(() => drawWinLine(state.winningLine), 120);
})();
