// ==========================================================================
// DATA-DRIVEN ASCII SPECIMENS & HIGH-PERFORMANCE INTERACTIVE ASCII BACKDROP
// Features: #frame occlusion culling, pre-cached color palettes (zero GC),
// hardware-adaptive grid/DPR, and live frame-time self-throttling.
// ==========================================================================

import { CONFIG } from './config.js';

function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
}

const REPO_SCHEMATICS = {
    resq: {
        wide: [
            '[NODE·A]··BLE··[RELAY·XGB]··WiFi··[NODE·B]',
            '   ·              │  ▲               ·    ',
            '   └──WiFi-Dir────┘  └─NLP TRIAGE────┘    ',
            'QUEUE: [MED]>[H2O]>[RES]>[HELP]   0-CELL  '
        ],
        narrow: [
            '[NODE-A]··BLE··[RELAY·XGB]',
            '   └···WiFi······▲··NODE-B',
            'NLP: [MED]>[H2O]>[RES]    ',
            'MODE: 0-CELLULAR MESH     '
        ]
    },
    sguardian: {
        wide: [
            '3.4G ───┐   [SVM DUAL-STATE · ON-DEVICE]  ',
            '1.0G ───/\\────────────────────────────────',
            '0.0G ──/  \\_/\\──► OVERLAY ──► GPS SMS     ',
            'SENSOR: FG-SVC · ROOM DB · LIVE LOCATION  '
        ],
        narrow: [
            '3.4G ───┐  [SVM ON-DEVICE]',
            '1.0G ───/\\────────────────',
            '0.0G ──/  \\_► GPS SMS     ',
            'COMPOSE · ROOM · FG-SVC   '
        ]
    },
    basanti: {
        wide: [
            '[TG / VOICE] ──► [LLM INTENT ROUTER]      ',
            '                      │ validated JSON    ',
            '[PDF + UI] ◄── [FASTAPI WEBHOOK · SQLITE] ',
            'MODE: ZERO-UI KIRANA INVENTORY ASSISTANT  '
        ],
        narrow: [
            '[TG/VOICE]─►[LLM ROUTER]  ',
            '               │ JSON     ',
            '[PDF+UI]◄─[FASTAPI+SQLITE]',
            'ZERO-UI KIRANA ASSISTANT  '
        ]
    },
    weatherwise: {
        wide: [
            'TEMP 29°C ░░▒▒▓▓██▓▓▒▒░░   HUMIDITY: 64%  ',
            'WIND 12k  ──·─:─+─#──► ADVISORY ENGINE    ',
            'RAIN 18%  ····:::+++··· PERSONALIZED BRIEF',
            'PIPELINE: FORECAST ──► LIFESTYLE SIGNALS  '
        ],
        narrow: [
            'TEMP 29°C ░░▒▒▓▓██▒▒░░    ',
            'WIND 12k  ──·─:─+─► ENGINE',
            'RAIN 18%  ···:::+++···    ',
            'LIFESTYLE ADVISORY MODEL  '
        ]
    },
    my_portfolio: {
        wide: [
            '┌────────┬────────┐  BG: EYES·TOPO·RAIN   ',
            '│ 01 OVR │ 02 PRJ │  NAV: 2×2 CAMERA      ',
            '├────────┼────────┤  AUDIO: WEB AUDIO     ',
            '│ 03 ACT │ 04 BG  │  CACHE: SW + SWR      '
        ],
        narrow: [
            '┌──────┬──────┐ 2×2 CAMERA',
            '│01 OVR│02 PRJ│ ASCII EYES',
            '├──────┼──────┤ WEB AUDIO ',
            '│03 ACT│04 BG │ OFFLINE SW'
        ]
    },
    smart_triage: {
        wide: [
            'INTAKE ─► [ML RISK] ──► [P0 CRITICAL]     ',
            '              ├───────► [P1 URGENT  ]     ',
            '              └───────► [P2 STANDARD]     ',
            'SYSTEM: AUTOMATED CLINICAL TRIAGE QUEUE   '
        ],
        narrow: [
            'INTAKE─►[ML RISK]─►[P0]   ',
            '             ├────►[P1]   ',
            '             └────►[P2]   ',
            'CLINICAL PRIORITY QUEUE   '
        ]
    }
};

