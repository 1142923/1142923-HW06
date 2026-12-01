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

        // 32 步復古街機旋律 + 低音 + 節奏，約 3.5 秒循環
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

        // 連線時的「咻」：頻率與濾鏡一起掃過去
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

            // 這一段嘶聲讓「咻」更明顯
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

    /* ---------------- 開場手術（像素動畫 + 啟動配樂） ---------------- */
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
        lastOpponentMove: init.lastOpponentMove ?? -1,
        result: init.result || '',
        endingTitle: init.endingTitle || '',
        endingStory: init.endingStory || '',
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
    const resultBadge = document.getElementById('resultBadge');
    const winWave = document.getElementById('winWave');
    const winPolyline = document.getElementById('winPolyline');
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
        if (mark === 'X') return isTwo() ? '玩家 1（✕）' : '主治醫師（✕）';
        return isTwo() ? '玩家 2（○）' : '病毒（○）';
    };

    function renderBoard(previousBoard) {
        cells.forEach((cell, index) => {
            const mark = state.board[index];
            const changed = previousBoard && previousBoard[index] !== mark;
            const coord = cell.querySelector('.coord')?.textContent || String(index + 1);

            cell.classList.remove('x', 'o', 'placed', 'winning');
            if (mark === 'X') cell.classList.add('x');
            if (mark === 'O') cell.classList.add('o');
            if (changed && mark !== ' ') {
                void cell.offsetWidth;
                cell.classList.add('placed');
                setTimeout(() => cell.classList.remove('placed'), 420);
            }
            cell.setAttribute('aria-label', `第 ${coord} 格，${mark === ' ' ? '空白' : nameOf(mark)}`);
        });
        state.winningLine.forEach((i) => cells[i]?.classList.add('winning'));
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
        const s = state.stats;
        const values = isTwo()
            ? { a: s.twoPlayer1Wins, b: s.twoPlayer2Wins, d: s.twoDraws }
            : { a: s.singlePlayerWins, b: s.singleComputerWins, d: s.singleDraws };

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
        // 波形以 non-scaling-stroke 在螢幕空間繪製，需留足 dash 長度才能從第一格畫到第三格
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

    function applyData(data) {
        state.board = data.board;
        state.status = data.status;
        state.gameOver = data.gameOver;
        state.winner = data.winner || '';
        state.winningLine = data.winningLine || [];
        state.turn = data.turn || '';
        state.lastMove = data.lastMove;
        state.lastOpponentMove = data.lastOpponentMove;
        state.result = data.result || '';
        state.endingTitle = data.endingTitle || '';
        state.endingStory = data.endingStory || '';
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

    function renderEnding() {
        const panel = document.getElementById('endingCard');
        if (!panel) return;
        panel.classList.remove('show', 'failed', 'stable');
        if (!state.gameOver || !state.endingTitle || !state.endingStory) {
            panel.hidden = true;
            return;
        }

        const title = document.getElementById('endingTitle');
        const body = document.getElementById('endingText');
        if (title) title.textContent = state.endingTitle;
        if (body) body.textContent = state.endingStory;

        if (state.winner === 'draw') panel.classList.add('stable');
        else if (state.winner === 'O' && !isTwo()) panel.classList.add('failed');

        panel.hidden = false;
        void panel.offsetWidth;
        panel.classList.add('show');
    }

    async function commit(data) {
        const previousBoard = state.board;
        applyData(data);
        statusBar.classList.remove('thinking');
        renderBoard(previousBoard);
        renderStatus(state.status, state.result);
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

        if (data.lastOpponentMove >= 0) {
            Sound.opponent();
            Ecg.pulse(0.7);
            setTimeout(() => playOutcome(state.winner), 260);
        } else {
            playOutcome(state.winner);
            Ecg.pulse(state.winner ? 1.5 : 0.4);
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
        statusText.textContent = isTwo() ? '切換醫師中，請稍候…' : '病毒思考中…';
        Sound.click();
        Ecg.pulse(0.85);

        try {
            await delay(260);
            await commit(await post('Move', { cell: index }));
        } catch (error) {
            statusBar.classList.remove('thinking');
            statusText.textContent = '訊號遺失，請重新整理病歷。';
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
            await commit(await post('NewGame'));
        } catch (error) {
            statusText.textContent = '訊號遺失，請重新整理病歷。';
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
            statusText.textContent = '訊號遺失，請重新整理病歷。';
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
    renderStatus(state.status, state.result);
    renderStats(false);
    renderEnding();
    if (state.winningLine.length === 3) setTimeout(() => drawWinLine(state.winningLine), 120);
})();
