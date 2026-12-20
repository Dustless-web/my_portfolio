// ==========================================================================
// LIVE GITHUB INTEGRATION: PINNED, ALL REPOS, CONTRIBUTIONS & ACTIVITY FEED
// ==========================================================================

import { CONFIG, OFFLINE_FALLBACK_REPOS } from './config.js';
import { escapeHtml, relativeTime, fetchJson, readCache, writeCache, isCacheFresh } from './utils.js';

const USER = CONFIG.githubUser;
const repoHomepageMap = new Map();
const homepageListeners = [];

function normalizeHomepage(url) {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed) return '';
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function cleanDesc(desc) {
    return String(desc || 'Repository on GitHub.').replace(/\bAdivisor\b/g, 'Advisor');
}

function registerHomepages(repos) {
    let changed = false;
    (repos || []).forEach((r) => {
        const hp = normalizeHomepage(r.homepage);
        if (r.name && hp && repoHomepageMap.get(r.name.toLowerCase()) !== hp) {
            repoHomepageMap.set(r.name.toLowerCase(), hp);
            changed = true;
        }
    });
    if (changed) homepageListeners.forEach((fn) => fn());
}

export function initPinnedProjects({ listEl, statusEl, labelEl, roleEl, onSelect, onOpenReadme }) {
    if (!listEl) return;
    let repos = [];
    let activeIdx = 0;
    const langMemory = new Map();

    async function fetchRepoLanguages(repo) {
        if (langMemory.has(repo.name)) return langMemory.get(repo.name);
        const cacheKey = `gh_langs_${USER}_${repo.name}`;
        const cached = readCache(cacheKey);
        if (cached?.data) {
            langMemory.set(repo.name, cached.data);
            if (isCacheFresh(cached)) return cached.data;
        }
        try {
            const data = await fetchJson(`https://api.github.com/repos/${USER}/${encodeURIComponent(repo.name)}/languages`);
            langMemory.set(repo.name, data);
            writeCache(cacheKey, data);
            return data;
        } catch (_) {
            return cached?.data || null;
        }
    }

    function select(idx) {
        const repo = repos[idx];
        if (!repo) return;
        activeIdx = idx;
        listEl.querySelectorAll('.work-row').forEach((r, i) => r.classList.toggle('active', i === idx));
        const num = String(idx + 1).padStart(2, '0');
        if (labelEl) labelEl.textContent = `${num} // ${repo.name.toUpperCase()}`;
        if (roleEl) roleEl.textContent = (repo.language || 'REPO').toUpperCase();

        onSelect?.(repo, langMemory.get(repo.name) || null);
        fetchRepoLanguages(repo).then((langs) => {
            if (repos[idx] === repo && langs) onSelect?.(repo, langs);
        });
    }

    function render(items, statusText) {
        repos = items;
        if (statusEl) statusEl.textContent = statusText;

        listEl.innerHTML = items.map((repo, idx) => {
            const num = String(idx + 1).padStart(2, '0');
            const url = repo.url || `https://github.com/${USER}/${encodeURIComponent(repo.name)}`;
            const liveUrl = normalizeHomepage(repo.homepage) || repoHomepageMap.get(String(repo.name || '').toLowerCase()) || '';
            const desc = cleanDesc(repo.description);
            const lang = repo.language || 'Code';
            const stars = Number(repo.stars || 0);
            const forks = Number(repo.forks || 0);

            return `
                <article class="work-row ${idx === activeIdx ? 'active' : ''}" data-id="${idx}" tabindex="0" role="button">
                    <div class="wr-top">
                        <span class="mono muted">${num}</span>
                        <h3>${escapeHtml(repo.name)}</h3>
                        <span class="mono muted">★ ${stars}</span>
                    </div>
                    <p class="wr-desc">${escapeHtml(desc)}</p>
                    <div class="wr-foot mono">
                        <span>${escapeHtml(lang)}${forks ? ` · forks: ${forks}` : ''}</span>
                        <div class="wr-links">
                            ${liveUrl ? `<a href="${escapeHtml(liveUrl)}" class="live-link" target="_blank" rel="noopener noreferrer">[live ↗]</a>` : ''}
                            <button type="button" class="readme-trigger" data-readme="${escapeHtml(repo.name)}" data-url="${escapeHtml(url)}">[readme]</button>
                            <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
                        </div>
                    </div>
                </article>
            `;
        }).join('');

        listEl.querySelectorAll('.work-row').forEach(row => {
            const idx = parseInt(row.dataset.id, 10);
            row.addEventListener('mouseenter', () => select(idx));
            row.addEventListener('focus', () => select(idx));
            row.addEventListener('click', (e) => {
                if (e.target.closest('a')) return;
                select(idx);
                if (e.target.closest('.readme-trigger')) {
                    const r = repos[idx];
                    if (r) onOpenReadme?.(r.name, r.url);
                }
            });
            row.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    const r = repos[idx];
                    select(idx);
                    if (r) onOpenReadme?.(r.name, r.url);
                }
            });
        });

        select(Math.min(activeIdx, Math.max(0, items.length - 1)));
    }

    homepageListeners.push(() => {
        if (repos.length) render(repos, statusEl?.textContent || `pinned · ${repos.length} repos`);
    });

    async function load() {
        const cacheKey = `gh_pinned_${USER}`;
        const cached = readCache(cacheKey);
        if (cached?.data?.length) {
            render(cached.data, `pinned · ${cached.data.length} repos`);
            if (isCacheFresh(cached)) return;
        }

        try {
            const data = await fetchJson(`https://pinned.berrysauce.dev/get/${USER}`);
            if (!Array.isArray(data) || !data.length) throw new Error('Empty pinned list');
            const mapped = data.map(r => ({
                name: r.name,
                description: r.description,
                language: r.language,
                stars: r.stars ?? 0,
                forks: r.forks ?? 0,
                url: `https://github.com/${r.author || USER}/${r.name}`
            }));
            writeCache(cacheKey, mapped);
            render(mapped, `pinned · ${mapped.length} repos · live`);
        } catch (_) {
            if (cached?.data?.length) return;
            try {
                const restRepos = await fetchJson(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=6&type=owner`);
                const pick = restRepos.filter(r => !r.fork).slice(0, 4);
                const mapped = (pick.length ? pick : restRepos.slice(0, 4)).map(r => ({
                    name: r.name,
                    description: r.description,
                    language: r.language,
                    homepage: r.homepage,
                    stars: r.stargazers_count,
                    forks: r.forks_count,
                    url: r.html_url
                }));
                writeCache(cacheKey, mapped);
                render(mapped, `latest · github/${USER}`);
            } catch (_) {
                render(OFFLINE_FALLBACK_REPOS, `cached · github/${USER}`);
            }
        }
    }

    load();
}

export function initAllRepositories({ listEl, filtersEl, countEl, onOpenReadme }) {
    if (!listEl) return;
    let allRepos = [];
    let activeLang = 'all';

    function renderList() {
        const filtered = activeLang === 'all'
            ? allRepos
            : allRepos.filter(r => (r.language || 'Other') === activeLang);

        if (countEl) countEl.textContent = `${filtered.length} repositories`;

        listEl.innerHTML = filtered.map(r => {
            const liveUrl = normalizeHomepage(r.homepage);
            return `
            <div class="repo-row mono" data-repo="${escapeHtml(r.name)}" data-url="${escapeHtml(r.html_url)}" tabindex="0" role="button">
                <span class="repo-name">${escapeHtml(r.name)}</span>
                <span class="repo-desc">${escapeHtml(r.description ? cleanDesc(r.description) : '—')}</span>
                <span class="muted">${escapeHtml(r.language || '—')}</span>
                <span class="muted">★ ${r.stargazers_count}</span>
                <span class="repo-links">
                    ${liveUrl ? `<a href="${escapeHtml(liveUrl)}" class="live-link" target="_blank" rel="noopener noreferrer">[live ↗]</a>` : ''}
                    <a href="${escapeHtml(r.html_url)}" target="_blank" rel="noopener noreferrer" class="muted">GitHub ↗</a>
                </span>
            </div>
        `;
        }).join('') || '<div class="feed-row mono muted">No matching repositories.</div>';

        listEl.querySelectorAll('.repo-row').forEach(row => {
            row.addEventListener('click', (e) => {
                if (e.target.closest('a')) return;
                onOpenReadme?.(row.dataset.repo, row.dataset.url);
            });
            row.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenReadme?.(row.dataset.repo, row.dataset.url);
                }
            });
        });
    }

    function renderFilters() {
        if (!filtersEl) return;
        const langs = ['all', ...Array.from(new Set(allRepos.map(r => r.language || 'Other')))];
        filtersEl.innerHTML = langs.map(l => `
            <button type="button" class="filter-tab mono ${l === activeLang ? 'active' : ''}" data-lang="${escapeHtml(l)}">
                [${escapeHtml(l.toLowerCase())}]
            </button>
        `).join('');

        filtersEl.querySelectorAll('.filter-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                activeLang = btn.dataset.lang;
                filtersEl.querySelectorAll('.filter-tab').forEach(b => b.classList.toggle('active', b === btn));
                renderList();
            });
        });
    }

    async function load() {
        const cacheKey = `gh_all_repos_${USER}`;
        const cached = readCache(cacheKey);
        if (cached?.data) {
            allRepos = cached.data;
            registerHomepages(allRepos);
            renderFilters();
            renderList();
            if (isCacheFresh(cached)) return;
        }

        try {
            const repos = await fetchJson(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=30&type=owner`);
            allRepos = repos.filter(r => !r.fork);
            registerHomepages(allRepos);
            writeCache(cacheKey, allRepos);
            renderFilters();
            renderList();
        } catch (_) {
            if (!cached) listEl.innerHTML = '<div class="feed-row mono muted">Unable to load repository archive.</div>';
        }
    }

    load();
}