export function renderRepoSpecimen(preEl, repo, languages) {
    if (!preEl || !repo) return;

    const isNarrow = window.innerWidth < 520;
    const width = isNarrow ? 30 : 46;
    const barWidth = isNarrow ? 11 : 22;
    const rule = '─'.repeat(width);
    const key = String(repo.name || '').toLowerCase();
    const custom = REPO_SCHEMATICS[key];

    let sigRows;
    if (custom) {
        sigRows = (isNarrow ? custom.narrow : custom.wide).map(line => line.slice(0, width));
    } else {
        const seed = hashString(repo.name || 'repo');
        sigRows = [];
        const ramp = ' ·:+#';
        for (let y = 0; y < 4; y++) {
            let line = '';
            for (let x = 0; x < width; x++) {
                const v = Math.sin((x + (seed % 19)) * 0.28 + y * 0.9) * Math.cos((x - y * 2) * 0.14 + (seed % 7));
                line += ramp[Math.floor(((v + 1) * 0.5) * (ramp.length - 1))];
            }
            sigRows.push(line);
        }
    }

    const langLines = [];
    if (languages && Object.keys(languages).length > 0) {
        const entries = Object.entries(languages).sort((a, b) => b[1] - a[1]).slice(0, 4);
        const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
        entries.forEach(([name, bytes]) => {
            const pct = Math.round((bytes / total) * 100);
            const filled = Math.max(1, Math.round((pct / 100) * barWidth));
            const bar = '█'.repeat(filled) + '░'.repeat(Math.max(0, barWidth - filled));
            langLines.push(`${name.slice(0, 11).padEnd(11, ' ')} ${bar} ${String(pct).padStart(3, ' ')}%`);
        });
    } else if (repo.language) {
        langLines.push(`${repo.language.slice(0, 11).padEnd(11, ' ')} ${'█'.repeat(barWidth)} 100%`);
    } else {
        langLines.push('composition unavailable');
    }

    preEl.textContent = [
        ...sigRows,
        rule,
        'LANGUAGE COMPOSITION',
        ...langLines,
        rule,
        `STARS: ${repo.stars ?? 0}   FORKS: ${repo.forks ?? 0}`
    ].join('\n');
}

