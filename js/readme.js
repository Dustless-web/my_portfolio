// ==========================================================================
// LIVE GITHUB README READER — SWR CACHED + SAFE MINIMAL MARKDOWN RENDERER
// ==========================================================================

import { CONFIG } from './config.js?v=18';
import { escapeHtml, fetchJson, readCache, writeCache, isCacheFresh } from './utils.js';

const USER = CONFIG.githubUser;

function decodeBase64Utf8(b64) {
    const clean = b64.replace(/\s/g, '');
    const bin = atob(clean);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
}

// Lightweight, XSS-safe Markdown -> HTML converter (escapes raw HTML first)
function renderMarkdown(md) {
    const escaped = escapeHtml(md).replace(/\r\n/g, '\n');
    const codeBlocks = [];

    // Extract fenced code blocks first so their contents aren't parsed as markdown
    let text = escaped.replace(/```[\w-]*\n([\s\S]*?)```/g, (_, code) => {
        const token = `@@CODEBLOCK_${codeBlocks.length}@@`;
        codeBlocks.push(`<pre><code>${code.trimEnd()}</code></pre>`);
        return token;
    });

    const lines = text.split('\n');
    const html = [];
    let inList = false;

    function inlineFormat(s) {
        return s
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/\*([^*]+)\*/g, '<em>$1</em>')
            .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1 ↗</a>');
    }

    for (const rawLine of lines) {
        const line = rawLine.trim();

        if (!line) {
            if (inList) { html.push('</ul>'); inList = false; }
            continue;
        }

        if (line.startsWith('@@CODEBLOCK_')) {
            if (inList) { html.push('</ul>'); inList = false; }
            html.push(line);
            continue;
        }

        if (/^#{1,3}\s+/.test(line)) {
            if (inList) { html.push('</ul>'); inList = false; }
            const level = line.match(/^(#{1,3})/)[1].length;
            const content = inlineFormat(line.replace(/^#{1,3}\s+/, ''));
            const tag = level === 1 ? 'h3' : 'h4';
            html.push(`<${tag}>${content}</${tag}>`);
            continue;
        }

        if (/^[-*]\s+/.test(line)) {
            if (!inList) { html.push('<ul>'); inList = true; }
            html.push(`<li>${inlineFormat(line.replace(/^[-*]\s+/, ''))}</li>`);
            continue;
        }

        if (/^---+$/.test(line)) {
            if (inList) { html.push('</ul>'); inList = false; }
            html.push('<hr>');
            continue;
        }

        // Skip raw markdown image badges (including linked badges [![...](...)](...))
        if (/^(\[)?!\[.*\]\(.*\)(\]\(.*\))?$/.test(line)) continue;

        if (inList) { html.push('</ul>'); inList = false; }
        html.push(`<p>${inlineFormat(line)}</p>`);
    }

    if (inList) html.push('</ul>');

    let out = html.join('\n');
    codeBlocks.forEach((block, idx) => {
        out = out.replace(`@@CODEBLOCK_${idx}@@`, block);
    });
    return out;
}

export function createReadmeDrawer() {
    // Inject drawer markup once so every page with projects gets it automatically
    const drawer = document.createElement('div');
    drawer.className = 'readme-drawer';
    drawer.id = 'readme-drawer';
    drawer.setAttribute('aria-hidden', 'true');
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.innerHTML = `
        <div class="readme-backdrop" data-close-readme></div>
        <div class="readme-panel">
            <div class="readme-top mono">
                <span id="readme-repo-name">README.md</span>
                <div class="readme-top-actions">
                    <a href="https://github.com/${USER}" id="readme-gh-link" target="_blank" rel="noopener noreferrer">[github ↗]</a>
                    <button type="button" data-close-readme>[close · esc]</button>
                </div>
            </div>
            <div class="readme-body" id="readme-body"></div>
        </div>
    `;
    document.body.appendChild(drawer);

    const titleEl = drawer.querySelector('#readme-repo-name');
    const linkEl = drawer.querySelector('#readme-gh-link');
    const bodyEl = drawer.querySelector('#readme-body');

    function close() {
        if (!drawer.classList.contains('open')) return;
        drawer.classList.remove('open');
        drawer.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    drawer.querySelectorAll('[data-close-readme]').forEach(el => el.addEventListener('click', close));

    async function open(repoName, repoUrl) {
        titleEl.textContent = `${repoName} / README.md`;
        linkEl.href = repoUrl || `https://github.com/${USER}/${encodeURIComponent(repoName)}`;
        bodyEl.innerHTML = '<p class="mono muted">fetching README.md from github...</p>';

        drawer.classList.add('open');
        drawer.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';

        const cacheKey = `gh_readme_${USER}_${repoName}`;
        const cached = readCache(cacheKey);
        if (cached?.data) {
            bodyEl.innerHTML = renderMarkdown(cached.data);
            if (isCacheFresh(cached)) return;
        }

        try {
            const data = await fetchJson(`https://api.github.com/repos/${USER}/${encodeURIComponent(repoName)}/readme`);
            if (!data?.content) throw new Error('No README content');
            const md = decodeBase64Utf8(data.content);
            writeCache(cacheKey, md);
            bodyEl.innerHTML = renderMarkdown(md);
        } catch (_) {
            if (!cached) {
                bodyEl.innerHTML = `<p class="mono muted">No README.md found for ${escapeHtml(repoName)}.</p><p><a href="${escapeHtml(linkEl.href)}" target="_blank" rel="noopener noreferrer">Open repository on GitHub ↗</a></p>`;
            }
        }
    }

    return { open, close };
}