export function initContributions({ gridEl, monthsEl, summaryEl, hoverEl, statsEl, onData }) {
    if (!gridEl && !summaryEl && !onData) return;

    function render(data) {
        const days = data.contributions || [];
        const total = data.total?.lastYear ?? days.reduce((sum, d) => sum + d.count, 0);

        let activeDays = 0;
        let longestStreak = 0;
        let curStreak = 0;
        let peak = { count: 0, date: '' };

        days.forEach(d => {
            if (d.count > 0) {
                activeDays++;
                curStreak++;
                if (curStreak > longestStreak) longestStreak = curStreak;
                if (d.count > peak.count) peak = { count: d.count, date: d.date };
            } else {
                curStreak = 0;
            }
        });

        if (summaryEl) summaryEl.textContent = `${total} contributions in the last 12 months`;
        if (statsEl) {
            statsEl.innerHTML = `
                <span>total <strong>${total}</strong></span>
                <span>streak <strong>${longestStreak}d</strong></span>
                <span>best <strong>${peak.count}</strong></span>
            `;
        }

        onData?.({ days, total, activeDays, longestStreak, peak });

        if (!gridEl) return;

        if (monthsEl) {
            const totalWeeks = Math.ceil(days.length / 7);
            const mFrag = document.createDocumentFragment();
            let lastMonth = -1;
            for (let w = 0; w < totalWeeks; w++) {
                const cell = document.createElement('span');
                const d = days[w * 7];
                if (d) {
                    const m = parseInt(d.date.slice(5, 7), 10) - 1;
                    if (m !== lastMonth && (w === 0 || totalWeeks - w > 2)) {
                        cell.textContent = CONFIG.monthNames[m];
                        lastMonth = m;
                    }
                }
                mFrag.appendChild(cell);
            }
            monthsEl.innerHTML = '';
            monthsEl.appendChild(mFrag);
        }

        const frag = document.createDocumentFragment();
        days.forEach(d => {
            const lvl = Math.max(0, Math.min(4, d.level || 0));
            const span = document.createElement('span');
            span.className = `contrib-cell lv-${lvl}`;
            span.textContent = CONFIG.contribGlyphs[lvl];
            span.dataset.info = `${d.date} — ${d.count} contribution${d.count === 1 ? '' : 's'}`;
            frag.appendChild(span);
        });
        gridEl.innerHTML = '';
        gridEl.appendChild(frag);

        // On narrow screens, start scrolled to the most recent weeks on the right
        const scroller = gridEl.closest('.contrib-scroll');
        if (scroller && scroller.scrollWidth > scroller.clientWidth) {
            scroller.scrollLeft = scroller.scrollWidth;
        }
    }

    function inspectCell(e) {
        const cell = e.target.closest('.contrib-cell');
        if (cell && hoverEl) hoverEl.textContent = cell.dataset.info;
    }

    gridEl?.addEventListener('mouseover', inspectCell);
    gridEl?.addEventListener('click', inspectCell);
    gridEl?.addEventListener('mouseleave', () => {
        if (hoverEl) hoverEl.textContent = 'hover or tap any cell';
    });

    async function load() {
        const cacheKey = `gh_contrib_${USER}`;
        const cached = readCache(cacheKey);
        if (cached?.data) {
            render(cached.data);
            if (isCacheFresh(cached)) return;
        }

        try {
            const data = await fetchJson(`https://github-contributions-api.jogruber.de/v4/${USER}?y=last`);
            writeCache(cacheKey, data);
            render(data);
        } catch (_) {
            if (!cached && summaryEl) summaryEl.textContent = 'contribution graph unavailable';
        }
    }

    load();
}