export function initAmbientAsciiBackground(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isLowPower =
        (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
        (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
        Boolean(navigator.connection?.saveData);

    const ramp = " .',;:clodxkO0KXNWM";
    const bgGlyphs = ['·', '.', ':', '+'];
    const shaderGlyphs = ' .·:-=+*#%@';

    let w = 0, h = 0;
    let cellW = 6, cellH = 9.2;
    let t = 0;
    let bgStyle = 'eyes'; // 'eyes' | 'topo' | 'rain' | 'orbit' | 'none'
    let mouseX = window.innerWidth * 0.5;
    let mouseY = window.innerHeight * 0.5;
    let smoothMx = mouseX;
    let smoothMy = mouseY;
    let customAccentRgb = null;
    let frameRect = { left: 0, right: 0, top: 0, bottom: 0 };
    let eyes = [];
    const ripples = [];
    const trail = [];
    let audioPulse = 0;
    let lastPaintMs = 0;
    let activeFrameBudgetMs = 40;
    let activeDpr = 1;

    // Pre-cached 12-level RGBA palettes to avoid thousands of string allocations per frame
    const PALETTE_STEPS = 12;
    let basePalette = [];
    let accentPalette = [];
    let lastIsInv = null;
    let lastAccentKey = null;

    function hexToRgbString(hex) {
        const clean = String(hex || '').replace('#', '');
        if (clean.length !== 6) return null;
        const r = parseInt(clean.slice(0, 2), 16);
        const g = parseInt(clean.slice(2, 4), 16);
        const b = parseInt(clean.slice(4, 6), 16);
        return Number.isNaN(r) ? null : `${r}, ${g}, ${b}`;
    }

    function ensurePalettes(isInv) {
        const accentRgb = customAccentRgb || (isInv ? '200, 68, 38' : '232, 93, 63');
        if (lastIsInv === isInv && lastAccentKey === accentRgb) return;
        lastIsInv = isInv;
        lastAccentKey = accentRgb;
        const baseRgb = isInv ? '17, 17, 16' : '238, 238, 236';

        basePalette = [];
        accentPalette = [];
        for (let i = 0; i < PALETTE_STEPS; i++) {
            const a = ((i + 1) / PALETTE_STEPS) * 0.92;
            basePalette.push(`rgba(${baseRgb}, ${a.toFixed(2)})`);
            accentPalette.push(`rgba(${accentRgb}, ${a.toFixed(2)})`);
        }
    }

    function getColor(alpha, useAccent) {
        const idx = Math.max(0, Math.min(PALETTE_STEPS - 1, Math.floor((alpha / 0.92) * PALETTE_STEPS)));
        return useAccent ? accentPalette[idx] : basePalette[idx];
    }

    function setAccent(hex) {
        customAccentRgb = hexToRgbString(hex);
        lastAccentKey = null;
        draw();
    }

    function setBgStyle(style) {
        bgStyle = style;
        draw();
    }

    function measureFrame() {
        const frame = document.getElementById('frame');
        if (frame) {
            const r = frame.getBoundingClientRect();
            frameRect = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
        } else {
            frameRect = { left: w * 0.2, right: w * 0.8, top: h * 0.18, bottom: h * 0.82 };
        }
    }

    // Fast AABB occlusion check: skip rendering ASCII characters hidden behind opaque #frame
    function isBehindFrame(x, y) {
        return x > frameRect.left + 8 && x < frameRect.right - 8 &&
               y > frameRect.top + 8 && y < frameRect.bottom - 8;
    }

    function layoutEyes() {
        measureFrame();

        // On compact phones where #frame fills almost 100% of the screen, skip eyes (0% wasted CPU)
        if (w <= 860) {
            eyes = [];
            return;
        }

        const placed = [];
        const targetCount = isLowPower ? 10 : w < 1180 ? 12 : 18;
        const maxAttempts = 500;
        const framePad = 14;

        for (let attempt = 0; attempt < maxAttempts && placed.length < targetCount; attempt++) {
            const sizeBias = Math.max(0.42, 1 - placed.length / (targetCount * 1.35));
            const rx = 34 + Math.random() * 38 * sizeBias;
            const ry = rx * (0.48 + Math.random() * 0.08);
            const boundR = rx * 1.15;

            const cx = boundR * 0.7 + Math.random() * Math.max(10, w - boundR * 1.4);
            const cy = ry * 1.1 + Math.random() * Math.max(10, h - ry * 2.2);

            const hitsFrame =
                cx + rx * 0.94 > frameRect.left - framePad &&
                cx - rx * 0.94 < frameRect.right + framePad &&
                cy + ry * 1.15 > frameRect.top - framePad &&
                cy - ry * 1.15 < frameRect.bottom + framePad;
            if (hitsFrame) continue;

            let overlaps = false;
            for (let i = 0; i < placed.length; i++) {
                const o = placed[i];
                if (Math.hypot(cx - o.cx, cy - o.cy) < (rx + o.rx) * 0.88) {
                    overlaps = true;
                    break;
                }
            }
            if (overlaps) continue;

            const angle = (Math.random() - 0.5) * 0.96;
            placed.push({
                cx, cy, rx, ry,
                cosT: Math.cos(-angle),
                sinT: Math.sin(-angle),
                flipLash: Math.random() < 0.5 ? 1 : -1,
                gx: 0, gy: 0,
                ease: 0.12 + Math.random() * 0.07,
                blink: 0,
                blinkPhase: 0,
                nextBlink: performance.now() + 1400 + Math.random() * 5400
            });
        }

        eyes = placed;
    }

    function resize() {
        w = window.innerWidth;
        h = window.innerHeight;
        // Cap DPR at 1 on mobile or low-power devices (up to 4x fewer canvas pixels)
        const dpr = (w <= 860 || isLowPower) ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
        activeDpr = dpr;
        cellW = isLowPower ? 7 : 6;
        cellH = isLowPower ? 10.5 : 9.2;

        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        layoutEyes();
        draw();
    }

    resize();
    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 120);
    });

    window.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        if (bgStyle !== 'eyes') {
            trail.push({ x: mouseX, y: mouseY, life: 1 });
            if (trail.length > 10) trail.shift();
        }
    }, { passive: true });

    function triggerBlinkAll(clientX, clientY) {
        if (typeof clientX === 'number' && typeof clientY === 'number') {
            ripples.push({ x: clientX, y: clientY, r: 0, strength: 1 });
            if (ripples.length > 3) ripples.shift();
        }
        if (prefersReduced || !eyes.length) return;
        eyes.forEach((eye) => {
            setTimeout(() => {
                if (eye.blinkPhase === 0) eye.blinkPhase = 0.001;
            }, Math.random() * 160);
        });
    }

    function pulseAudio(strength = 0.65) {
        audioPulse = Math.min(1, Math.max(audioPulse, strength));
        if (!prefersReduced && w > 0 && h > 0 && ripples.length < 3) {
            ripples.push({ x: w * 0.5, y: h * 0.5, r: Math.min(w, h) * 0.24, strength: strength * 0.55 });
        }
    }

    function getMetrics() {
        return {
            paintMs: Number(lastPaintMs.toFixed(1)),
            fps: bgStyle === 'none' ? 0 : Math.round(1000 / Math.max(16, activeFrameBudgetMs)),
            bgStyle,
            eyesCount: eyes.length,
            dpr: activeDpr
        };
    }

    function drawBackdrop(isInv) {
        smoothMx += (mouseX - smoothMx) * 0.1;
        smoothMy += (mouseY - smoothMy) * 0.1;

        for (let i = ripples.length - 1; i >= 0; i--) {
            ripples[i].r += 12;
            ripples[i].strength *= 0.945;
            if (ripples[i].strength < 0.04) ripples.splice(i, 1);
        }

        const stepX = isLowPower ? 26 : 22;
        const stepY = isLowPower ? 28 : 24;
        ctx.font = '10px "IBM Plex Mono", monospace';
        let lastStyle = '';

        for (let y = 10; y < h; y += stepY) {
            for (let x = 10; x < w; x += stepX) {
                if (isBehindFrame(x, y)) continue;

                let insideEye = false;
                for (let e = 0; e < eyes.length; e++) {
                    const eye = eyes[e];
                    const dx = x - eye.cx;
                    const dy = y - eye.cy;
                    const r = eye.rx * 1.05;
                    if (dx * dx + dy * dy < r * r) {
                        insideEye = true;
                        break;
                    }
                }
                if (insideEye) continue;

                const wave = Math.sin(x * 0.009 + t) * Math.cos(y * 0.009 - t * 0.7) * 0.5 + 0.5;
                const dCursor = Math.hypot(x - smoothMx, y - smoothMy);
                const cursorBoost = dCursor < 175 ? (1 - dCursor / 175) * 0.82 : 0;

                let rippleBoost = 0;
                for (let r = 0; r < ripples.length; r++) {
                    const rp = ripples[r];
                    const d = Math.abs(Math.hypot(x - rp.x, y - rp.y) - rp.r);
                    if (d < 34) rippleBoost += (1 - d / 34) * rp.strength;
                }

                const energy = Math.min(0.99, wave * 0.55 + cursorBoost * 0.65 + rippleBoost * 0.85);
                if (energy < 0.14 && cursorBoost === 0 && rippleBoost === 0) continue;

                const ch = bgGlyphs[Math.min(bgGlyphs.length - 1, Math.floor(energy * bgGlyphs.length))];
                const alpha = Math.min(0.5, (isInv ? 0.11 : 0.13) + energy * 0.22 + rippleBoost * 0.24);
                const style = getColor(alpha, rippleBoost > 0.24);
                if (style !== lastStyle) {
                    ctx.fillStyle = style;
                    lastStyle = style;
                }
                ctx.fillText(ch, x, y);
            }
        }
    }

    function drawEye(eye, now, isInv) {
        const rawDx = mouseX - eye.cx;
        const rawDy = mouseY - eye.cy;
        const localDx = rawDx * eye.cosT - rawDy * eye.sinT;
        const localDy = rawDx * eye.sinT + rawDy * eye.cosT;
        const distMouse = Math.hypot(localDx, localDy) || 1;
        const reach = Math.min(1, distMouse / 220);

        eye.gx += ((localDx / distMouse) * reach * 0.34 - eye.gx) * eye.ease;
        eye.gy += ((localDy / distMouse) * reach * 0.24 - eye.gy) * eye.ease;

        if (eye.blinkPhase > 0) {
            eye.blinkPhase += 0.14;
            eye.blink = Math.sin(Math.min(1, eye.blinkPhase) * Math.PI);
            if (eye.blinkPhase >= 1) {
                eye.blinkPhase = 0;
                eye.blink = 0;
                eye.nextBlink = now + 2800 + Math.random() * 5200;
            }
        } else if (!prefersReduced && now > eye.nextBlink) {
            eye.blinkPhase = 0.001;
        }

        const open = Math.max(0.05, 1 - eye.blink * 0.95);
        const bound = eye.rx * 1.28;
        const startCol = Math.max(0, Math.floor((eye.cx - bound) / cellW));
        const endCol = Math.min(Math.ceil(w / cellW), Math.ceil((eye.cx + bound) / cellW));
        const startRow = Math.max(0, Math.floor((eye.cy - bound) / cellH));
        const endRow = Math.min(Math.ceil(h / cellH), Math.ceil((eye.cy + bound) / cellH));

        const irisR = 0.48 + audioPulse * 0.04;
        const pupilR = 0.22 + audioPulse * 0.055;
        let lastStyle = '';

        for (let row = startRow; row <= endRow; row++) {
            const py = row * cellH + cellH * 0.5;
            const dy = py - eye.cy;

            for (let col = startCol; col <= endCol; col++) {
                const px = col * cellW + cellW * 0.5;
                if (isBehindFrame(px, py)) continue;
                const dx = px - eye.cx;

                const rxLocal = dx * eye.cosT - dy * eye.sinT;
                const ryLocal = dx * eye.sinT + dy * eye.cosT;

                const nx = rxLocal / eye.rx;
                const ny = ryLocal / eye.ry;
                const ax = Math.abs(nx);
                if (ax > 1.24 || Math.abs(ny) > 1.42) continue;

                const u = ax < 1 ? ax : 1;
                const arch = Math.pow(1 - u * u, 0.78);
                const topLid = -arch * 0.86 * open;
                const botLid = arch * 0.72 * open;

                let lum = 0;
                let useAccent = false;

                if (ax < 0.96 && ny > topLid && ny < botLid) {
                    const ix = (nx - eye.gx) * 1.65;
                    const iy = (ny - eye.gy) * 0.95;
                    const dist = Math.hypot(ix, iy);

                    if (dist < pupilR) {
                        lum = Math.hypot(ix + 0.08, iy + 0.08) < 0.07 ? 0.94 : 0;
                    } else if (dist < irisR) {
                        const tRing = (dist - pupilR) / (irisR - pupilR);
                        const radial = Math.sin(Math.atan2(iy, ix) * 14) * 0.09;
                        const upperBoost = iy < 0 ? -iy * 0.22 : 0;
                        lum = Math.max(0.24, Math.min(1, 0.88 - tRing * 0.36 + radial + upperBoost));
                        useAccent = tRing > 0.28 && tRing < 0.78;
                    } else {
                        const edgeDist = Math.min(ny - topLid, botLid - ny);
                        if (ax > 0.62 && edgeDist > 0.08) {
                            lum = Math.max(0, (0.94 - ax) * 1.1) * 0.55;
                        } else if (ny < topLid + 0.14) {
                            lum = 0.18;
                        }
                    }
                } else {
                    const distTop = ny <= topLid ? (topLid - ny) : 99;
                    const distBot = ny >= botLid ? (ny - botLid) : 99;
                    const lashSide = nx * eye.flipLash;

                    if (ax <= 1.04 && distTop < 0.54) {
                        lum = Math.exp(-Math.pow(distTop * 4.4, 1.6)) * (1 - ax * 0.45) * 0.96;
                    } else if (ax <= 1.0 && distBot < 0.46) {
                        lum = Math.exp(-Math.pow(distBot * 4.8, 1.5)) * (1 - ax * 0.5) * 0.62;
                    } else if (lashSide < -0.9 && lashSide > -1.22 && ny > -0.15 && ny < 0.45) {
                        if (Math.sin((ny + lashSide * 0.6) * 18) > 0.45) lum = (1.22 + lashSide) * 1.1;
                    }
                }

                if (lum < 0.09) continue;
                const idx = Math.max(1, Math.min(ramp.length - 1, Math.floor(lum * ramp.length)));
                const alpha = Math.min(0.92, (isInv ? 0.25 : 0.28) + lum * (isInv ? 0.6 : 0.66));
                const style = getColor(alpha, useAccent);
                if (style !== lastStyle) {
                    ctx.fillStyle = style;
                    lastStyle = style;
                }
                ctx.fillText(ramp[idx], col * cellW, row * cellH);
            }
        }
    }

    function drawShaderField(isInv) {
        smoothMx += (mouseX - smoothMx) * 0.1;
        smoothMy += (mouseY - smoothMy) * 0.1;

        for (let i = trail.length - 1; i >= 0; i--) {
            trail[i].life *= 0.91;
            if (trail[i].life < 0.04) trail.splice(i, 1);
        }
        for (let i = ripples.length - 1; i >= 0; i--) {
            ripples[i].r += 14;
            ripples[i].strength *= 0.95;
            if (ripples[i].strength < 0.04) ripples.splice(i, 1);
        }

        const stepX = (w <= 860 || isLowPower) ? 18 : 15;
        const stepY = (w <= 860 || isLowPower) ? 22 : 19;
        const aspect = w / Math.max(1, h);
        const mxN = smoothMx / Math.max(1, w);
        const myN = smoothMy / Math.max(1, h);
        const cols = Math.ceil(w / stepX);
        ctx.font = '11px "IBM Plex Mono", monospace';
        let lastStyle = '';

        for (let y = 0; y < h; y += stepY) {
            const ny = y / Math.max(1, h);
            for (let x = 0; x < w; x += stepX) {
                if (isBehindFrame(x, y)) continue;
                const nx = x / Math.max(1, w);
                let v = 0;

                if (bgStyle === 'topo') {
                    const wx = nx * 3.2 + Math.sin(ny * 3.1 + t * 0.55) * 0.48;
                    const wy = ny * 3.2 + Math.cos(nx * 2.9 - t * 0.45) * 0.48;
                    const elev = Math.sin(wx * 1.9 + t * 0.5) * Math.cos(wy * 1.7 - t * 0.35) +
                                 Math.sin((wx + wy) * 1.4 - t * 0.3) * 0.55;
                    v = Math.pow(1 - Math.abs(Math.sin(elev * 3.4)), 2.2);
                } else if (bgStyle === 'rain') {
                    const cIdx = Math.floor(nx * cols);
                    const hash = Math.sin(cIdx * 12.9898) * 43758.5453;
                    const frac = hash - Math.floor(hash);
                    const speed = 0.4 + frac * 0.8;
                    const stream = ((ny * 1.6 - t * speed * 0.42 + frac * 10) % 1 + 1) % 1;
                    v = Math.pow(1 - stream, 3.0) * 0.9;
                } else if (bgStyle === 'orbit') {
                    const ax = 0.5 + Math.cos(t * 0.45) * 0.28;
                    const ay = 0.5 + Math.sin(t * 0.35) * 0.24;
                    const d1 = Math.hypot((nx - ax) * aspect, ny - ay);
                    const d2 = Math.hypot((nx - mxN) * aspect, ny - myN);
                    v = (Math.sin(d1 * 24 - t * 1.8) + Math.sin(d2 * 22 - t * 1.6)) * 0.25 + 0.5;
                }

                let boost = 0;
                for (let k = 0; k < trail.length; k++) {
                    const pt = trail[k];
                    const d = Math.hypot(x - pt.x, y - pt.y);
                    if (d < 130) boost += (1 - d / 130) * pt.life * 0.45;
                }

                let rippleHit = 0;
                for (let r = 0; r < ripples.length; r++) {
                    const rp = ripples[r];
                    const d = Math.abs(Math.hypot(x - rp.x, y - rp.y) - rp.r);
                    if (d < 36) rippleHit += (1 - d / 36) * rp.strength;
                }

                const energy = Math.min(0.99, v * (0.82 + audioPulse * 0.16) + boost * 0.6 + rippleHit * 0.85);
                const ch = shaderGlyphs[Math.floor(energy * shaderGlyphs.length)];
                if (ch === ' ') continue;

                const alpha = Math.min(0.62, (isInv ? 0.08 : 0.09) + energy * 0.28 + rippleHit * 0.24 + audioPulse * 0.08);
                const style = getColor(alpha, rippleHit > 0.25 || (audioPulse > 0.45 && energy > 0.86));
                if (style !== lastStyle) {
                    ctx.fillStyle = style;
                    lastStyle = style;
                }
                ctx.fillText(ch, x, y);
            }
        }
    }

    function draw() {
        const now = performance.now();
        const isInv = document.documentElement.classList.contains('inverted');
        ctx.clearRect(0, 0, w, h);
        ctx.textBaseline = 'top';

        if (bgStyle === 'none') return;
        ensurePalettes(isInv);

        if (bgStyle === 'eyes') {
            drawBackdrop(isInv);
            if (eyes.length) {
                ctx.font = `${isLowPower ? 9.5 : 8.5}px "IBM Plex Mono", monospace`;
                for (let i = 0; i < eyes.length; i++) {
                    drawEye(eyes[i], now, isInv);
                }
            }
        } else {
            drawShaderField(isInv);
        }
    }

    // Self-throttling RAF loop: automatically adapts frame interval on slower CPUs
    if (!prefersReduced) {
        let last = 0;
        let frameBudgetMs = (w <= 860 || isLowPower) ? 62 : 40;

        function tick(now) {
            if (document.visibilityState === 'visible' && bgStyle !== 'none' && now - last >= frameBudgetMs) {
                last = now;
                t += 0.026;
                audioPulse *= 0.9;
                if (audioPulse < 0.01) audioPulse = 0;
                const t0 = performance.now();
                draw();
                const cost = performance.now() - t0;
                lastPaintMs = cost;
                // Automatically back off frame rate if a slow device takes > 11ms to paint
                if (cost > 11 && frameBudgetMs < 110) frameBudgetMs = Math.min(110, frameBudgetMs + 6);
                else if (cost < 5 && frameBudgetMs > (isLowPower ? 62 : 40)) frameBudgetMs -= 2;
                activeFrameBudgetMs = frameBudgetMs;
            }
            requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }

    return {
        redraw: draw,
        addRipple: triggerBlinkAll,
        setMode: triggerBlinkAll,
        setAccent,
        setBgStyle,
        pulseAudio,
        getMetrics
    };
}
