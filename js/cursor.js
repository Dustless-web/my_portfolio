// ==========================================================================
// CUSTOM ASCII RETICLE CURSOR (+ -> [ ]) — ZERO IDLE CPU
// RAF wakes on pointer activity and sleeps automatically once settled.
// ==========================================================================

const TARGET_SELECTOR = 'a, button, label.swatch-custom, .work-row, .repo-row, .contrib-cell, .stage.map-open .room';

export function initAsciiCursor() {
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isFinePointer) return;

    const root = document.createElement('div');
    root.id = 'ascii-cursor';
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = `
        <div class="cur-cross" id="cur-cross">
            <span class="ch-h"></span>
            <span class="ch-v"></span>
        </div>
        <div class="cur-brackets" id="cur-brackets">
            <i class="cb tl"></i>
            <i class="cb tr"></i>
            <i class="cb bl"></i>
            <i class="cb br"></i>
        </div>
    `;
    document.body.appendChild(root);
    document.documentElement.classList.add('has-custom-cursor');

    const cross = root.querySelector('#cur-cross');
    const brackets = root.querySelector('#cur-brackets');

    let mx = -100, my = -100;
    let bx = -100, by = -100;
    let bw = 20, bh = 20;
    let targetBx = -100, targetBy = -100;
    let targetBw = 20, targetBh = 20;
    let visible = false;
    let snappedEl = null;
    let rafId = 0;

    function wake() {
        if (!rafId && visible) rafId = requestAnimationFrame(tick);
    }

    function updateSnapBounds() {
        if (!snappedEl || !document.contains(snappedEl)) {
            snappedEl = null;
            return;
        }
        const r = snappedEl.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) {
            snappedEl = null;
            return;
        }
        if (r.width <= 220 && r.height <= 48) {
            const isTab = snappedEl.classList.contains('snav-btn');
            const isBoxed = snappedEl.matches('.map-pill, .tune-btn, .topic-chip, .cf-submit, .cf-copy, .res-dl-btn, .tune-row, .mm-room-btn, .mm-ctrl');
            const padX = isTab ? 10 : isBoxed ? 12 : 14;
            const padY = isTab ? 10 : isBoxed ? 10 : 10;
            targetBx = r.left + r.width / 2;
            targetBy = r.top + r.height / 2 + (isTab ? 1 : 0);
            targetBw = Math.max(r.width + padX, 28);
            targetBh = Math.max(r.height + padY, 26);
        } else {
            targetBx = mx;
            targetBy = my;
            targetBw = 28;
            targetBh = 28;
        }
    }

    window.addEventListener('mousemove', (e) => {
        mx = e.clientX;
        my = e.clientY;
        if (!visible) {
            visible = true;
            bx = mx;
            by = my;
            root.classList.add('visible');
        }
        cross.style.transform = `translate3d(${mx}px, ${my}px, 0)`;

        if (snappedEl) {
            updateSnapBounds();
        } else {
            targetBx = mx;
            targetBy = my;
            targetBw = 20;
            targetBh = 20;
        }
        wake();
    }, { passive: true });

    document.addEventListener('mouseover', (e) => {
        if (e.target.closest('iframe, object, embed, input[type="text"], input[type="email"], textarea')) {
            root.classList.remove('visible', 'hovering');
            snappedEl = null;
            return;
        }
        if (visible) root.classList.add('visible');
        const hit = e.target.closest(TARGET_SELECTOR);
        if (!hit) return;
        snappedEl = hit;
        root.classList.add('hovering');
        updateSnapBounds();
        wake();
    });

    document.addEventListener('mouseout', (e) => {
        const hit = e.target.closest(TARGET_SELECTOR);
        if (!hit) return;
        const next = e.relatedTarget?.closest?.(TARGET_SELECTOR) || null;
        snappedEl = next;
        if (next) {
            updateSnapBounds();
        } else {
            root.classList.remove('hovering');
            targetBx = mx;
            targetBy = my;
            targetBw = 20;
            targetBh = 20;
        }
        wake();
    });

    window.addEventListener('mousedown', () => root.classList.add('pressed'));
    window.addEventListener('mouseup', () => root.classList.remove('pressed'));

    document.addEventListener('mouseleave', () => {
        visible = false;
        snappedEl = null;
        root.classList.remove('visible', 'hovering', 'pressed');
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
    });

    function tick() {
        rafId = 0;
        if (!visible) return;
        if (snappedEl) updateSnapBounds();

        const dx = targetBx - bx;
        const dy = targetBy - by;
        const dw = targetBw - bw;
        const dh = targetBh - bh;

        bx += dx * 0.24;
        by += dy * 0.24;
        bw += dw * 0.24;
        bh += dh * 0.24;

        brackets.style.transform = `translate3d(${(bx - bw / 2).toFixed(1)}px, ${(by - bh / 2).toFixed(1)}px, 0)`;
        brackets.style.width = `${bw.toFixed(1)}px`;
        brackets.style.height = `${bh.toFixed(1)}px`;

        // Stop looping once settled — 0% idle CPU
        if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15 || Math.abs(dw) > 0.15 || Math.abs(dh) > 0.15) {
            rafId = requestAnimationFrame(tick);
        }
    }
}
