let stopwatchInterval = null;
let stopwatchSeconds = 0;

let timerInterval = null;
let timerRemaining = 0;

// --- POMODORO STATE ---
let pomoState = null;
let pomoTickInterval = null;
let pomoEndTimestamp = null;

function formatSeconds(totalSeconds) {
    const safeSeconds = Math.max(0, Math.floor(totalSeconds));
    const hrs = String(Math.floor(safeSeconds / 3600)).padStart(2, '0');
    const mins = String(Math.floor((safeSeconds % 3600) / 60)).padStart(2, '0');
    const secs = String(safeSeconds % 60).padStart(2, '0');
    return `${hrs}:${mins}:${secs}`;
}

function formatMinutesSeconds(totalSeconds) {
    const safeSeconds = Math.max(0, Math.floor(totalSeconds));
    const mins = String(Math.floor(safeSeconds / 60)).padStart(2, '0');
    const secs = String(safeSeconds % 60).padStart(2, '0');
    return `${mins}:${secs}`;
}

function setStatus(elementId, message, isError = false) {
    const el = document.getElementById(elementId);
    el.textContent = message;
    el.classList.toggle('error', isError);
}

function playNotificationBeep() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.6);
    } catch (e) {
        console.warn('Audio non disponibile:', e);
    }
}

// --- TAB SWITCHER ---
function switchTab(target) {
    const isControl = target === 'control-panel';

    document.getElementById('tab-control-panel').classList.toggle('active', isControl);
    document.getElementById('tab-control-panel').setAttribute('aria-selected', String(isControl));

    document.getElementById('tab-pomodoro').classList.toggle('active', !isControl);
    document.getElementById('tab-pomodoro').setAttribute('aria-selected', String(!isControl));

    document.getElementById('view-control-panel').classList.toggle('active', isControl);
    document.getElementById('view-pomodoro').classList.toggle('active', !isControl);

    if (!isControl) {
        fetchPomodoroStatus();
    }
}

// --- CLOCK: GET /api/v1/current-time ---
function updateClock() {
    fetch('/api/v1/current-time')
        .then(response => response.text())
        .then(data => {
            document.getElementById('current-time').textContent = data;
        })
        .catch(error => console.error('Error:', error));
}

// --- STOPWATCH: POST /api/v1/start-stopwatch & /api/v1/stop-stopwatch ---
async function startStopwatch() {
    try {
        const response = await fetch('/api/v1/start-stopwatch', { method: 'POST' });
        const text = await response.text();
        setStatus('stopwatch-status', text, !response.ok);

        if (response.ok) {
            clearInterval(stopwatchInterval);
            stopwatchSeconds = 0;
            document.getElementById('stopwatch-display').textContent = formatSeconds(stopwatchSeconds);
            stopwatchInterval = setInterval(() => {
                stopwatchSeconds++;
                document.getElementById('stopwatch-display').textContent = formatSeconds(stopwatchSeconds);
            }, 1000);
        }
    } catch (error) {
        setStatus('stopwatch-status', 'Errore di connessione al server', true);
        console.error('Error:', error);
    }
}

async function stopStopwatch() {
    try {
        const response = await fetch('/api/v1/stop-stopwatch', { method: 'POST' });
        const text = await response.text();
        setStatus('stopwatch-status', text, !response.ok);

        if (response.ok) {
            clearInterval(stopwatchInterval);
            stopwatchInterval = null;
        }
    } catch (error) {
        setStatus('stopwatch-status', 'Errore di connessione al server', true);
        console.error('Error:', error);
    }
}

// --- TIMER: POST /api/v1/start-timer?seconds=... ---
async function startTimer() {
    const secondsInput = document.getElementById('timer-seconds');
    const seconds = parseInt(secondsInput.value, 10) || 60;

    try {
        const response = await fetch(`/api/v1/start-timer?seconds=${encodeURIComponent(seconds)}`, {
            method: 'POST'
        });
        const text = await response.text();
        setStatus('timer-status', text, !response.ok);

        if (response.ok) {
            clearInterval(timerInterval);
            timerRemaining = seconds;
            document.getElementById('timer-display').textContent = formatSeconds(timerRemaining);

            timerInterval = setInterval(() => {
                timerRemaining--;
                document.getElementById('timer-display').textContent = formatSeconds(timerRemaining);

                if (timerRemaining <= 0) {
                    clearInterval(timerInterval);
                    timerInterval = null;
                    setStatus('timer-status', 'Timer terminato');
                }
            }, 1000);
        }
    } catch (error) {
        setStatus('timer-status', 'Errore di connessione al server', true);
        console.error('Error:', error);
    }
}

