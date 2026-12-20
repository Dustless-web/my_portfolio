// ==========================================================================
// ENTRYPOINT — CENTERED FRAME ROUTER, AMBIENT ASCII BACKDROP & GITHUB SYNC
// ==========================================================================

import { renderRepoSpecimen, initAmbientAsciiBackground } from './ascii.js?v=14';
import { initPinnedProjects, initAllRepositories, initContributions, initActivityFeed } from './github.js?v=14';
import { createReadmeDrawer } from './readme.js';
import { createResumeDrawer, createContactDrawer } from './drawers.js?v=13';
import { createSoundEngine } from './sound.js?v=14';
import { initAsciiCursor } from './cursor.js?v=13';

const EMAIL = 'avinashsangisetti@gmail.com';
const VIEWS = ['overview', 'projects', 'activity', 'background'];

document.addEventListener('DOMContentLoaded', () => {
    // ----------------------------------------------------------------------
    // 1. CUSTOM ASCII RETICLE CURSOR, AMBIENT BACKDROP, BG SELECTOR & THEME
    // ----------------------------------------------------------------------
    initAsciiCursor();
    const bgAscii = initAmbientAsciiBackground(document.getElementById('bg-ascii'));
    const sound = createSoundEngine(document.getElementById('music-btn'), {
        onPulse: (strength) => bgAscii?.pulseAudio?.(strength)
    });
    const urlParams = new URLSearchParams(window.location.search);
    const invertBtn = document.getElementById('invert-btn');
    const bgBtn = document.getElementById('bg-btn');
    const themeMeta = document.querySelector('meta[name="theme-color"]');

    const BG_STYLES = ['eyes', 'topo', 'rain', 'orbit', 'none'];
    let bgIdx = 0;

    function applyBgStyle(style, save = true) {
        const idx = BG_STYLES.indexOf(style);
        bgIdx = idx >= 0 ? idx : 0;
        const chosen = BG_STYLES[bgIdx];
        bgAscii?.setBgStyle?.(chosen);
        if (bgBtn) bgBtn.textContent = `[bg: ${chosen}]`;
        const mBgVal = document.getElementById('m-bg-val');
        if (mBgVal) mBgVal.textContent = chosen;
        if (save) {
            try { localStorage.setItem('bgStyle', chosen); } catch (_) {}
        }
    }

    function cycleBgStyle() {
        applyBgStyle(BG_STYLES[(bgIdx + 1) % BG_STYLES.length]);
        sound.tick();
    }

    const paramBg = urlParams.get('bg')?.toLowerCase();
    try {
        applyBgStyle((paramBg && BG_STYLES.includes(paramBg)) ? paramBg : (localStorage.getItem('bgStyle') || 'eyes'), false);
    } catch (_) {
        applyBgStyle((paramBg && BG_STYLES.includes(paramBg)) ? paramBg : 'eyes', false);
    }

    bgBtn?.addEventListener('click', cycleBgStyle);

    // Clicking outside the rectangle sends a quiet ASCII ripple across the backdrop
    document.getElementById('viewport')?.addEventListener('click', (e) => {
        if (e.target.closest('#frame')) return;
        bgAscii?.addRipple?.(e.clientX, e.clientY);
        sound.ripple();
    });

    // Subtle monochrome sheen & gentle avatar depth parallax inside the frame
    const frameEl = document.getElementById('frame');
    const avatarEl = document.querySelector('.drawn-avatar');
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (frameEl && !prefersReduced) {
        frameEl.addEventListener('mousemove', (e) => {
            const r = frameEl.getBoundingClientRect();
            const px = e.clientX - r.left;
            const py = e.clientY - r.top;
            frameEl.style.setProperty('--fx', `${px}px`);
            frameEl.style.setProperty('--fy', `${py}px`);

            if (avatarEl) {
                const dx = (px / r.width - 0.5) * 10;
                const dy = (py / r.height - 0.5) * 8;
                avatarEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
            }
        });

        frameEl.addEventListener('mouseleave', () => {
            if (avatarEl) avatarEl.style.transform = 'translate3d(0, 0, 0)';
        });
    }

    // Crisp 150ms ASCII character settle for monospaced labels
    function scrambleLabel(el, finalText) {
        if (!el || prefersReduced) {
            if (el) el.textContent = finalText;
            return;
        }
        const chars = '.:;+*#0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        let step = 0;
        const total = finalText.length;
        const timer = setInterval(() => {
            el.textContent = finalText.split('').map((ch, i) => {
                if (ch === ' ' || ch === '/') return ch;
                if (i < step) return finalText[i];
                return chars[Math.floor(Math.random() * chars.length)];
            }).join('');
            step += 2;
            if (step > total) {
                el.textContent = finalText;
                clearInterval(timer);
            }
        }, 22);
    }

    function syncTheme() {
        const isInv = document.documentElement.classList.contains('inverted');
        invertBtn?.setAttribute('aria-pressed', String(isInv));
        const mInvVal = document.getElementById('m-invert-val');
        if (mInvVal) mInvVal.textContent = isInv ? 'light' : 'dark';
        if (themeMeta) themeMeta.setAttribute('content', isInv ? '#f5f5f2' : '#090909');
        bgAscii?.redraw?.();
    }

    function toggleTheme() {
        const isInv = document.documentElement.classList.toggle('inverted');
        try { localStorage.setItem('theme', isInv ? 'inverted' : 'dark'); } catch (_) {}
        const paramTheme = urlParams.get('theme')?.toLowerCase();
    if (paramTheme === 'light' || paramTheme === 'inverted') document.documentElement.classList.add('inverted');
    else if (paramTheme === 'dark') document.documentElement.classList.remove('inverted');

    syncTheme();
        sound.invert();
    }

    const paramTheme = urlParams.get('theme')?.toLowerCase();
    if (paramTheme === 'light' || paramTheme === 'inverted') document.documentElement.classList.add('inverted');
    else if (paramTheme === 'dark') document.documentElement.classList.remove('inverted');

    syncTheme();
    requestAnimationFrame(() => document.body.classList.add('theme-ready'));
    invertBtn?.addEventListener('click', toggleTheme);

    // ----------------------------------------------------------------------
    // 1B. CUSTOMIZABLE ACCENT COLOR PICKER (PRESETS + FULL COLOR WHEEL)
    // ----------------------------------------------------------------------
    const accentBtn = document.getElementById('accent-btn');
    const accentPopover = document.getElementById('accent-popover');
    const accentCustom = document.getElementById('accent-custom');
    const mAccentCustom = document.getElementById('m-accent-custom');
    const swatches = Array.from(document.querySelectorAll('.swatch[data-color]'));

    function applyAccent(hex, save = true) {
        if (!hex) return;
        document.documentElement.style.setProperty('--accent', hex);
        if (accentCustom) accentCustom.value = hex;
        if (mAccentCustom) mAccentCustom.value = hex;
        swatches.forEach(s => s.classList.toggle('active', s.dataset.color.toLowerCase() === hex.toLowerCase()));
        bgAscii?.setAccent?.(hex);
        if (save) {
            try { localStorage.setItem('accentColor', hex); } catch (_) {}
        }
    }

    const rawParamAccent = urlParams.get('accent')?.replace(/^#/, '');
    const paramAccent = rawParamAccent && /^[0-9a-fA-F]{6}$/.test(rawParamAccent) ? `#${rawParamAccent}` : null;
    try {
        const savedAccent = localStorage.getItem('accentColor');
        applyAccent(paramAccent || savedAccent || '#e85d3f', false);
    } catch (_) {
        applyAccent(paramAccent || '#e85d3f', false);
    }

    function closeAccentPopover() {
        if (!accentPopover || accentPopover.hidden) return;
        accentPopover.hidden = true;
        accentBtn?.setAttribute('aria-expanded', 'false');
    }

    accentBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = accentPopover.hidden;
        accentPopover.hidden = !willOpen;
        accentBtn.setAttribute('aria-expanded', String(willOpen));
        sound.tick();
    });

    swatches.forEach(sw => {
        sw.addEventListener('click', (e) => {
            e.stopPropagation();
            applyAccent(sw.dataset.color);
            sound.tick();
            closeAccentPopover();
        });
    });

    accentCustom?.addEventListener('input', (e) => {
        applyAccent(e.target.value);
    });
    mAccentCustom?.addEventListener('input', (e) => {
        applyAccent(e.target.value);
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.accent-wrap')) closeAccentPopover();
    });

    // ----------------------------------------------------------------------
    // 2. CLIPBOARD COPY & TOAST
    // ----------------------------------------------------------------------
    const toast = document.getElementById('toast');
    let toastTimer = null;

    function showToast(msg) {
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
    }

    function copyText(val, customMsg) {
        const msg = customMsg || `copied: ${val}`;
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(val).then(() => showToast(msg)).catch(() => showToast(val));
        } else {
            showToast(val);
        }
    }

    document.querySelectorAll('[data-copy]').forEach(btn => {
        btn.addEventListener('click', () => copyText(btn.dataset.copy));
    });

    // ----------------------------------------------------------------------
    // 3. LIVE BENGALURU IST CLOCK + HONEST TIME-OF-DAY CONTEXT
    // ----------------------------------------------------------------------
    const clockEls = document.querySelectorAll('[data-blr-clock]');
    if (clockEls.length) {
        function getLocalContext(hour) {
            if (hour >= 6 && hour < 12) return ['☀', 'morning build'];
            if (hour >= 12 && hour < 18) return ['☀', 'building'];
            if (hour >= 18 && hour < 23) return ['☾', 'evening build'];
            if (hour === 23 || hour < 2) return ['☾', 'late build'];
            return ['☾', 'likely offline'];
        }
        function updateClock() {
            try {
                const now = new Date();
                const parts = new Intl.DateTimeFormat('en-IN', {
                    timeZone: 'Asia/Kolkata',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false
                }).formatToParts(now);
                const hh = parts.find(p => p.type === 'hour')?.value || '00';
                const mm = parts.find(p => p.type === 'minute')?.value || '00';
                const [glyph, status] = getLocalContext(parseInt(hh, 10));
                clockEls.forEach(el => { el.textContent = `${glyph} ${hh}:${mm} IST · ${status}`; });
            } catch (_) {
                clockEls.forEach(el => { el.textContent = 'IST'; });
            }
        }
        updateClock();
        setInterval(updateClock, 15000);
    }

    // ----------------------------------------------------------------------
    // 4. SPATIAL 2x2 MAP ROUTER (2D CAMERA PAN, ZOOM-OUT MAP, MINI-MAP)
    // ----------------------------------------------------------------------
    const ROOMS = {
        overview:   { col: 0, row: 0, label: '01 / overview' },
        projects:   { col: 1, row: 0, label: '02 / projects' },
        activity:   { col: 0, row: 1, label: '03 / activity' },
        background: { col: 1, row: 1, label: '04 / background' }
    };

    const stageEl = document.getElementById('stage');
    const worldEl = document.getElementById('spatial-world');
    const mapToggleBtn = document.getElementById('map-toggle');
    const navBtns = Array.from(document.querySelectorAll('.snav-btn[data-view]'));
    const mmDots = Array.from(document.querySelectorAll('.mm-dot[data-dot]'));
    const roomEls = Array.from(document.querySelectorAll('.room[data-room]'));
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenuEl = document.getElementById('mobile-menu');
    const mobileRoomPill = document.getElementById('mobile-room-pill');
    const mobileRoomBtns = Array.from(document.querySelectorAll('.mm-room-btn[data-mobile-view]'));

    let activeView = 'overview';
    let mapOpen = false;
    let mobileMenuOpen = false;

    function setMobileMenu(open) {
        if (!mobileMenuEl || !mobileMenuBtn) return;
        mobileMenuOpen = open;
        mobileMenuEl.classList.toggle('open', open);
        mobileMenuEl.setAttribute('aria-hidden', String(!open));
        mobileMenuBtn.setAttribute('aria-expanded', String(open));
        mobileMenuBtn.textContent = open ? '[close]' : '[menu]';
        frameEl?.classList.toggle('menu-open', open);
    }

    mobileMenuBtn?.addEventListener('click', () => {
        setMobileMenu(!mobileMenuOpen);
        sound.tick();
    });

    document.getElementById('m-bg-btn')?.addEventListener('click', cycleBgStyle);
    document.getElementById('m-invert-btn')?.addEventListener('click', toggleTheme);

    // Blueprint / X-Ray Inspection Mode (zero overhead when off)
    const xrayHudEl = document.getElementById('xray-hud');
    const mXrayVal = document.getElementById('m-xray-val');
    let xrayOn = false;
    let xrayTimer = null;

    function updateXrayHud() {
        if (!xrayOn || !xrayHudEl || !frameEl) return;
        const r = frameEl.getBoundingClientRect();
        const room = ROOMS[activeView] || ROOMS.overview;
        const m = bgAscii?.getMetrics?.() || { paintMs: 0, fps: 0, bgStyle: 'eyes', eyesCount: 0, dpr: 1 };
        const bgInfo = m.bgStyle === 'eyes' ? `eyes(${m.eyesCount})` : m.bgStyle;
        xrayHudEl.textContent =
            `XRAY // ${Math.round(r.width)}×${Math.round(r.height)} · (${room.col},${room.row}) · ${m.paintMs}ms · ~${m.fps}fps · ${bgInfo} · ${m.dpr}x · sw:v14`;
    }

    function setXray(on) {
        xrayOn = Boolean(on);
        document.documentElement.classList.toggle('xray-mode', xrayOn);
        if (mXrayVal) mXrayVal.textContent = xrayOn ? 'on' : 'off';
        if (xrayHudEl) xrayHudEl.setAttribute('aria-hidden', String(!xrayOn));
        clearInterval(xrayTimer);
        if (xrayOn) {
            updateXrayHud();
            xrayTimer = setInterval(updateXrayHud, 450);
            showToast('blueprint x-ray · press [x] or [esc] to exit');
        }
        sound.tick();
    }

    document.getElementById('m-xray-btn')?.addEventListener('click', () => {
        setMobileMenu(false);
        setXray(!xrayOn);
    });

    const mMusicBtn = document.getElementById('m-music-btn');
    const mMusicVal = document.getElementById('m-music-val');
    function syncMobileMusic() {
        const on = document.getElementById('music-btn')?.getAttribute('aria-pressed') === 'true';
        if (mMusicVal) mMusicVal.textContent = on ? 'on' : 'off';
        mMusicBtn?.setAttribute('data-active', String(on));
    }
    mMusicBtn?.addEventListener('click', () => {
        sound.toggle();
        syncMobileMusic();
    });
    document.getElementById('music-btn')?.addEventListener('click', () => setTimeout(syncMobileMusic, 0));

    document.getElementById('mobile-map-btn')?.addEventListener('click', () => {
        setMobileMenu(false);
        setMapOpen(true);
    });

    mobileRoomBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            setMobileMenu(false);
            switchView(btn.dataset.mobileView);
        });
    });

    // Auto-close mobile menu if viewport widens back to desktop
    window.addEventListener('resize', () => {
        if (window.innerWidth > 860 && mobileMenuOpen) setMobileMenu(false);
    });

    function setMapOpen(open) {
        mapOpen = open;
        stageEl?.classList.toggle('map-open', open);
        mapToggleBtn?.setAttribute('aria-pressed', String(open));
        sound.tick();
    }

    function switchView(nextId, updateHash = true) {
        const meta = ROOMS[nextId];
        if (!meta) return;

        if (mapOpen) setMapOpen(false);

        const changed = nextId !== activeView;
        activeView = nextId;

        if (worldEl) {
            worldEl.style.transform = `translate3d(${meta.col * -50}%, ${meta.row * -50}%, 0)`;
        }

        roomEls.forEach(el => {
            const match = el.dataset.room === nextId;
            el.classList.toggle('active', match);
            if (match && nextId === 'activity') {
                const scroller = el.querySelector('.contrib-scroll');
                if (scroller && scroller.scrollWidth > scroller.clientWidth) {
                    scroller.scrollLeft = scroller.scrollWidth;
                }
            }
        });

        navBtns.forEach(btn => {
            const match = btn.dataset.view === nextId;
            btn.classList.toggle('active', match);
            btn.setAttribute('aria-selected', String(match));
        });

        mmDots.forEach(dot => dot.classList.toggle('active', dot.dataset.dot === nextId));
        mobileRoomBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.mobileView === nextId));
        if (mobileRoomPill) mobileRoomPill.textContent = meta.label;

        if (changed) {
            bgAscii?.setMode?.(nextId);
            sound.setView(nextId);
            sound.tab();
            if (nextId === 'projects') ensureProjectsLoaded();
            if (nextId === 'activity') ensureActivityLoaded();
            if (updateHash) history.replaceState(null, '', `#${nextId}`);
            if (xrayOn) updateXrayHud();
        }
    }

    function panGrid(dCol, dRow) {
        const cur = ROOMS[activeView];
        const nextCol = Math.max(0, Math.min(1, cur.col + dCol));
        const nextRow = Math.max(0, Math.min(1, cur.row + dRow));
        const target = Object.keys(ROOMS).find(k => ROOMS[k].col === nextCol && ROOMS[k].row === nextRow);
        if (target && target !== activeView) switchView(target);
    }

    mapToggleBtn?.addEventListener('click', () => setMapOpen(!mapOpen));

    navBtns.forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    roomEls.forEach(room => {
        room.addEventListener('click', (e) => {
            if (!mapOpen) return;
            e.preventDefault();
            e.stopPropagation();
            switchView(room.dataset.room);
        });
    });

    document.querySelectorAll('[data-goto]').forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.goto));
    });

    window.addEventListener('hashchange', () => {
        const h = window.location.hash.replace('#', '').toLowerCase();
        if (ROOMS[h]) switchView(h, false);
        else if (h === 'resume') resumeDrawer.open();
        else if (h === 'contact') contactDrawer.open();
    });

    // Touch swipe on mobile
    let touchStartX = 0, touchStartY = 0, swipeBlocked = false;

    stageEl?.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        swipeBlocked = Boolean(e.target.closest('.contrib-scroll, .monthly-chart, #work-ascii'));
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
    }, { passive: true });

    stageEl?.addEventListener('touchend', (e) => {
        if (swipeBlocked || mapOpen || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            panGrid(dx < 0 ? 1 : -1, 0);
        }
    }, { passive: true });

    // ----------------------------------------------------------------------
    // 5. LIVE README, RESUME & CONTACT DRAWERS + 2D KEYBOARD SHORTCUTS
    // ----------------------------------------------------------------------
    const readmeDrawer = createReadmeDrawer();
    const resumeDrawer = createResumeDrawer({
        onOpen: () => sound.tick()
    });
    const contactDrawer = createContactDrawer({
        onCopy: (val, msg) => copyText(val, msg),
        onToast: (msg) => showToast(msg),
        onOpen: () => sound.tick()
    });

    function anyDrawerOpen() {
        return Boolean(
            document.getElementById('readme-drawer')?.classList.contains('open') ||
            resumeDrawer.isOpen() ||
            contactDrawer.isOpen()
        );
    }

    document.querySelectorAll('[data-open-resume]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (mobileMenuOpen) setMobileMenu(false);
            contactDrawer.close();
            readmeDrawer.close();
            resumeDrawer.open();
        });
    });

    document.querySelectorAll('[data-open-contact]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (mobileMenuOpen) setMobileMenu(false);
            resumeDrawer.close();
            readmeDrawer.close();
            contactDrawer.open();
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            readmeDrawer.close();
            resumeDrawer.close();
            contactDrawer.close();
            closeAccentPopover();
            if (xrayOn) setXray(false);
            if (mobileMenuOpen) setMobileMenu(false);
            if (mapOpen) setMapOpen(false);
            return;
        }
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;

        const drawerOpen = anyDrawerOpen();
        const key = e.key.toLowerCase();

        if (drawerOpen) return;

        if (e.code === 'Space') {
            e.preventDefault();
            setMapOpen(!mapOpen);
        } else if (key === '1') switchView('overview');
        else if (key === '2') switchView('projects');
        else if (key === '3') switchView('activity');
        else if (key === '4') switchView('background');
        else if (e.key === 'ArrowRight') { e.preventDefault(); panGrid(1, 0); }
        else if (e.key === 'ArrowLeft')  { e.preventDefault(); panGrid(-1, 0); }
        else if (e.key === 'ArrowDown')  { e.preventDefault(); panGrid(0, 1); }
        else if (e.key === 'ArrowUp')    { e.preventDefault(); panGrid(0, -1); }
        else if (key === 'b') cycleBgStyle();
        else if (key === 'm') sound.toggle();
        else if (key === 'i') toggleTheme();
        else if (key === 'c') copyText(EMAIL);
        else if (key === 'x') setXray(!xrayOn);
    });

    // ----------------------------------------------------------------------
    // 6. LAZY VIEW-AWARE GITHUB MODULES (FAST FIRST PAINT ON SLOW NETWORKS)
    // ----------------------------------------------------------------------
    const workAsciiEl = document.getElementById('work-ascii');
    const homePulseEl = document.getElementById('home-activity-pulse');
    const saveData = Boolean(navigator.connection?.saveData);
    let currentRepo = null, currentLangs = null;
    let projectsLoaded = false;
    let activityLoaded = false;

    function ensureProjectsLoaded() {
        if (projectsLoaded) return;
        projectsLoaded = true;

        initPinnedProjects({
            listEl: document.getElementById('work-list'),
            statusEl: document.getElementById('pinned-status'),
            labelEl: document.getElementById('stage-label'),
            roleEl: document.getElementById('stage-role'),
            onSelect: (repo, langs) => {
                const changed = currentRepo?.name !== repo.name;
                currentRepo = repo;
                currentLangs = langs;
                if (changed && workAsciiEl) {
                    sound.tick();
                    const stageLbl = document.getElementById('stage-label');
                    if (stageLbl) scrambleLabel(stageLbl, stageLbl.textContent);
                    workAsciiEl.classList.add('swapping');
                    setTimeout(() => {
                        renderRepoSpecimen(workAsciiEl, repo, langs);
                        workAsciiEl.classList.remove('swapping');
                    }, 85);
                } else {
                    renderRepoSpecimen(workAsciiEl, repo, langs);
                }
            },
            onOpenReadme: (name, url) => readmeDrawer.open(name, url)
        });

        initAllRepositories({
            listEl: document.getElementById('repo-archive'),
            filtersEl: document.getElementById('repo-filters'),
            countEl: document.getElementById('repo-count'),
            onOpenReadme: (name, url) => readmeDrawer.open(name, url)
        });
    }

    function ensureActivityLoaded() {
        if (activityLoaded) return;
        activityLoaded = true;
        initActivityFeed({
            feedEl: document.getElementById('activity-feed'),
            titleEl: document.getElementById('feed-title')
        });
    }

    // Defer non-critical GitHub fetches until after first paint
    const scheduleIdle = window.requestIdleCallback || ((fn) => setTimeout(fn, 250));

    scheduleIdle(() => {
        initContributions({
            gridEl: document.getElementById('contrib-grid'),
            monthsEl: document.getElementById('contrib-months'),
            summaryEl: document.getElementById('contrib-summary'),
            hoverEl: document.getElementById('contrib-hover'),
            statsEl: document.getElementById('contrib-stats'),
            onData: ({ total, longestStreak }) => {
                if (homePulseEl) {
                    homePulseEl.textContent = `${total} contributions · ${longestStreak}d streak`;
                }
            }
        });

        // Pre-warm Projects & Activity lazily unless the user is on Data Saver
        if (!saveData) {
            setTimeout(ensureProjectsLoaded, 450);
            setTimeout(ensureActivityLoaded, 900);
        }
    });

    // Respect initial URL hash (#projects, #activity, #background, #resume, #contact)
    const initialHash = window.location.hash.replace('#', '').toLowerCase();
    if (ROOMS[initialHash] && initialHash !== 'overview') {
        switchView(initialHash, false);
    } else if (initialHash === 'resume') {
        setTimeout(() => resumeDrawer.open(), 120);
    } else if (initialHash === 'contact') {
        setTimeout(() => contactDrawer.open(), 120);
    }

    // Register Service Worker for instant repeat loads & offline resilience
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js').catch(() => {});
        });
    }

    window.addEventListener('resize', () => {
        if (currentRepo && workAsciiEl) renderRepoSpecimen(workAsciiEl, currentRepo, currentLangs);
    });
});
