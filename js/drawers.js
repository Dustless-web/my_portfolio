// ==========================================================================
// IN-FRAME RESUME VIEWER (DESKTOP PDF + MOBILE/TOGGLEABLE STRUCTURED VIEW)
// Reuses the monochrome slide-over drawer system with zero external libraries.
// ==========================================================================

import { CONFIG } from './config.js?v=13';

const EMAIL = CONFIG?.email || 'avinashsangisetti@gmail.com';
const PHONE = CONFIG?.phone || '+91 7795150609';
const RESUME_URL = CONFIG?.resumeUrl || 'resume.pdf?v=2';

const STRUCTURED_RESUME_HTML = `
    <div class="res-doc">
        <div class="res-head">
            <div>
                <h3>Avinash Sangisetti</h3>
                <p class="mono muted">Bengaluru, KA · ${PHONE} · ${EMAIL}</p>
            </div>
            <a class="res-dl-btn mono" href="${RESUME_URL}" download="Avinash_Sangisetti_Resume.pdf">[download pdf ↓]</a>
        </div>

        <section class="res-sec">
            <h4 class="mono muted">EDUCATION</h4>
            <div class="res-row-head">
                <strong>KS Institute of Technology</strong>
                <span class="mono muted">Sep 2023 — Present</span>
            </div>
            <p class="muted">Bachelor of Engineering in Computer Science · CGPA: 7.06/10 · Bengaluru, KA</p>
        </section>

        <section class="res-sec">
            <h4 class="mono muted">SKILLS</h4>
            <dl class="res-skills">
                <div><dt class="mono muted">Languages</dt><dd>Python, Java, Kotlin, JavaScript, SQL</dd></div>
                <div><dt class="mono muted">AI / ML</dt><dd>Machine Learning, NLP, LLMs, XGBoost, Scikit-learn</dd></div>
                <div><dt class="mono muted">Frameworks</dt><dd>FastAPI, Flask, React, Jetpack Compose, SQLite, MySQL, Git, GitHub</dd></div>
                <div><dt class="mono muted">Coursework</dt><dd>Data Structures, Algorithms, DBMS, OOP, Operating Systems</dd></div>
            </dl>
        </section>

        <section class="res-sec">
            <h4 class="mono muted">PROJECTS</h4>

            <article class="res-proj">
                <div class="res-row-head">
                    <strong>Basanti — AI-Driven Zero-UI Inventory &amp; Assistant</strong>
                    <a class="mono muted" href="https://github.com/Dustless-web/Basanti" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
                </div>
                <p class="mono muted res-tech">Python · FastAPI · SQLite · Tailwind CSS · Chart.js · Telegram Bot · LLMs</p>
                <ul>
                    <li>Built a zero-UI inventory assistant for Kirana stores enabling sales, restocking, and analytics through Telegram and voice commands.</li>
                    <li>Designed an AI intent router converting natural language into validated JSON intents with proactive restocking recommendations.</li>
                    <li>Engineered an event-driven FastAPI webhook pipeline with background tasks, SQLite, real-time analytics, and automated PDF exports.</li>
                </ul>
            </article>

            <article class="res-proj">
                <div class="res-row-head">
                    <strong>ResQ — Edge AI Mesh Networking for Disaster Triage</strong>
                    <a class="mono muted" href="https://github.com/Dustless-web/ResQ" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
                </div>
                <p class="mono muted res-tech">Kotlin · Wi-Fi Direct · BLE · Python · XGBoost · Flask · WebSockets · SQLite/MySQL</p>
                <ul>
                    <li>Developed a decentralized disaster-response system turning Android smartphones into self-forming mesh nodes via Wi-Fi Direct and BLE.</li>
                    <li>Implemented edge-based NLP triage classifying distress messages into Medical, Water, Resources, and General Help priorities.</li>
                    <li>Designed an AI routing protocol using battery, RAM, CPU, mobility, and signal strength with XGBoost for lightweight edge inference.</li>
                </ul>
            </article>

            <article class="res-proj">
                <div class="res-row-head">
                    <strong>SGuardian — Android Fall Detection &amp; Emergency Alert System</strong>
                    <a class="mono muted" href="https://github.com/Dustless-web/SGuardian" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
                </div>
                <p class="mono muted res-tech">Kotlin · Jetpack Compose · Room · Foreground Service · SMS API · Location API</p>
                <ul>
                    <li>Built an Android safety application monitoring accelerometer data via a foreground service for on-device fall detection.</li>
                    <li>Implemented SVM-based fall detection with a dual-state detection machine, configurable sensitivity, and emergency overlays.</li>
                    <li>Built automated SMS emergency alerts with real-time GPS location, Room persistence, and battery-conscious monitoring.</li>
                </ul>
            </article>
        </section>

        <section class="res-sec">
            <h4 class="mono muted">CERTIFICATIONS</h4>
            <ul class="res-certs">
                <li><strong>Applied AI Fundamentals</strong> — OpenAI Academy</li>
                <li><strong>AWS Skill Builder Certificate</strong> — Amazon Web Services</li>
            </ul>
        </section>
    </div>
`;

