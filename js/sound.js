// ==========================================================================
// GENERATIVE AMBIENT MUSIC + TACTILE MICRO-SOUND ENGINE (PURE WEB AUDIO API)
// Zero external audio files. View-reactive ambient chords + sparse melody.
// ==========================================================================

// Warm pentatonic / jazz-ambient voicings per view (Hz)
const VIEW_CHORDS = {
    overview:   [146.83, 220.00, 277.18, 329.63], // Dmaj7 (D3, A3, C#4, E4)
    projects:   [123.47, 185.00, 220.00, 293.66], // Bm7   (B2, F#3, A3, D4)
    activity:   [130.81, 196.00, 246.94, 293.66], // Cmaj9 (C3, G3, B3, D4)
    background: [110.00, 164.81, 220.00, 246.94]  // Asus2 (A2, E3, A3, B3)
};

const MELODY_POOL = [440.00, 493.88, 554.37, 587.33, 659.25, 739.99, 880.00]; // D major pentatonic
const EQ_FRAMES = ['▁▃▂', '▂▅▃', '▄▂▅', '▃▆▂', '▂▄▆', '▅▃▁'];

export function createSoundEngine(musicBtn, { onPulse } = {}) {
    let playing = false;
    let ctx = null;
    let masterGain = null;
    let padFilter = null;
    let padOscs = [];
    let melodyTimer = null;
    let eqTimer = null;
    let eqFrame = 0;
    let currentView = 'overview';

    function updateButton() {
        if (!musicBtn) return;
        musicBtn.setAttribute('aria-pressed', String(playing));
        const valEl = musicBtn.querySelector('#music-val');
        if (valEl) {
            valEl.textContent = playing ? EQ_FRAMES[eqFrame] : 'off';
            return;
        }
        const compact = window.innerWidth <= 520;
        musicBtn.textContent = playing
            ? (compact ? `[${EQ_FRAMES[eqFrame]}]` : `[music ${EQ_FRAMES[eqFrame]}]`)
            : '[music]';
    }

    function ensureContext() {
        if (!ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;
            ctx = new AudioCtx();

            masterGain = ctx.createGain();
            masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

            // Warm low-pass filter so pads stay velvety and never harsh
            padFilter = ctx.createBiquadFilter();
            padFilter.type = 'lowpass';
            padFilter.frequency.setValueAtTime(620, ctx.currentTime);
            padFilter.Q.setValueAtTime(0.8, ctx.currentTime);

            // Gentle LFO breathing on filter cutoff
            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(0.09, ctx.currentTime);
            lfoGain.gain.setValueAtTime(190, ctx.currentTime);
            lfo.connect(lfoGain);
            lfoGain.connect(padFilter.frequency);
            lfo.start();

            padFilter.connect(masterGain);
            masterGain.connect(ctx.destination);
        }
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
    }

    function startPad() {
        const c = ensureContext();
        if (!c) return;

        const freqs = VIEW_CHORDS[currentView] || VIEW_CHORDS.overview;
        stopPadOscs();

        padOscs = freqs.map((f, idx) => {
            const osc = c.createOscillator();
            const g = c.createGain();
            osc.type = idx === 0 ? 'sine' : 'triangle';
            osc.frequency.setValueAtTime(f, c.currentTime);
            // Tiny detune for warm analog chorus feel
            osc.detune.setValueAtTime((idx - 1.5) * 4.5, c.currentTime);
            g.gain.setValueAtTime(idx === 0 ? 0.08 : 0.032, c.currentTime);
            osc.connect(g);
            g.connect(padFilter);
            osc.start();
            return osc;
        });

        masterGain.gain.cancelScheduledValues(c.currentTime);
        masterGain.gain.setTargetAtTime(0.55, c.currentTime, 0.7);
        onPulse?.(0.85);
    }

    function stopPadOscs() {
        padOscs.forEach(osc => {
            try { osc.stop(); osc.disconnect(); } catch (_) {}
        });
        padOscs = [];
    }

    function playSparseNote() {
        if (!playing || !ctx || document.visibilityState !== 'visible') return;
        try {
            const freq = MELODY_POOL[Math.floor(Math.random() * MELODY_POOL.length)];
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            const now = ctx.currentTime;

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);

            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.032, now + 0.08);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

            osc.connect(g);
            g.connect(padFilter);
            osc.start(now);
            osc.stop(now + 2.5);
            onPulse?.(0.62);
        } catch (_) {}
    }

    function start() {
        playing = true;
        startPad();
        clearInterval(melodyTimer);
        melodyTimer = setInterval(() => {
            if (Math.random() < 0.72) playSparseNote();
        }, 2100);

        clearInterval(eqTimer);
        eqTimer = setInterval(() => {
            eqFrame = (eqFrame + 1) % EQ_FRAMES.length;
            updateButton();
        }, 280);
        updateButton();
    }

    function stop() {
        playing = false;
        clearInterval(melodyTimer);
        clearInterval(eqTimer);
        if (ctx && masterGain) {
            masterGain.gain.cancelScheduledValues(ctx.currentTime);
            masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
            setTimeout(() => { if (!playing) stopPadOscs(); }, 900);
        }
        updateButton();
    }

    function toggle() {
        playing ? stop() : start();
    }

    function setView(viewId) {
        currentView = viewId;
        if (!playing || !ctx || !padOscs.length) return;
        const freqs = VIEW_CHORDS[viewId] || VIEW_CHORDS.overview;
        const now = ctx.currentTime;
        padOscs.forEach((osc, i) => {
            if (freqs[i]) osc.frequency.setTargetAtTime(freqs[i], now, 0.45);
        });
        onPulse?.(0.8);
    }

    // Subtle UI micro-clicks when audio is active
    function clickTone(freq, duration = 0.025, peak = 0.022) {
        if (!playing || !ctx) return;
        try {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            const now = ctx.currentTime;
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + duration);
            g.gain.setValueAtTime(peak, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + duration);
        } catch (_) {}
    }

    // Pause smoothly when tab is hidden
    document.addEventListener('visibilitychange', () => {
        if (!ctx || !masterGain || !playing) return;
        const target = document.visibilityState === 'visible' ? 0.55 : 0.0001;
        masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.2);
    });

    updateButton();
    musicBtn?.addEventListener('click', toggle);

    return {
        toggle,
        setView,
        tab: () => clickTone(520, 0.03, 0.02),
        tick: () => clickTone(720, 0.02, 0.015),
        ripple: () => clickTone(260, 0.06, 0.025),
        invert: () => clickTone(420, 0.03, 0.02)
    };
}
