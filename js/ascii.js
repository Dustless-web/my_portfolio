// ==========================================================================
// DATA-DRIVEN ASCII RENDERERS: REPO SPECIMEN & MONTHLY BAR CHART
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

export function renderRepoSpecimen(preEl, repo, languages) {
    if (!preEl || !repo) return;

    const isNarrow = window.innerWidth < 520;
    const width = isNarrow ? 30 : 46;
    const barWidth = isNarrow ? 11 : 22;
    const rule = '─'.repeat(width);
    const seed = hashString(repo.name || 'repo');

    const sigRows = [];
    const ramp = ' ·:+#';
    for (let y = 0; y < 5; y++) {
        let line = '';
        for (let x = 0; x < width; x++) {
            const v = Math.sin((x + (seed % 19)) * 0.28 + y * 0.9) * Math.cos((x - y * 2) * 0.14 + (seed % 7));
            line += ramp[Math.floor(((v + 1) * 0.5) * (ramp.length - 1))];
        }
        sigRows.push(line);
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

export function renderMonthlyAsciiChart(preEl, days) {
    if (!preEl || !days?.length) return;

    const buckets = new Map();
    days.forEach(d => {
        const key = d.date.slice(0, 7);
        buckets.set(key, (buckets.get(key) || 0) + d.count);
    });

    const entries = Array.from(buckets.entries()).slice(-12);
    const maxVal = Math.max(1, ...entries.map(([, c]) => c));
    const barMax = window.innerWidth < 520 ? 18 : 34;

    const lines = entries.map(([ym, count]) => {
        const [yr, mo] = ym.split('-');
        const label = `${CONFIG.monthNames[parseInt(mo, 10) - 1]} ${yr.slice(2)}`;
        const filled = count > 0 ? Math.max(1, Math.round((count / maxVal) * barMax)) : 0;
        const bar = '█'.repeat(filled) + '·'.repeat(barMax - filled);
        return `${label}  ${bar}  ${String(count).padStart(3, ' ')}`;
    });

    preEl.textContent = lines.join('\n');
}

// Organic constellation of randomly scattered, tilted ASCII eyes around the centered frame
// Non-overlapping Poisson-style placement, varied sizes, independent cursor tracking & blinking
export function initAmbientAsciiBackground(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ramp = " .',;:clodxkO0KXNWM";
    const cellW = 5.8;
    const cellH = 9;

    let w = 0, h = 0;
    let t = 0;
    let bgStyle = 'eyes'; // 'eyes' | 'topo' | 'rain' | 'orbit' | 'none'
    let mouseX = window.innerWidth * 0.5;
    let mouseY = window.innerHeight * 0.5;
    let smoothMx = mouseX;
    let smoothMy = mouseY;
    let customAccentRgb = null;
    let eyes = [];
    const ripples = [];
    const trail = [];

    function hexToRgbString(hex) {
        const clean = String(hex || '').replace('#', '');
        if (clean.length !== 6) return null;
        const r = parseInt(clean.slice(0, 2), 16);
        const g = parseInt(clean.slice(2, 4), 16);
        const b = parseInt(clean.slice(4, 6), 16);
        return Number.isNaN(r) ? null : `${r}, ${g}, ${b}`;
    }

    function setAccent(hex) {
        customAccentRgb = hexToRgbString(hex);
        draw();
    }

    function setBgStyle(style) {
        bgStyle = style;
        draw();
    }

    // Randomly scatter smaller, tilted, non-overlapping eyes outside #frame
    function layoutEyes() {
        const frame = document.getElementById('frame');
        const rect = frame ? frame.getBoundingClientRect() : {
            left: w * 0.2, right: w * 0.8, top: h * 0.18, bottom: h * 0.82
        };

        const placed = [];
        const targetCount = w < 640 ? 6 : w < 1100 ? 12 : 20;
        const maxAttempts = 650;
        const framePad = 12;

        for (let attempt = 0; attempt < maxAttempts && placed.length < targetCount; attempt++) {
            // Mix of small and medium eyes (decreasing size as more get placed)
            const sizeBias = Math.max(0.4, 1 - placed.length / (targetCount * 1.35));
            const rx = 34 + Math.random() * 40 * sizeBias;
            const ry = rx * (0.48 + Math.random() * 0.08);
            const boundR = rx * 1.15;

            const cx = boundR * 0.7 + Math.random() * Math.max(10, w - boundR * 1.4);
            const cy = ry * 1.1 + Math.random() * Math.max(10, h - ry * 2.2);

            // Reject if overlapping the centered #frame
            const hitsFrame =
                cx + rx * 0.92 > rect.left - framePad &&
                cx - rx * 0.92 < rect.right + framePad &&
                cy + ry * 1.15 > rect.top - framePad &&
                cy - ry * 1.15 < rect.bottom + framePad;
            if (hitsFrame) continue;

            // Reject if overlapping any already placed eye
            let overlaps = false;
            for (let i = 0; i < placed.length; i++) {
                const o = placed[i];
                const dist = Math.hypot(cx - o.cx, cy - o.cy);
                if (dist < (rx + o.rx) * 0.88) {
                    overlaps = true;
                    break;
                }
            }
            if (overlaps) continue;

            const angle = (Math.random() - 0.5) * 0.96; // ~ -27° to +27°
            placed.push({
                cx, cy, rx, ry,
                angle,
                cosT: Math.cos(-angle),
                sinT: Math.sin(-angle),
                flipLash: Math.random() < 0.5 ? 1 : -1,
                gx: 0, gy: 0,
                ease: 0.1 + Math.random() * 0.08,
                blink: 0,
                blinkPhase: 0,
                nextBlink: performance.now() + 1200 + Math.random() * 5500
            });
        }

        eyes = placed;
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = window.innerWidth;
        h = window.innerHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        layoutEyes();
    }

    resize();
    window.addEventListener('resize', resize);

    window.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        trail.push({ x: mouseX, y: mouseY, life: 1 });
        if (trail.length > 12) trail.shift();
    });

    window.addEventListener('touchmove', (e) => {
        if (e.touches.length === 1) {
            mouseX = e.touches[0].clientX;
            mouseY = e.touches[0].clientY;
        }
    }, { passive: true });

    function triggerBlinkAll(clientX, clientY) {
        if (typeof clientX === 'number' && typeof clientY === 'number') {
            ripples.push({ x: clientX, y: clientY, r: 0, strength: 1 });
            if (ripples.length > 4) ripples.shift();
        }
        if (prefersReduced) return;
        eyes.forEach((eye) => {
            setTimeout(() => {
                if (eye.blinkPhase === 0) eye.blinkPhase = 0.001;
            }, Math.random() * 180);
        });
    }

    // Subtle interactive ASCII field behind the eyes (sparing eye sockets for crispness)
    function drawBackdrop(baseRgb, accentRgb, isInv) {
        smoothMx += (mouseX - smoothMx) * 0.1;
        smoothMy += (mouseY - smoothMy) * 0.1;

        for (let i = ripples.length - 1; i >= 0; i--) {
            ripples[i].r += 11;
            ripples[i].strength *= 0.945;
            if (ripples[i].strength < 0.04) ripples.splice(i, 1);
        }

        const stepX = 22;
        const stepY = 24;
        const bgGlyphs = ['·', '.', ':', '+'];
        ctx.font = '10px "IBM Plex Mono", monospace';

        for (let y = 10; y < h; y += stepY) {
            for (let x = 10; x < w; x += stepX) {
                // Keep eye sockets clean so the eyes pop clearly above the backdrop
                let insideEye = false;
                for (let e = 0; e < eyes.length; e++) {
                    const eye = eyes[e];
                    if (Math.hypot(x - eye.cx, y - eye.cy) < eye.rx * 1.05) {
                        insideEye = true;
                        break;
                    }
                }
                if (insideEye) continue;

                const wave = Math.sin(x * 0.009 + t) * Math.cos(y * 0.009 - t * 0.7) * 0.5 + 0.5;
                const dCursor = Math.hypot(x - smoothMx, y - smoothMy);
                const cursorBoost = dCursor < 180 ? (1 - dCursor / 180) * 0.85 : 0;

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
                const useAccent = rippleBoost > 0.24;
                ctx.fillStyle = `rgba(${useAccent ? accentRgb : baseRgb}, ${alpha.toFixed(2)})`;
                ctx.fillText(ch, x, y);
            }
        }
    }

    function drawEye(eye, now, baseRgb, accentRgb, isInv) {
        // Transform cursor vector into THIS eye's tilted local coordinate space
        const rawDx = mouseX - eye.cx;
        const rawDy = mouseY - eye.cy;
        const localDx = rawDx * eye.cosT - rawDy * eye.sinT;
        const localDy = rawDx * eye.sinT + rawDy * eye.cosT;
        const distMouse = Math.hypot(localDx, localDy) || 1;
        const reach = Math.min(1, distMouse / 220);

        const targetGx = (localDx / distMouse) * reach * 0.34;
        const targetGy = (localDy / distMouse) * reach * 0.24;

        eye.gx += (targetGx - eye.gx) * eye.ease;
        eye.gy += (targetGy - eye.gy) * eye.ease;

        // Autonomous staggered blinking
        if (eye.blinkPhase > 0) {
            eye.blinkPhase += 0.13;
            eye.blink = Math.sin(Math.min(1, eye.blinkPhase) * Math.PI);
            if (eye.blinkPhase >= 1) {
                eye.blinkPhase = 0;
                eye.blink = 0;
                eye.nextBlink = now + 2600 + Math.random() * 5200;
            }
        } else if (!prefersReduced && now > eye.nextBlink) {
            eye.blinkPhase = 0.001;
        }

        const open = Math.max(0.05, 1 - eye.blink * 0.95);
        const bound = eye.rx * 1.32;
        const startCol = Math.max(0, Math.floor((eye.cx - bound) / cellW));
        const endCol = Math.min(Math.ceil(w / cellW), Math.ceil((eye.cx + bound) / cellW));
        const startRow = Math.max(0, Math.floor((eye.cy - bound) / cellH));
        const endRow = Math.min(Math.ceil(h / cellH), Math.ceil((eye.cy + bound) / cellH));

        const irisR = 0.48;
        const pupilR = 0.22;

        for (let row = startRow; row <= endRow; row++) {
            const dy = row * cellH + cellH * 0.5 - eye.cy;

            for (let col = startCol; col <= endCol; col++) {
                const dx = col * cellW + cellW * 0.5 - eye.cx;

                // Rotate pixel into eye's tilted local space
                const rxLocal = dx * eye.cosT - dy * eye.sinT;
                const ryLocal = dx * eye.sinT + dy * eye.cosT;

                const nx = rxLocal / eye.rx;
                const ny = ryLocal / eye.ry;
                const ax = Math.abs(nx);

                if (ax > 1.25 || Math.abs(ny) > 1.45) continue;

                const u = Math.min(1, ax);
                const arch = Math.pow(Math.max(0, 1 - u * u), 0.78);
                const topLid = -arch * 0.86 * open;
                const botLid = arch * 0.72 * open;

                let lum = 0;
                let useAccent = false;

                if (ax < 0.96 && ny > topLid && ny < botLid) {
                    const ix = (nx - eye.gx) * 1.65;
                    const iy = (ny - eye.gy) * 0.95;
                    const dist = Math.hypot(ix, iy);

                    if (dist < pupilR) {
                        const glint = Math.hypot(ix + 0.08, iy + 0.08);
                        lum = glint < 0.07 ? 0.94 : 0.0;
                    } else if (dist < irisR) {
                        const tRing = (dist - pupilR) / (irisR - pupilR);
                        const angle = Math.atan2(iy, ix);
                        const radial = Math.sin(angle * 14) * 0.09;
                        const upperBoost = Math.max(0, -iy) * 0.22;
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

                    if (ax <= 1.04 && distTop < 0.56) {
                        lum = Math.exp(-Math.pow(distTop * 4.4, 1.6)) * (1 - ax * 0.45) * 0.96;
                    } else if (ax <= 1.0 && distBot < 0.48) {
                        lum = Math.exp(-Math.pow(distBot * 4.8, 1.5)) * (1 - ax * 0.5) * 0.62;
                    } else if (lashSide < -0.9 && lashSide > -1.22 && ny > -0.15 && ny < 0.45) {
                        const wisp = Math.sin((ny + lashSide * 0.6) * 18);
                        if (wisp > 0.45) lum = (1.22 + lashSide) * 1.1;
                    }
                }

                if (lum < 0.09) continue;
                const idx = Math.max(1, Math.min(ramp.length - 1, Math.floor(lum * ramp.length)));
                const ch = ramp[idx];
                const alpha = Math.min(0.92, (isInv ? 0.25 : 0.28) + lum * (isInv ? 0.6 : 0.66));
                ctx.fillStyle = `rgba(${useAccent ? accentRgb : baseRgb}, ${alpha.toFixed(2)})`;
                ctx.fillText(ch, col * cellW, row * cellH);
            }
        }
    }

    // Alternate full-viewport ASCII shaders: 'topo', 'rain', 'orbit'
    function drawShaderField(baseRgb, accentRgb, isInv) {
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

        const stepX = 14;
        const stepY = 18;
        const glyphs = ' .·:-=+*#%@';
        const aspect = w / Math.max(1, h);
        const mxN = smoothMx / Math.max(1, w);
        const myN = smoothMy / Math.max(1, h);
        const cols = Math.ceil(w / stepX);
        ctx.font = '11px "IBM Plex Mono", monospace';

        for (let y = 0; y < h; y += stepY) {
            const ny = y / Math.max(1, h);
            for (let x = 0; x < w; x += stepX) {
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

                const energy = Math.min(0.99, v * 0.82 + boost * 0.6 + rippleHit * 0.85);
                const idx = Math.floor(energy * glyphs.length);
                const ch = glyphs[idx];
                if (ch === ' ') continue;

                const alpha = Math.min(0.62, (isInv ? 0.08 : 0.09) + energy * 0.28 + rippleHit * 0.24);
                const useAccent = rippleHit > 0.25;
                ctx.fillStyle = `rgba(${useAccent ? accentRgb : baseRgb}, ${alpha.toFixed(2)})`;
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

        const baseRgb = isInv ? '17, 17, 16' : '238, 238, 236';
        const accentRgb = customAccentRgb || (isInv ? '200, 68, 38' : '232, 93, 63');

        if (bgStyle === 'eyes') {
            drawBackdrop(baseRgb, accentRgb, isInv);
            ctx.font = '8.5px "IBM Plex Mono", monospace';
            for (let i = 0; i < eyes.length; i++) {
                drawEye(eyes[i], now, baseRgb, accentRgb, isInv);
            }
        } else {
            drawShaderField(baseRgb, accentRgb, isInv);
        }
    }

    draw();

    if (!prefersReduced) {
        let last = 0;
        function tick(now) {
            if (document.visibilityState === 'visible' && now - last >= 36) {
                last = now;
                t += 0.025;
                draw();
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
        setBgStyle
    };
}
