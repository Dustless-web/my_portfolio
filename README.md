# Avinash Sangisetti — Portfolio

Monochrome, zero-scroll spatial portfolio for **Avinash Sangisetti** (AI Engineer & Full Stack Developer, Bengaluru). Zero dependencies, no build step, live GitHub sync.

**Live →** `https://avinashs.vercel.app`

## Architecture & Features

- **100vh Split-Viewport Navigation** — Fixed left identity rail (hand-drawn cartoon avatar, live IST clock, links, `[invert]`) paired with a right-side spatial stage that switches cleanly between 4 non-repeating views: `01 Overview`, `02 Projects`, `03 Activity`, `04 Background`.
- **Keyboard, Hash & Touch Swipe** — Navigate with `1`–`4`, `↑`/`↓`/`←`/`→`, URL hashes (`#projects`, `#activity`), or horizontal swipe on mobile; press `i` to invert theme and `c` to copy email.
- **Auto-Updating GitHub Projects + Live README Reader** — Syncs pinned repos and full repository archive with language filters, live ASCII language-composition bars, and a slide-over `README.md` reader (SWR `localStorage` cached).
- **Live ASCII GitHub Telemetry** — 52-week monochrome ASCII contribution heatmap (`· : + # █`), 12-month ASCII bar chart, streak/peak stats, and recent activity feed.
- **Print-Ready** — `@media print` renders a crisp black-on-white sheet with navigation stripped.

## Structure

```
my_portfolio/
├── index.html       # Centered elevated frame (2x2 spatial map + mobile menu)
├── style.css        # Monochrome design system, rim lighting, mobile menu & print CSS
├── sw.js            # Stale-while-revalidate Service Worker for offline/instant loads
├── js/
│   ├── main.js      # Spatial view router, keyboard/swipe nav, clock & theme
│   ├── config.js    # Constants & offline fallback
│   ├── utils.js     # HTML escaping, relative time, timeout fetch & SWR cache
│   ├── ascii.js     # Data-driven repo language bars & 12-month ASCII bar chart
│   ├── github.js    # Pinned repos, archive, 52-week heatmap & activity feed
│   ├── readme.js    # Live GitHub README.md slide-over reader
│   ├── sound.js     # Generative Web Audio ambient music & UI micro-clicks
│   └── cursor.js    # Custom ASCII reticle (+ -> [ ]) desktop cursor
├── avatar.png       # Transparent hand-drawn monochrome cartoon portrait
├── pfp.png          # Original portrait source
├── resume.pdf       # Downloadable resume
└── .gitignore
```

## Run Locally

```bash
python -m http.server 3000
# or
npx serve . -l 3000
```

Open `http://localhost:3000`.