export function createResumeDrawer({ onOpen, onClose } = {}) {
    const drawer = document.createElement('div');
    drawer.className = 'readme-drawer';
    drawer.id = 'resume-drawer';
    drawer.setAttribute('aria-hidden', 'true');
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', 'Resume viewer');
    drawer.innerHTML = `
        <div class="readme-backdrop" data-close-resume></div>
        <div class="readme-panel resume-panel">
            <div class="readme-top mono">
                <span class="drawer-title">resume.pdf</span>
                <div class="readme-top-actions">
                    <button type="button" id="resume-mode-btn">[structured]</button>
                    <a href="${RESUME_URL}" download="Avinash_Sangisetti_Resume.pdf">[download ↓]</a>
                    <a href="${RESUME_URL}" target="_blank" rel="noopener noreferrer">[pdf ↗]</a>
                    <button type="button" data-close-resume>[close · esc]</button>
                </div>
            </div>
            <div class="resume-body" id="resume-body"></div>
        </div>
    `;
    document.body.appendChild(drawer);

    const bodyEl = drawer.querySelector('#resume-body');
    const modeBtn = drawer.querySelector('#resume-mode-btn');
    let currentMode = null; // 'pdf' | 'structured'
    let iframeBuilt = false;

    function renderMode(mode) {
        currentMode = mode;
        if (mode === 'pdf') {
            modeBtn.textContent = '[structured]';
            if (!iframeBuilt) {
                bodyEl.innerHTML = `<iframe class="resume-frame" src="${RESUME_URL}#toolbar=0&view=FitH" title="Avinash Sangisetti Resume PDF" loading="lazy"></iframe>`;
                iframeBuilt = true;
            } else {
                const frame = bodyEl.querySelector('.resume-frame');
                const doc = bodyEl.querySelector('.res-doc');
                if (frame) frame.hidden = false;
                if (doc) doc.hidden = true;
            }
        } else {
            modeBtn.textContent = '[pdf view]';
            const frame = bodyEl.querySelector('.resume-frame');
            if (frame) frame.hidden = true;
            let doc = bodyEl.querySelector('.res-doc');
            if (!doc) {
                bodyEl.insertAdjacentHTML('beforeend', STRUCTURED_RESUME_HTML);
            } else {
                doc.hidden = false;
            }
        }
    }

    modeBtn.addEventListener('click', () => {
        renderMode(currentMode === 'pdf' ? 'structured' : 'pdf');
    });

    function close() {
        if (!drawer.classList.contains('open')) return;
        drawer.classList.remove('open');
        drawer.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        onClose?.();
    }

    function open() {
        if (!currentMode) {
            // Mobile browsers often clip embedded PDF iframes; default mobile to crisp structured view
            renderMode(window.innerWidth <= 860 ? 'structured' : 'pdf');
        }
        drawer.classList.add('open');
        drawer.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        onOpen?.();
    }

    drawer.querySelectorAll('[data-close-resume]').forEach((el) => el.addEventListener('click', close));

    return {
        open,
        close,
        isOpen: () => drawer.classList.contains('open')
    };
}
