// ==========================================================================
// IN-FRAME RESUME VIEWER (DESKTOP PDF + MOBILE/TOGGLEABLE STRUCTURED VIEW)
// Reuses the monochrome slide-over drawer system with zero external libraries.
// ==========================================================================

import { CONFIG } from './config.js?v=18';

const USER = CONFIG?.githubUser || 'Dustless-web';
const EMAIL = CONFIG?.email || 'avinashsangisetti@gmail.com';
const PHONE = CONFIG?.phone || '+91 7795150609';
const RESUME_URL = CONFIG?.resumeUrl || 'resume.pdf?v=2';
const CONTACT_ENDPOINT = CONFIG?.contactEndpoint || null;

const STRUCTURED_RESUME_HTML = `
    <div class="res-doc">
        <div class="res-head">
            <div>
                <h3>Avinash Sangisetti</h3>
                <p class="mono muted">Bengaluru, KA · ${PHONE} · <a href="mailto:${EMAIL}">${EMAIL}</a> · <a href="https://github.com/${USER}" target="_blank" rel="noopener noreferrer">GitHub ↗</a></p>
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
    let pdfBuilt = false;

    function buildPdfMarkup() {
        return `
            <object class="resume-frame" data="${RESUME_URL}#view=FitH" type="application/pdf" aria-label="Avinash Sangisetti Resume PDF">
                <div class="resume-fallback mono">
                    <p>Inline PDF preview isn't supported in this browser.</p>
                    <div class="resume-fallback-actions">
                        <button type="button" id="resume-fallback-structured">[view structured resume]</button>
                        <a href="${RESUME_URL}" target="_blank" rel="noopener noreferrer">[open pdf ↗]</a>
                        <a href="${RESUME_URL}" download="Avinash_Sangisetti_Resume.pdf">[download ↓]</a>
                    </div>
                </div>
            </object>
        `;
    }

    function renderMode(mode) {
        currentMode = mode;
        if (mode === 'pdf') {
            modeBtn.textContent = '[structured]';
            if (!pdfBuilt) {
                bodyEl.insertAdjacentHTML('afterbegin', buildPdfMarkup());
                bodyEl.querySelector('#resume-fallback-structured')?.addEventListener('click', () => renderMode('structured'));
                pdfBuilt = true;
            }
            const frame = bodyEl.querySelector('.resume-frame');
            const doc = bodyEl.querySelector('.res-doc');
            if (frame) frame.hidden = false;
            if (doc) doc.hidden = true;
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
            const supportsInlinePdf = window.innerWidth > 860 && navigator.pdfViewerEnabled !== false;
            renderMode(supportsInlinePdf ? 'pdf' : 'structured');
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

export function createContactDrawer({ onCopy, onToast, onOpen, onClose } = {}) {
    const drawer = document.createElement('div');
    drawer.className = 'readme-drawer';
    drawer.id = 'contact-drawer';
    drawer.setAttribute('aria-hidden', 'true');
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', 'Contact Avinash Sangisetti');
    drawer.innerHTML = `
        <div class="readme-backdrop" data-close-contact></div>
        <div class="readme-panel contact-panel">
            <div class="readme-top mono">
                <span class="drawer-title">contact // direct line</span>
                <div class="readme-top-actions">
                    <button type="button" data-close-contact>[close · esc]</button>
                </div>
            </div>
            <div class="contact-body">
                <div class="contact-channels mono">
                    <div class="ch-row">
                        <span class="muted">email</span>
                        <div class="ch-val">
                            <a href="mailto:${EMAIL}">${EMAIL}</a>
                            <button type="button" id="cd-copy-email">[copy]</button>
                        </div>
                    </div>
                    <div class="ch-row">
                        <span class="muted">phone</span>
                        <a href="tel:+917795150609">${PHONE}</a>
                    </div>
                    <div class="ch-row">
                        <span class="muted">links</span>
                        <div class="ch-val">
                            <a href="https://linkedin.com/in/avinashsangisetti" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
                            <a href="https://github.com/Dustless-web" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
                        </div>
                    </div>
                </div>

                <form class="contact-form" id="contact-form" novalidate>
                    <div class="cf-group">
                        <span class="cf-label mono muted">TOPIC</span>
                        <div class="topic-chips mono" id="topic-chips">
                            <button type="button" class="topic-chip active" data-topic="Hiring / Role">Hiring / Role</button>
                            <button type="button" class="topic-chip" data-topic="Project">Project</button>
                            <button type="button" class="topic-chip" data-topic="Collaboration">Collaboration</button>
                            <button type="button" class="topic-chip" data-topic="Say hi">Say hi</button>
                        </div>
                    </div>

                    <div class="cf-row-2">
                        <label class="cf-group">
                            <span class="cf-label mono muted">YOUR NAME</span>
                            <input type="text" id="cf-name" name="name" placeholder="Jane Doe" autocomplete="name" required>
                        </label>
                        <label class="cf-group">
                            <span class="cf-label mono muted">YOUR EMAIL</span>
                            <input type="email" id="cf-email" name="email" placeholder="jane@company.com" autocomplete="email" required>
                        </label>
                    </div>

                    <label class="cf-group">
                        <span class="cf-label mono muted">MESSAGE</span>
                        <textarea id="cf-msg" name="message" rows="5" placeholder="Role details, project idea, or quick hello..." required></textarea>
                    </label>

                    <div class="cf-actions mono">
                        <button type="submit" class="cf-submit" id="cf-submit">[send via email ↗]</button>
                        <button type="button" class="cf-copy" id="cf-copy">[copy message]</button>
                    </div>
                    <p class="cf-note mono muted" id="cf-note">Opens your email client pre-filled — or copy the message with one click.</p>
                </form>
            </div>
        </div>
    `;
    document.body.appendChild(drawer);

    const form = drawer.querySelector('#contact-form');
    const nameIn = drawer.querySelector('#cf-name');
    const emailIn = drawer.querySelector('#cf-email');
    const msgIn = drawer.querySelector('#cf-msg');
    const noteEl = drawer.querySelector('#cf-note');
    const chips = Array.from(drawer.querySelectorAll('.topic-chip'));
    let activeTopic = 'Hiring / Role';

    chips.forEach((chip) => {
        chip.addEventListener('click', () => {
            activeTopic = chip.dataset.topic;
            chips.forEach((c) => c.classList.toggle('active', c === chip));
        });
    });

    drawer.querySelector('#cd-copy-email')?.addEventListener('click', () => {
        onCopy?.(EMAIL);
    });

    function buildPayload() {
        const name = nameIn.value.trim();
        const from = emailIn.value.trim();
        const message = msgIn.value.trim();
        const subject = `[${activeTopic}] from ${name || 'Portfolio visitor'}`;
        const body = [
            message || '(No message written yet)',
            '',
            '—',
            name ? `Name: ${name}` : null,
            from ? `Reply-to: ${from}` : null,
            `Via: avinashs.vercel.app`
        ].filter((line) => line !== null).join('\n');
        return { name, from, message, subject, body };
    }

    drawer.querySelector('#cf-copy')?.addEventListener('click', () => {
        const { subject, body } = buildPayload();
        const formatted = `To: ${EMAIL}\nSubject: ${subject}\n\n${body}`;
        onCopy?.(formatted, 'copied message + email');
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const { name, from, message, subject, body } = buildPayload();
        if (!message) {
            msgIn.focus();
            onToast?.('write a quick message first');
            return;
        }

        if (CONTACT_ENDPOINT) {
            noteEl.textContent = 'sending...';
            try {
                const res = await fetch(CONTACT_ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                    body: JSON.stringify({ topic: activeTopic, name, email: from, message })
                });
                if (!res.ok) throw new Error('Request failed');
                form.reset();
                noteEl.textContent = 'sent — thank you.';
                onToast?.('message sent');
                return;
            } catch (_) {
                noteEl.textContent = 'network send failed — opening email client instead.';
            }
        }

        const mailto = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        window.location.href = mailto;
        onToast?.('opening email client...');
    });

    function close() {
        if (!drawer.classList.contains('open')) return;
        drawer.classList.remove('open');
        drawer.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        onClose?.();
    }

    function open() {
        drawer.classList.add('open');
        drawer.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        onOpen?.();
        setTimeout(() => nameIn.focus(), 220);
    }

    drawer.querySelectorAll('[data-close-contact]').forEach((el) => el.addEventListener('click', close));

    return {
        open,
        close,
        isOpen: () => drawer.classList.contains('open')
    };
}