// --- POMODORO ---
function renderPomodoro(status) {
    pomoState = status;

    const labelEl = document.getElementById('pomo-phase-label');
    const displayEl = document.getElementById('pomo-display');
    const toggleBtn = document.getElementById('btn-pomo-toggle');
    const cyclesContainer = document.getElementById('pomo-cycles');
    const cycleTextEl = document.getElementById('pomo-cycle-text');

    labelEl.textContent = status.phaseLabel.toUpperCase();
    displayEl.textContent = formatMinutesSeconds(status.remainingSeconds);

    displayEl.classList.remove('phase-focus', 'phase-short', 'phase-long');
    if (status.phase === 'FOCUS') {
        displayEl.classList.add('phase-focus');
    } else if (status.phase === 'SHORT_BREAK') {
        displayEl.classList.add('phase-short');
    } else {
        displayEl.classList.add('phase-long');
    }

    toggleBtn.textContent = status.running ? 'Pausa' : 'Avvia';

    // Render pallini dei cicli
    cyclesContainer.innerHTML = '';
    for (let i = 0; i < status.cyclesBeforeLongBreak; i++) {
        const dot = document.createElement('span');
        dot.className = 'cycle-dot' + (i < status.completedCycles ? ' completed' : '');
        cyclesContainer.appendChild(dot);
    }
    cycleTextEl.textContent = `Ciclo ${status.completedCycles} / ${status.cyclesBeforeLongBreak}`;

    // Gestione countdown locale sincronizzato
    clearInterval(pomoTickInterval);
    pomoTickInterval = null;

    if (status.running && status.remainingSeconds > 0) {
        pomoEndTimestamp = Date.now() + status.remainingSeconds * 1000;
        pomoTickInterval = setInterval(async () => {
            const msLeft = pomoEndTimestamp - Date.now();
            const secsLeft = Math.max(0, Math.ceil(msLeft / 1000));
            displayEl.textContent = formatMinutesSeconds(secsLeft);

            if (msLeft <= 0) {
                clearInterval(pomoTickInterval);
                pomoTickInterval = null;
                playNotificationBeep();
                const updated = await fetchPomodoroStatus();
                if (updated) {
                    setStatus('pomo-status', `Fase completata! Prossima: ${updated.phaseLabel}`);
                }
            }
        }, 250);
    }
    const focusMins = Math.round(status.focusSeconds / 60);
    const shortMins = Math.round(status.shortBreakSeconds / 60);
    const longMins = Math.round(status.longBreakSeconds / 60);

    document.getElementById('setting-focus').textContent = `${focusMins} min`;
    document.getElementById('setting-short').textContent = `${shortMins} min`;
    document.getElementById('setting-long').textContent = `${longMins} min`;

    const minsByPhase = {
        FOCUS: focusMins,
        SHORT_BREAK: shortMins,
        LONG_BREAK: longMins
    };

    document.querySelectorAll('.btn-step').forEach(btn => {
        const phase = btn.dataset.phase;
        const delta = parseInt(btn.dataset.delta, 10);
        const atMinimum = delta < 0 && minsByPhase[phase] <= 5;
        btn.disabled = status.running || atMinimum;
    });
}

async function fetchPomodoroStatus() {
    try {
        const response = await fetch('/api/v1/pomodoro/status');
        if (!response.ok) throw new Error('Errore stato Pomodoro');
        const status = await response.json();
        renderPomodoro(status);
        return status;
    } catch (error) {
        setStatus('pomo-status', 'Errore di connessione al server', true);
        console.error('Error:', error);
        return null;
    }
}

async function sendPomodoroAction(endpoint, statusMessage = '') {
    try {
        const response = await fetch(`/api/v1/pomodoro/${endpoint}`, { method: 'POST' });
        if (!response.ok) throw new Error(`Errore azione ${endpoint}`);
        const status = await response.json();
        setStatus('pomo-status', statusMessage);
        renderPomodoro(status);
    } catch (error) {
        setStatus('pomo-status', 'Errore di connessione al server', true);
        console.error('Error:', error);
    }
}

window.onload = function () {
    setInterval(updateClock, 999);
    updateClock();
    fetchPomodoroStatus();

    // Tab listeners
    document.getElementById('tab-control-panel').addEventListener('click', () => switchTab('control-panel'));
    document.getElementById('tab-pomodoro').addEventListener('click', () => switchTab('pomodoro'));

    // Control panel listeners
    document.getElementById('btn-start-stopwatch').addEventListener('click', startStopwatch);
    document.getElementById('btn-stop-stopwatch').addEventListener('click', stopStopwatch);
    document.getElementById('btn-start-timer').addEventListener('click', startTimer);

    document.getElementById('timer-seconds').addEventListener('input', (e) => {
        if (!timerInterval) {
            const val = parseInt(e.target.value, 10) || 0;
            document.getElementById('timer-display').textContent = formatSeconds(val);
        }
    });

    // Pomodoro listeners
    document.getElementById('btn-pomo-toggle').addEventListener('click', () => {
        if (pomoState && pomoState.running) {
            sendPomodoroAction('pause', 'Timer in pausa');
        } else {
            sendPomodoroAction('start', '');
        }
    });

    document.getElementById('btn-pomo-reset').addEventListener('click', () => {
        sendPomodoroAction('reset', 'Fase reimpostata');
    });

    document.getElementById('btn-pomo-skip').addEventListener('click', () => {
        sendPomodoroAction('skip', 'Fase saltata');
    });

    document.getElementById('btn-pomo-reset-all').addEventListener('click', () => {
        sendPomodoroAction('reset-all', 'Cicli azzerati');
    });
    async function adjustPomodoroDuration(phase, deltaMinutes) {
        try {
            const url = `/api/v1/pomodoro/adjust?phase=${encodeURIComponent(phase)}&deltaMinutes=${encodeURIComponent(deltaMinutes)}`;
            const response = await fetch(url, { method: 'POST' });
            if (!response.ok) throw new Error('Errore regolazione durata');
            const status = await response.json();
            setStatus('pomo-status', '');
            renderPomodoro(status);
        } catch (error) {
            setStatus('pomo-status', 'Errore di connessione al server', true);
            console.error('Error:', error);
        }
    }

    document.querySelectorAll('.btn-step').forEach(btn => {
        btn.addEventListener('click', () => {
            adjustPomodoroDuration(btn.dataset.phase, parseInt(btn.dataset.delta, 10));
        });
    });
};