export function initActivityFeed({ feedEl, titleEl }) {
    if (!feedEl) return;

    function render(payload) {
        if (titleEl) titleEl.textContent = payload.title;
        feedEl.innerHTML = payload.items.slice(0, 4).map(item => `
            <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="feed-row">
                <span class="feed-name">${escapeHtml(item.name)}</span>
                <span class="feed-summary muted">${escapeHtml(item.detail || item.tag)}</span>
                <span class="mono muted feed-time">${escapeHtml(item.time)}</span>
            </a>
        `).join('');
    }

    async function load() {
        const cacheKey = `gh_feed_${USER}`;
        const cached = readCache(cacheKey);
        if (cached?.data) {
            render(cached.data);
            if (isCacheFresh(cached)) return;
        }

        try {
            const events = await fetchJson(`https://api.github.com/users/${USER}/events/public?per_page=8`);
            if (Array.isArray(events) && events.length > 0) {
                const items = events.slice(0, 6).map(ev => {
                    const name = ev.repo?.name?.replace(`${USER}/`, '') || ev.repo?.name || 'repo';
                    const url = `https://github.com/${ev.repo?.name || USER}`;
                    let tag = ev.type.replace('Event', '').toLowerCase();
                    let detail = '';
                    if (ev.type === 'PushEvent') {
                        tag = 'push';
                        detail = ev.payload?.commits?.[0]?.message?.split('\n')[0] || 'commit';
                    } else if (ev.type === 'CreateEvent') {
                        tag = 'create';
                        detail = `${ev.payload?.ref_type || 'repo'} ${ev.payload?.ref || ''}`.trim();
                    } else if (ev.type === 'PullRequestEvent') {
                        tag = 'pr';
                        detail = ev.payload?.pull_request?.title || ev.payload?.action || '';
                    } else if (ev.type === 'WatchEvent') {
                        tag = 'star';
                    }
                    return { tag, name, url, detail, time: relativeTime(ev.created_at) };
                });
                const payload = { title: 'Recent Public Activity', items };
                writeCache(cacheKey, payload);
                render(payload);
                return;
            }

            const repos = await fetchJson(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=6&type=owner`);
            const items = repos.slice(0, 6).map(r => ({
                tag: (r.language || 'repo').toLowerCase(),
                name: r.name,
                url: r.html_url,
                detail: r.description || '',
                time: `pushed ${relativeTime(r.pushed_at)}`
            }));
            const payload = { title: 'Recently Updated Repositories', items };
            writeCache(cacheKey, payload);
            render(payload);
        } catch (_) {
            if (!cached) {
                feedEl.innerHTML = `<div class="feed-row mono"><span class="muted">[info]</span><div>Activity temporarily unavailable.</div><span class="muted">—</span></div>`;
            }
        }
    }

    load();
}
