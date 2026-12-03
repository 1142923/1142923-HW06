(function () {
    'use strict';

    /* ---------------- 音效 + 復古街機背景音樂（Web Audio） ---------------- */
    const Sound = (() => {
        let ctx = null;
        let sfxGain = null;
        let musicGain = null;
        let musicTimer = null;
        let nextNoteTime = 0;
        let stepIndex = 0;

        const readPref = (key) => {
            try {
                const value = localStorage.getItem(key);
                if (value !== null) return value !== 'off';
                const old = localStorage.getItem('ttt-sound');
                return old === null ? true : old !== 'off';
            } catch { return true; }
        };
        const writePref = (key, on) => {
            try { localStorage.setItem(key, on ? 'on' : 'off'); } catch { /* 忽略 */ }
        };

        let sfxOn = readPref('ttt-sfx');
        let musicOn = readPref('ttt-music');

        function ensure() {
            if (!ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                ctx = new AC();
                const master = ctx.createGain();
                master.gain.value = 0.9;
                master.connect(ctx.destination);

                sfxGain = ctx.createGain();
                sfxGain.gain.value = 0.85;
                sfxGain.connect(master);

                musicGain = ctx.createGain();
                musicGain.gain.value = 0.18;
                musicGain.connect(master);
            }
            if (ctx.state === 'suspended') ctx.resume();
            return ctx;
        }

        function tone(freq, duration, type, volume, delay, destination) {
            if (!sfxOn && destination !== musicGain) return;
            const c = ensure();
            if (!c) return;
            const when = c.currentTime + (delay || 0);
            const osc = c.createOscillator();
            const gain = c.createGain();
            osc.type = type || 'square';
            osc.frequency.setValueAtTime(freq, when);
            gain.gain.setValueAtTime(0.0001, when);
            gain.gain.exponentialRampToValueAtTime(volume || 0.05, when + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
            osc.connect(gain);
            gain.connect(destination || sfxGain);
            osc.start(when);
            osc.stop(when + duration + 0.02);
        }

        function noise(duration, volume, delay, destination) {
            if (!sfxOn && destination !== musicGain) return;
            const c = ensure();
            if (!c) return;
            const length = Math.max(1, Math.floor(c.sampleRate * (duration || 0.05)));
            const buffer = c.createBuffer(1, length, c.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < length; i++) {
                data[i] = (Math.random() * 2 - 1) * (1 - i / length);
            }
            const src = c.createBufferSource();
            src.buffer = buffer;
            const filter = c.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 1800;
            const gain = c.createGain();
            gain.gain.value = volume || 0.04;
            src.connect(filter);
            filter.connect(gain);
            gain.connect(destination || sfxGain);
            src.start(c.currentTime + (delay || 0));
        }

        const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

        const melody = [
            76, 0, 83, 0, 79, 0, 83, 0,
            76, 0, 81, 0, 83, 0, 81, 0,
            74, 0, 81, 0, 78, 0, 81, 0,
            74, 0, 79, 0, 76, 0, 71, 0
        ];
        const bass = [
            48, 0, 0, 0, 48, 0, 0, 0,
            45, 0, 0, 0, 45, 0, 0, 0,
            46, 0, 0, 0, 46, 0, 0, 0,
            43, 0, 0, 0, 43, 0, 0, 0
        ];
        const stepDuration = 60 / 138 / 4;

        function playStep(step, when) {
            const m = melody[step];
            const b = bass[step];
            if (m) tone(midi(m), stepDuration * 0.9, 'square', 0.14, when - ctx.currentTime, musicGain);
            if (b) tone(midi(b), stepDuration * 1.7, 'triangle', 0.2, when - ctx.currentTime, musicGain);
            if (step % 8 === 0) noise(0.035, 0.05, when - ctx.currentTime, musicGain);
            if (step % 8 === 4) noise(0.05, 0.032, when - ctx.currentTime, musicGain);
        }

        function schedule() {
            if (!ctx) return;
            while (nextNoteTime < ctx.currentTime + 0.14) {
                playStep(stepIndex, nextNoteTime);
                nextNoteTime += stepDuration;
                stepIndex = (stepIndex + 1) % melody.length;
            }
        }

        function startMusic() {
            if (!musicOn) return;
            const c = ensure();
            if (!c || musicTimer) return;
            nextNoteTime = c.currentTime + 0.06;
            stepIndex = 0;
            musicTimer = setInterval(schedule, 25);
            schedule();
        }

        function stopMusic() {
            if (musicTimer) clearInterval(musicTimer);
            musicTimer = null;
        }

        function refreshButtons() {
            document.querySelectorAll('#soundToggle').forEach((btn) => {
                btn.textContent = sfxOn ? '🔊 音效：開' : '🔇 音效：關';
            });
            document.querySelectorAll('#musicToggle').forEach((btn) => {
                btn.textContent = musicOn ? '♫ 背景音樂：開' : '♪ 背景音樂：關';
            });
        }

        function toggleSfx() {
            sfxOn = !sfxOn;
            writePref('ttt-sfx', sfxOn);
            if (sfxOn) click();
            refreshButtons();
        }

        function toggleMusic() {
            musicOn = !musicOn;
            writePref('ttt-music', musicOn);
            if (musicOn) startMusic(); else stopMusic();
            refreshButtons();
        }

        function click() { tone(210, 0.035, 'square', 0.05); noise(0.045, 0.045); }
        function beep() { tone(880, 0.055, 'square', 0.055); }
        function opponent() { tone(330, 0.05, 'sawtooth', 0.04); noise(0.09, 0.025, 0.01); }
        function win() { [72, 76, 79, 84].forEach((n, i) => tone(midi(n), 0.16, 'square', 0.06, i * 0.09)); }
        function lose() { [67, 64, 60, 55].forEach((n, i) => tone(midi(n), 0.18, 'sawtooth', 0.05, i * 0.1)); }
        function draw() { tone(392, 0.14, 'square', 0.05); tone(392, 0.14, 'square', 0.05, 0.22); }
        function boot() { [60, 64, 67, 72].forEach((n, i) => tone(midi(n), 0.09, 'square', 0.05, i * 0.06)); }

        function whoosh() {
            if (!sfxOn) return;
            const c = ensure();
            if (!c) return;
            const now = c.currentTime;
            const osc = c.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(180, now);
            osc.frequency.exponentialRampToValueAtTime(1500, now + 0.18);
            osc.frequency.exponentialRampToValueAtTime(320, now + 0.44);

            const filter = c.createBiquadFilter();
            filter.type = 'bandpass';
            filter.Q.value = 1.4;
            filter.frequency.setValueAtTime(420, now);
            filter.frequency.exponentialRampToValueAtTime(2600, now + 0.2);
            filter.frequency.exponentialRampToValueAtTime(700, now + 0.44);

            const gain = c.createGain();
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(0.32, now + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(sfxGain);
            osc.start(now);
            osc.stop(now + 0.48);

            noise(0.34, 0.26);
            tone(1180, 0.28, 'sawtooth', 0.14, 0.04);
        }

        function begin() {
            ensure();
            if (musicOn) startMusic();
            boot();
        }

        refreshButtons();
        return { begin, toggleSfx, toggleMusic, click, beep, opponent, win, lose, draw, whoosh };
    })();

    document.querySelectorAll('#soundToggle').forEach((btn) => btn.addEventListener('click', () => Sound.toggleSfx()));
    document.querySelectorAll('#musicToggle').forEach((btn) => btn.addEventListener('click', () => Sound.toggleMusic()));

    /* ---------------- 病例計時 ---------------- */
    const clock = document.getElementById('caseClock');
    if (clock) {
        let seconds = 0;
        setInterval(() => {
            seconds++;
            const hh = String(Math.floor(seconds / 3600)).padStart(2, '0');
            const mm = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
            const ss = String(seconds % 60).padStart(2, '0');
            clock.textContent = `${hh}:${mm}:${ss}`;
        }, 1000);
    }

    /* ---------------- 即時心電圖 ---------------- */
    const Ecg = (() => {
        const canvas = document.getElementById('ecgCanvas');
        const noop = { pulse() {}, setSustain() {}, lightning() {} };
        if (!canvas || !canvas.getContext) return noop;

        const ctx = canvas.getContext('2d');
        let w = 0, h = 0, dpr = 1;
        let samples = [];
        let phase = 0, spike = 0, sustained = false;
        let lightningStart = 0, lightningActive = false;

        function resize() {
            const rect = canvas.getBoundingClientRect();
            w = Math.max(1, Math.round(rect.width));
            h = Math.max(1, Math.round(rect.height));
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            samples = new Array(w).fill(h * 0.64);
        }

        const gaussian = (x, mu, sigma) => {
            const d = x - mu;
            return Math.exp(-(d * d) / (2 * sigma * sigma));
        };
        const baseWave = (p) =>
            0.10 * gaussian(p, 0.16, 0.05) -
            0.09 * gaussian(p, 0.27, 0.018) +
            1.00 * gaussian(p, 0.31, 0.012) -
            0.24 * gaussian(p, 0.35, 0.020) +
            0.22 * gaussian(p, 0.57, 0.070);

        function draw() {
            ctx.fillStyle = '#041016';
            ctx.fillRect(0, 0, w, h);

            ctx.strokeStyle = 'rgba(34,197,94,.12)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let x = 0; x < w; x += 24) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, h); }
            for (let y = 0; y < h; y += 20) { ctx.moveTo(0, y + .5); ctx.lineTo(w, y + .5); }
            ctx.stroke();

            ctx.strokeStyle = '#22c55e';
            ctx.lineWidth = lightningActive ? 4 : 2;
            ctx.shadowBlur = lightningActive ? 14 : 8;
            ctx.shadowColor = '#22c55e';
            ctx.beginPath();
            samples.forEach((value, index) => {
                if (index === 0) ctx.moveTo(index, value);
                else ctx.lineTo(index, value);
            });
            ctx.stroke();
            ctx.shadowBlur = 0;

            if (lightningActive) {
                const progress = Math.min(1, (performance.now() - lightningStart) / 560);
                const boltW = w * 0.95;
                const offset = -boltW + progress * (w + boltW);
                const alpha = progress > 0.7 ? Math.max(0, (1 - progress) / 0.3) : 1;
                const points = [
                    [0, .52], [.10, .18], [.20, .72], [.30, .28],
                    [.42, .80], [.52, .22], [.64, .70], [.74, .30],
                    [.86, .66], [1, .50]
                ];
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.translate(offset, 0);
                ctx.beginPath();
                points.forEach(([px, py], i) => {
                    const x = px * boltW;
                    const y = py * h;
                    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                });
                ctx.strokeStyle = '#ff8ab0';
                ctx.lineWidth = 12;
                ctx.lineJoin = 'round';
                ctx.lineCap = 'round';
                ctx.shadowBlur = 24;
                ctx.shadowColor = '#ff6f9c';
                ctx.stroke();
                ctx.shadowBlur = 0;
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 4;
                ctx.stroke();
                ctx.restore();
            }

            const last = samples[samples.length - 1];
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(w - 1, last, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        function frame() {
            phase = (phase + 0.012) % 1;
            spike *= 0.9;
            if (lightningActive && performance.now() - lightningStart > 560) lightningActive = false;
            const extra = sustained ? 0.26 + 0.12 * Math.sin(performance.now() / 70) : 0;
            let y = h * 0.64 - (baseWave(phase) + spike + extra) * h * 0.34;
            y = Math.max(3, Math.min(h - 3, y));
            samples.push(y);
            if (samples.length > w) samples.shift();
            draw();
            requestAnimationFrame(frame);
        }

        resize();
        requestAnimationFrame(frame);
        window.addEventListener('resize', resize);

        return {
            pulse(value) { spike = Math.max(spike, value || 1); },
            setSustain(value) { sustained = !!value; },
            lightning() { lightningStart = performance.now(); lightningActive = true; }
        };
    })();

    /* ---------------- 開場手術 ---------------- */
    const startButton = document.getElementById('startOpBtn');
    startButton?.addEventListener('click', () => {
        Sound.begin();
        const overlay = document.getElementById('bootOverlay');
        if (!overlay) return;
        const story = overlay.querySelector('.boot-story');
        if (story && !story.classList.contains('show')) {
            story.classList.add('show');
            startButton.textContent = '▶ 進入手術室';
            return;
        }
        overlay.classList.add('dismiss');
        setTimeout(() => overlay.remove(), 400);
    });

    /* ---------------- 首頁戰績 ---------------- */
    const STATS_KEY = 'ttt_stats_v2';
    const STATE_KEY = 'ttt_state_v2';

    function loadStats() {
        try {
            const raw = localStorage.getItem(STATS_KEY);
            if (!raw) return { singlePlayerWins: 0, singleComputerWins: 0, singleDraws: 0, twoPlayer1Wins: 0, twoPlayer2Wins: 0, twoDraws: 0 };
            return JSON.parse(raw);
        } catch { return { singlePlayerWins: 0, singleComputerWins: 0, singleDraws: 0, twoPlayer1Wins: 0, twoPlayer2Wins: 0, twoDraws: 0 }; }
    }
    function saveStats(stats) {
        try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch { /* 忽略 */ }
    }
    function loadState() {
        try {
            const raw = localStorage.getItem(STATE_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch { return null; }
    }
    function saveState(state) {
        try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch { /* 忽略 */ }
    }

    function renderHomeStats() {
        const s = loadStats();
        const map = {
            statSinglePlayer: s.singlePlayerWins,
            statSingleComp: s.singleComputerWins,
            statSingleDraw: s.singleDraws,
            statTwoP1: s.twoPlayer1Wins,
            statTwoP2: s.twoPlayer2Wins,
            statTwoDraw: s.twoDraws
        };
        Object.entries(map).forEach(([id, value]) => {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        });
    }
    renderHomeStats();

    /* ---------------- 遊戲規則（原 GameService.cs） ---------------- */
    const boardEl = document.getElementById('board');
    if (!boardEl) return;

    const Empty = ' ', Cross = 'X', Circle = 'O';
    const Single = 'single', Two = 'two';
    const WinLines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];

    function getWinner(board) {
        for (const line of WinLines) {
            const a = board[line[0]];
            if (a !== Empty && a === board[line[1]] && a === board[line[2]]) return a;
        }
        return Empty;
    }
    function findWinningLine(board) {
        for (const line of WinLines) {
            const a = board[line[0]];
            if (a !== Empty && a === board[line[1]] && a === board[line[2]]) return [...line];
        }
        return [];
    }
    function isFull(board) { return board.every(c => c !== Empty); }
    function evaluate(board) {
        const winner = getWinner(board);
        if (winner !== Empty) return { winner, line: findWinningLine(board) };
        if (isFull(board)) return { winner: 'draw', line: [] };
        return { winner: '', line: [] };
    }
    function bestMove(board) {
        let bestScore = -Infinity, bestIdx = -1;
        for (let i = 0; i < 9; i++) {
            if (board[i] !== Empty) continue;
            board[i] = Circle;
            const score = minimax(board, 0, false);
            board[i] = Empty;
            if (score > bestScore) { bestScore = score; bestIdx = i; }
        }
        return bestIdx;
    }
    function minimax(board, depth, maximizing) {
        const winner = getWinner(board);
        if (winner === Circle) return 10 - depth;
        if (winner === Cross) return depth - 10;
        if (isFull(board)) return 0;
        if (maximizing) {
            let best = -Infinity;
            for (let i = 0; i < 9; i++) {
                if (board[i] !== Empty) continue;
                board[i] = Circle;
                best = Math.max(best, minimax(board, depth + 1, false));
                board[i] = Empty;
            }
            return best;
        }
        let best = Infinity;
        for (let i = 0; i < 9; i++) {
            if (board[i] !== Empty) continue;
            board[i] = Cross;
            best = Math.min(best, minimax(board, depth + 1, true));
            board[i] = Empty;
        }
        return best;
    }

    /* ---------------- 結果與結尾文字（原 Game.cshtml.cs） ---------------- */
    function resultLabel(state) {
        if (!state.gameOver) return '';
        if (state.winner === 'draw') return 'STABLE CONDITION';
        if (state.mode === Two) return 'OPERATION SUCCESSFUL';
        return state.winner === Cross ? 'OPERATION SUCCESSFUL' : 'OPERATION FAILED';
    }
    function endingLabel(state) {
        if (!state.gameOver) return '';
        if (state.winner === 'draw') return '蘇阿琳 · 術後小結：穩定觀察';
        if (state.mode === Two) return '蘇阿琳 · 會診小結：手術成功';
        return state.winner === Cross ? '蘇阿琳 · 術後小結：手術成功' : '蘇阿琳 · 術後小結：病情變化';
    }
    function endingStoryText(state) {
        if (!state.gameOver) return '';
        if (state.winner === 'draw') {
            return '九格全部標記，刀口與病毒僵持到最後。蘇阿琳的體溫維持在 37.5 度，心電圖穩定地跑著。主治醫師在病歷角落圈起一行字：「觀察中，暫不追加處置。」因為病情穩定，她忘記下禮拜出院隔天要考小考。明天再量一次體溫，若病毒沒有反撲，就能轉為普通病房追蹤。';
        }
        if (state.mode === Two) {
            const w = state.winner === Cross ? '玩家 1' : '玩家 2';
            return w + '的標記連成三格，會診順利收尾。兩位醫師互相點頭，蘇阿琳的病毒快篩轉為陰性。她不只繼續住院，還得在病床上讀資料結構跟計算機網路。點滴還沒拔，她已先把課本翻到樹狀結構那一章。';
        }
        if (state.winner === Cross) {
            return '刀口精準連線，病毒完全切除。蘇阿琳的體溫在傍晚降回 36.8 度，喉嚨也不痛了，病毒終於被壓住。主治醫師在病歷簽名：「病毒已清除，但仍要留院觀察。」她不只繼續住院，還得讀資料結構跟計算機網路，替下學期做準備。病歷上蓋下紅章，手術圓滿結束。';
        }
        return '病毒擴散速度超出預期，搶先佔滿棋盤。主治醫師接過器械完成縫合，蘇阿琳仍在發燒，心電圖的嗶聲急了起來。病歷上寫下「修訂醫囑」與「隔離觀察」，明早再開一次會診。她不只繼續住院，還得在隔離病房裡讀資料結構跟計算機網路。';
    }
    function endGame(state, winner, line, stats) {
        state.gameOver = true;
        state.winner = winner;
        state.winningLine = line;
        state.turn = ' ';
        if (state.mode === Single) {
            if (winner === Cross) { state.status = 'OPERATION SUCCESSFUL — 主治醫師完成手術。'; stats.singlePlayerWins++; }
            else if (winner === Circle) { state.status = 'OPERATION FAILED — 病毒擴散。'; stats.singleComputerWins++; }
            else { state.status = 'STABLE CONDITION — 平手，病況穩定。'; stats.singleDraws++; }
        } else {
            if (winner === Cross) { state.status = 'OPERATION SUCCESSFUL — 玩家 1 獲勝。'; stats.twoPlayer1Wins++; }
            else if (winner === Circle) { state.status = 'OPERATION SUCCESSFUL — 玩家 2 獲勝。'; stats.twoPlayer2Wins++; }
            else { state.status = 'STABLE CONDITION — 平手。'; stats.twoDraws++; }
        }
    }

    /* ---------------- 初始化狀態 ---------------- */
    function newState(mode) {
        return {
            board: '         ',
            mode: mode === Two ? Two : Single,
            turn: Cross,
            gameOver: false,
            winner: '',
            winningLine: [],
            lastMove: -1,
            lastOpponentMove: -1,
            status: mode === Two
                ? '玩家 1（✕）先手，請選擇一格。'
                : '主治醫師先手（✕）。病毒（○）待命。'
        };
    }

    const urlParams = new URLSearchParams(window.location.search);
    const modeParam = urlParams.get('mode');
    const initialMode = modeParam === Two ? Two : Single;
    let state = loadState();
    // 從首頁帶 mode 參數進來，或舊資料損毀時，一律開新局
    if (modeParam || !state || !Array.isArray(state.winningLine) || typeof state.board !== 'string' || state.board.length !== 9) {
        state = newState(initialMode);
        saveState(state);
    }
    let stats = loadStats();
    let busy = false;

    /* ---------------- DOM ---------------- */
    const cells = Array.from(document.querySelectorAll('.cell'));
    const statusBar = document.getElementById('statusBar');
    const statusText = document.getElementById('statusText');
    const resultBadge = document.getElementById('resultBadge');
    const winWave = document.getElementById('winWave');
    const winPolyline = document.getElementById('winPolyline');
    const modeLabel = document.getElementById('modeLabel');
    const statEls = {
        a: document.getElementById('statA'),
        b: document.getElementById('statB'),
        d: document.getElementById('statD'),
        aLabel: document.getElementById('statALabel'),
        bLabel: document.getElementById('statBLabel')
    };

    const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    const isTwo = () => state.mode === Two;
    const nameOf = (mark) => mark === Cross
        ? (isTwo() ? '玩家 1（✕）' : '主治醫師（✕）')
        : (isTwo() ? '玩家 2（○）' : '病毒（○）');

    /* ---------------- 繪製 ---------------- */
    function renderBoard(previousBoard) {
        cells.forEach((cell, index) => {
            const mark = state.board[index];
            const changed = previousBoard && previousBoard[index] !== mark;
            const coord = cell.querySelector('.coord')?.textContent || String(index + 1);
            cell.classList.remove('x', 'o', 'placed', 'winning');
            if (mark === Cross) cell.classList.add('x');
            if (mark === Circle) cell.classList.add('o');
            if (changed && mark !== ' ') {
                void cell.offsetWidth;
                cell.classList.add('placed');
                setTimeout(() => cell.classList.remove('placed'), 420);
            }
            cell.setAttribute('aria-label', `第 ${coord} 格，${mark === ' ' ? '空白' : nameOf(mark)}`);
        });
        state.winningLine.forEach(i => cells[i]?.classList.add('winning'));
    }

    function renderStatus(message, result) {
        statusText.textContent = message;
        statusBar.classList.remove('success', 'failed', 'stable');
        if (result === 'OPERATION SUCCESSFUL') statusBar.classList.add('success');
        else if (result === 'OPERATION FAILED') statusBar.classList.add('failed');
        else if (result === 'STABLE CONDITION') statusBar.classList.add('stable');
        resultBadge.textContent = result || '';
    }

    function renderStats(animate) {
        const values = isTwo()
            ? { a: stats.twoPlayer1Wins, b: stats.twoPlayer2Wins, d: stats.twoDraws }
            : { a: stats.singlePlayerWins, b: stats.singleComputerWins, d: stats.singleDraws };
        statEls.aLabel.textContent = isTwo() ? '玩家 1' : '主治醫師';
        statEls.bLabel.textContent = isTwo() ? '玩家 2' : '病毒';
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

    function buildWavePoints() {
        const points = [];
        for (let x = 0; x <= 100; x += 2) {
            let y = 15;
            const m = x % 20;
            if (m === 8) y = 10;
            else if (m === 10) y = 2;
            else if (m === 12) y = 28;
            else if (m === 14) y = 11;
            points.push(`${x},${y}`);
        }
        return points.join(' ');
    }

    function clearWinLine() {
        winWave.classList.remove('show');
        Ecg.setSustain(false);
    }

    function drawWinLine(line) {
        clearWinLine();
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
        winPolyline.setAttribute('points', buildWavePoints());
        const waveLength = Math.max(winPolyline.getTotalLength(), Math.ceil(length * 4));
        winPolyline.style.setProperty('--wave-length', `${waveLength}`);
        winPolyline.style.strokeDasharray = `${waveLength}`;
        winPolyline.style.strokeDashoffset = `${waveLength}`;
        winWave.style.left = `${startX}px`;
        winWave.style.top = `${startY - 15}px`;
        winWave.style.width = `${length}px`;
        winWave.style.height = '30px';
        winWave.style.transform = `rotate(${angle}deg)`;
        void winWave.getBoundingClientRect();
        winWave.classList.add('show');
        Ecg.setSustain(false);
    }

    function playOutcome(winner) {
        if (!winner) return;
        if (winner === 'draw') Sound.draw();
        else if (isTwo() || winner === Cross) Sound.win();
        else Sound.lose();
    }

    function renderEnding() {
        const panel = document.getElementById('endingCard');
        if (!panel) return;
        panel.classList.remove('show', 'failed', 'stable');
        const title = state.winner === 'draw'
            ? '蘇阿琳 · 術後小結：穩定觀察'
            : (isTwo()
                ? '蘇阿琳 · 會診小結：手術成功'
                : (state.winner === Cross
                    ? '蘇阿琳 · 術後小結：手術成功'
                    : '蘇阿琳 · 術後小結：病情變化'));
        const story = endingStoryText(state);
        if (!state.gameOver || !title || !story) {
            panel.hidden = true;
            return;
        }
        document.getElementById('endingTitle').textContent = title;
        document.getElementById('endingText').textContent = story;
        if (state.winner === 'draw') panel.classList.add('stable');
        else if (state.winner === Circle && !isTwo()) panel.classList.add('failed');
        panel.hidden = false;
        void panel.offsetWidth;
        panel.classList.add('show');
    }

    function commit(newState, newStats) {
        const previousBoard = state.board;
        state = { ...state, ...newState };
        stats = { ...stats, ...newStats };
        saveState(state);
        saveStats(stats);
        statusBar.classList.remove('thinking');
        renderBoard(previousBoard);
        renderStatus(state.status, resultLabel(state));
        renderStats(true);
        if (state.gameOver) setTimeout(renderEnding, 450);
        else renderEnding();
        if (modeLabel) modeLabel.textContent = isTwo() ? '2P CONSULT' : '1P SURGERY';

        clearWinLine();
        if (state.winningLine.length === 3) {
            setTimeout(() => {
                drawWinLine(state.winningLine);
                Sound.whoosh();
                Ecg.lightning();
            }, 130);
        }
        if (state.lastOpponentMove >= 0) {
            Sound.opponent();
            Ecg.pulse(0.7);
            setTimeout(() => playOutcome(state.winner), 260);
        } else {
            playOutcome(state.winner);
            Ecg.pulse(state.winner ? 1.5 : 0.4);
        }
    }

    async function makeMove(index) {
        if (busy || state.gameOver || state.board[index] !== ' ') return;
        busy = true;
        boardEl.classList.add('thinking');
        statusBar.classList.add('thinking');
        statusText.textContent = isTwo() ? '切換醫師中，請稍候…' : '病毒思考中…';
        Sound.click();
        Ecg.pulse(0.85);

        try {
            await delay(260);
            const board = state.board.split('');
            const mark = state.turn;
            board[index] = mark;
            const { winner, line } = evaluate(board);

            const newState = {
                mode: state.mode,
                board: board.join(''),
                lastMove: index,
                lastOpponentMove: -1,
                winningLine: line,
                gameOver: winner !== '',
                winner: winner || '',
                turn: mark
            };
            const newStats = { ...stats };

            if (winner !== '') {
                endGame(newState, winner, line, newStats);
            } else if (state.mode === Single) {
                const oppIdx = bestMove(board);
                board[oppIdx] = Circle;
                newState.board = board.join('');
                newState.lastOpponentMove = oppIdx;
                const r2 = evaluate(board);
                newState.winningLine = r2.line;
                newState.gameOver = r2.winner !== '';
                newState.winner = r2.winner || '';
                if (r2.winner !== '') {
                    endGame(newState, r2.winner, r2.line, newStats);
                } else {
                    newState.turn = Cross;
                    newState.status = '輪到主治醫師（✕），請選擇下一格。';
                }
            } else {
                newState.turn = mark === Cross ? Circle : Cross;
                newState.status = newState.turn === Cross ? '輪到玩家 1（✕）。' : '輪到玩家 2（○）。';
            }

            commit(newState, newStats);
        } catch (error) {
            statusBar.classList.remove('thinking');
            statusText.textContent = '錯誤，請重新整理頁面。';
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
        Ecg.pulse(0.4);
        try {
            commit(newState(state.mode), { ...stats });
        } catch (error) {
            statusText.textContent = '錯誤，請重新整理頁面。';
            console.error(error);
        } finally { busy = false; }
    }

    async function resetStats() {
        if (busy) return;
        busy = true;
        Sound.click();
        try {
            const st = { singlePlayerWins: 0, singleComputerWins: 0, singleDraws: 0, twoPlayer1Wins: 0, twoPlayer2Wins: 0, twoDraws: 0 };
            commit(state, st);
        } catch (error) {
            statusText.textContent = '錯誤，請重新整理頁面。';
            console.error(error);
        } finally { busy = false; }
    }

    /* ---------------- 事件綁定 ---------------- */
    cells.forEach(cell => cell.addEventListener('click', () => makeMove(Number(cell.dataset.cell))));
    document.getElementById('newGameBtn')?.addEventListener('click', newGame);
    document.getElementById('resetStatsBtn')?.addEventListener('click', resetStats);
    window.addEventListener('resize', () => {
        if (state.winningLine.length === 3) drawWinLine(state.winningLine);
    });

    renderBoard(null);
    renderStatus(state.status, resultLabel(state));
    renderStats(false);
    renderEnding();
    if (state.winningLine.length === 3) setTimeout(() => drawWinLine(state.winningLine), 120);
})();