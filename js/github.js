// ==========================================================================
// LIVE GITHUB INTEGRATION: PINNED, ALL REPOS, CONTRIBUTIONS & ACTIVITY FEED
// Reconciles pinned & archive star counts via authoritative GitHub REST data,
// supplies curated fallbacks for undocumented repos, and hydrates commit SHAs.
// ==========================================================================

import { CONFIG, OFFLINE_FALLBACK_REPOS, REPO_META_FALLBACKS, SUPPRESSED_LIVE_HOSTS } from './config.js?v=18';
import { escapeHtml, relativeTime, fetchJson, readCache, writeCache, isCacheFresh } from './utils.js';

const USER = CONFIG.githubUser;
const SELF_HOSTS = new Set(['avinashs.vercel.app', location.hostname.toLowerCase()]);

// Shared live repository map populated by GitHub REST API (authoritative stars, forks, homepage)
const liveRepoMap = new Map();
const repoSyncListeners = [];

function normalizeHomepage(url) {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed) return '';
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function resolveLiveLink(repoName, rawUrl) {
    const url = normalizeHomepage(rawUrl);
    if (!url) return { type: 'none', url: '' };
    try {
        const host = new URL(url).hostname.toLowerCase();
        if (SUPPRESSED_LIVE_HOSTS.has(host)) return { type: 'none', url: '' };
        if (String(repoName || '').toLowerCase() === 'my_portfolio' || SELF_HOSTS.has(host)) {
            return { type: 'self', url: '' };
        }
        return { type: 'live', url };
    } catch (_) {
        return { type: 'none', url: '' };
    }
}

function resolveDescription(repoName, rawDesc) {
    const key = String(repoName || '').toLowerCase();
    const fallback = REPO_META_FALLBACKS[key]?.description;
    const cleaned = String(rawDesc || '').trim().replace(/\bAdivisor\b/g, 'Advisor');
    if (!cleaned || /^portfolio website prototype\.?$/i.test(cleaned)) {
        return fallback || 'Repository on GitHub.';
    }
    return cleaned;
}

function resolveLanguage(repoName, rawLang) {
    const key = String(repoName || '').toLowerCase();
    return rawLang || REPO_META_FALLBACKS[key]?.language || 'Code';
}

function registerLiveRepos(repos) {
    let changed = false;
    (repos || []).forEach((r) => {
        if (!r?.name) return;
        const key = r.name.toLowerCase();
        const prev = liveRepoMap.get(key);
        const next = {
            stars: Number(r.stargazers_count ?? 0),
            forks: Number(r.forks_count ?? 0),
            language: r.language || null,
            description: r.description || '',
            homepage: normalizeHomepage(r.homepage)
        };
        if (
            !prev ||
            prev.stars !== next.stars ||
            prev.forks !== next.forks ||
            prev.homepage !== next.homepage ||
            prev.description !== next.description ||
            prev.language !== next.language
        ) {
            liveRepoMap.set(key, next);
            changed = true;
        }
    });
    if (changed) repoSyncListeners.forEach((fn) => fn());
}

// Seed liveRepoMap synchronously from cached REST repos so pinned stars match immediately on first paint
const initialCachedAll = readCache(`gh_all_repos_${USER}`);
if (Array.isArray(initialCachedAll?.data)) {
    registerLiveRepos(initialCachedAll.data);
}

function mergeWithLiveRepo(repo) {
    const live = liveRepoMap.get(String(repo.name || '').toLowerCase());
    if (!live) return repo;
    return {
        ...repo,
        stars: live.stars,
        forks: live.forks,
        language: live.language || repo.language,
        description: live.description || repo.description,
        homepage: live.homepage || repo.homepage
    };
}

export function initPinnedProjects({ listEl, statusEl, labelEl, roleEl, onSelect, onOpenReadme }) {
    if (!listEl) return;
    let baseRepos = [];
    let repos = [];
    let activeIdx = 0;
    let lastStatusText = '';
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
        if (roleEl) roleEl.textContent = resolveLanguage(repo.name, repo.language).toUpperCase();

        onSelect?.(repo, langMemory.get(repo.name) || null);
        fetchRepoLanguages(repo).then((langs) => {
            if (repos[idx]?.name === repo.name && langs) onSelect?.(repos[idx], langs);
        });
    }

    function render(items, statusText) {
        baseRepos = items;
        repos = items.map(mergeWithLiveRepo);
        lastStatusText = statusText;
        if (statusEl) statusEl.textContent = statusText;

        listEl.innerHTML = repos.map((repo, idx) => {
            const num = String(idx + 1).padStart(2, '0');
            const url = repo.url || `https://github.com/${USER}/${encodeURIComponent(repo.name)}`;
            const liveMeta = resolveLiveLink(repo.name, repo.homepage);
            const desc = resolveDescription(repo.name, repo.description);
            const lang = resolveLanguage(repo.name, repo.language);
            const stars = Number(repo.stars || 0);
            const forks = Number(repo.forks || 0);

            const liveBadge =
                liveMeta.type === 'live'
                    ? `<a href="${escapeHtml(liveMeta.url)}" class="live-link" target="_blank" rel="noopener noreferrer">[live ↗]</a>`
                    : liveMeta.type === 'self'
                        ? `<span class="self-badge">[this site]</span>`
                        : '';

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
                            ${liveBadge}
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

        select(Math.min(activeIdx, Math.max(0, repos.length - 1)));
    }

    // Re-sync stars, forks, descriptions & homepages whenever live GitHub REST data arrives
    repoSyncListeners.push(() => {
        if (baseRepos.length) render(baseRepos, lastStatusText || `pinned · ${baseRepos.length} repos`);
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
            : allRepos.filter(r => resolveLanguage(r.name, r.language) === activeLang);

        if (countEl) countEl.textContent = `${filtered.length} repositories`;

        listEl.innerHTML = filtered.map(r => {
            const liveMeta = resolveLiveLink(r.name, r.homepage);
            const lang = resolveLanguage(r.name, r.language);
            const desc = resolveDescription(r.name, r.description);
            const liveBadge =
                liveMeta.type === 'live'
                    ? `<a href="${escapeHtml(liveMeta.url)}" class="live-link" target="_blank" rel="noopener noreferrer">[live ↗]</a>`
                    : liveMeta.type === 'self'
                        ? `<span class="self-badge">[this site]</span>`
                        : '';

            return `
            <div class="repo-row mono" data-repo="${escapeHtml(r.name)}" data-url="${escapeHtml(r.html_url)}" tabindex="0" role="button">
                <span class="repo-name">${escapeHtml(r.name)}</span>
                <span class="repo-desc">${escapeHtml(desc)}</span>
                <span class="repo-lang muted">${escapeHtml(lang)}</span>
                <span class="repo-stars muted">★ ${r.stargazers_count}</span>
                <span class="repo-links">
                    ${liveBadge}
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
        const langs = ['all', ...Array.from(new Set(allRepos.map(r => resolveLanguage(r.name, r.language))))];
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
            registerLiveRepos(allRepos);
            renderFilters();
            renderList();
            if (isCacheFresh(cached)) return;
        }

        try {
            const repos = await fetchJson(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=30&type=owner`);
            allRepos = repos.filter(r => !r.fork);
            registerLiveRepos(allRepos);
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
            let lastLabelWeek = -4;
            for (let w = 0; w < totalWeeks; w++) {
                const cell = document.createElement('span');
                const d = days[w * 7];
                if (d) {
                    const m = parseInt(d.date.slice(5, 7), 10) - 1;
                    // Skip tiny 1-2 week partial-month stub at start so adjacent month labels never collide
                    const nextM = days[(w + 2) * 7] ? parseInt(days[(w + 2) * 7].date.slice(5, 7), 10) - 1 : m;
                    const skipLeadingStub = w === 0 && nextM !== m;
                    if (m !== lastMonth && !skipLeadingStub && (w - lastLabelWeek >= 3) && (totalWeeks - w > 1)) {
                        cell.textContent = CONFIG.monthNames[m];
                        lastMonth = m;
                        lastLabelWeek = w;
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

        // Only auto-scroll right on narrow touch screens where the matrix genuinely overflows
        const scroller = gridEl.closest('.contrib-scroll');
        if (scroller && scroller.scrollWidth > scroller.clientWidth + 4) {
            scroller.scrollLeft = scroller.scrollWidth;
        } else if (scroller) {
            scroller.scrollLeft = 0;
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
        feedEl.innerHTML = payload.items.slice(0, 5).map(item => `
            <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="feed-row">
                <span class="feed-name">${escapeHtml(item.name)}</span>
                <span class="feed-summary muted">${item.sha ? `<code class="feed-sha mono">${escapeHtml(item.sha)}</code> ` : ''}${escapeHtml(item.detail || item.tag)}</span>
                <span class="mono muted feed-time">${escapeHtml(item.time)}</span>
            </a>
        `).join('');
    }

    async function hydrateCommitMessages(items, cacheKey, title) {
        const toFetch = items.slice(0, 5).filter(it => it.repoFull && it.fullSha && !it.hasCommitMsg);
        if (!toFetch.length) return;

        let updated = false;
        await Promise.all(toFetch.map(async (item) => {
            const cKey = `gh_commit_${item.sha}`;
            const cachedCommit = readCache(cKey);
            if (cachedCommit?.data) {
                item.detail = cachedCommit.data;
                item.hasCommitMsg = true;
                updated = true;
                return;
            }
            try {
                const commit = await fetchJson(`https://api.github.com/repos/${item.repoFull}/commits/${item.fullSha}`);
                const subject = commit?.commit?.message?.split('\n')[0]?.trim();
                if (subject) {
                    item.detail = subject;
                    item.hasCommitMsg = true;
                    writeCache(cKey, subject);
                    updated = true;
                }
            } catch (_) {}
        }));

        if (updated) {
            const payload = { title, items };
            writeCache(cacheKey, payload);
            render(payload);
        }
    }

    async function load() {
        const cacheKey = `gh_feed_v2_${USER}`;
        const cached = readCache(cacheKey);
        if (cached?.data) {
            render(cached.data);
            if (isCacheFresh(cached)) return;
        }

        try {
            const events = await fetchJson(`https://api.github.com/users/${USER}/events/public?per_page=10`);
            if (Array.isArray(events) && events.length > 0) {
                const seenKeys = new Set();
                const items = [];

                for (const ev of events) {
                    const repoFull = ev.repo?.name || '';
                    const name = repoFull.replace(`${USER}/`, '') || repoFull || 'repo';
                    let url = `https://github.com/${repoFull || USER}`;
                    let tag = ev.type.replace('Event', '').toLowerCase();
                    let detail = '';
                    let sha = '';
                    let fullSha = '';
                    let hasCommitMsg = false;

                    if (ev.type === 'PushEvent') {
                        tag = 'push';
                        const commitObj = ev.payload?.commits?.[0];
                        fullSha = commitObj?.sha || ev.payload?.head || '';
                        sha = fullSha.slice(0, 7);
                        const branch = (ev.payload?.ref || '').replace('refs/heads/', '');
                        if (fullSha && repoFull) {
                            url = `https://github.com/${repoFull}/commit/${fullSha}`;
                        }
                        if (commitObj?.message) {
                            detail = commitObj.message.split('\n')[0].trim();
                            hasCommitMsg = true;
                        } else {
                            detail = branch ? `push to ${branch}` : 'pushed commit';
                        }
                    } else if (ev.type === 'CreateEvent') {
                        tag = 'create';
                        detail = `created ${ev.payload?.ref_type || 'repo'} ${ev.payload?.ref || ''}`.trim();
                    } else if (ev.type === 'PullRequestEvent') {
                        tag = 'pr';
                        detail = ev.payload?.pull_request?.title || `${ev.payload?.action || 'updated'} pull request`;
                    } else if (ev.type === 'WatchEvent') {
                        tag = 'star';
                        detail = 'starred repository';
                    }

                    const dedupeKey = `${ev.type}:${repoFull}:${sha || detail}`;
                    if (seenKeys.has(dedupeKey)) continue;
                    seenKeys.add(dedupeKey);

                    items.push({
                        tag,
                        name,
                        repoFull,
                        url,
                        sha,
                        fullSha,
                        hasCommitMsg,
                        detail,
                        time: relativeTime(ev.created_at)
                    });
                    if (items.length >= 6) break;
                }

                const payload = { title: 'Recent Public Activity', items };
                writeCache(cacheKey, payload);
                render(payload);
                hydrateCommitMessages(items, cacheKey, payload.title);
                return;
            }

            const repos = await fetchJson(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=6&type=owner`);
            const items = repos.slice(0, 6).map(r => ({
                tag: resolveLanguage(r.name, r.language).toLowerCase(),
                name: r.name,
                url: r.html_url,
                detail: resolveDescription(r.name, r.description),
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
