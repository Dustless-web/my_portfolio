# Avinash Sangisetti — Portfolio

Monochrome, elevated ASCII spatial portfolio for **Avinash Sangisetti** (AI Engineer & Full Stack Developer, Bengaluru). Zero dependencies, no build step, live GitHub sync, offline Service Worker.

**Live →** `https://avinashs.vercel.app`

## Architecture & Features

- **Elevated 2×2 Spatial Canvas** — Centered monochrome frame floating above an occlusion-culled interactive ASCII backdrop (`eyes`, `topo`, `rain`, `orbit`, `none`) with customizable accent color, dark/light invert, and `[⊞ Map]` zoom-out overview.
- **Keyboard, Hash & Mobile Curtain Menu** — Navigate via `Space` (2×2 map), `1`–`4`, arrow keys, URL hashes, swipe gestures, or the unfolding mobile menu drawer (`<= 860px`).
- **Auto-Updating GitHub Projects + Live README Reader** — Syncs pinned repos, archive filters, language bars, and a slide-over `README.md` reader (`localStorage` SWR cached).
- **In-Frame Resume Viewer & Quick Contact** — Slide-over PDF + structured monochrome resume viewer (mobile-aware) and quick contact composer.
- **Low-End & Offline Ready** — Adaptive DPR/frame throttling, idle-sleeping reticle cursor, deferred GitHub fetching (`saveData` aware), and a stale-while-revalidate Service Worker.

## Structure

```text
my_portfolio/
├── index.html            # Centered elevated frame (2×2 spatial map + mobile menu + SEO/OG)
├── style.css             # Monochrome design system, rim lighting, drawers, mobile & print CSS
├── sw.js                 # Service Worker (SWR app shell + network-first PDF)
├── manifest.webmanifest  # Web app manifest
├── og-image.png          # 1200×630 monochrome ASCII-eye social preview card
├── robots.txt            # Crawler rules
├── sitemap.xml           # Sitemap
├── js/
│   ├── main.js           # Spatial router, keyboard/swipe nav, drawers, clock & theme
│   ├── config.js         # Constants & offline fallback
│   ├── utils.js          # HTML escaping, relative time, timeout fetch & SWR cache
│   ├── ascii.js          # Occlusion-culled ASCII backdrops & repo language specimens
│   ├── github.js         # Pinned repos, archive, 52-week heatmap & activity feed
│   ├── readme.js         # Live GitHub README.md slide-over reader
│   ├── drawers.js        # In-frame resume viewer (PDF/structured) & quick contact drawer
│   ├── sound.js          # Generative Web Audio ambient music & UI micro-clicks
│   └── cursor.js         # Idle-sleeping ASCII reticle (+ -> [ ]) desktop cursor
├── avatar.png            # Transparent hand-drawn monochrome cartoon portrait (440×475)
├── resume.pdf            # Current resume PDF
└── .gitignore
```

## Run Locally

```bash
python -m http.server 3000
# or
npx serve . -l 3000
```

Open `http://localhost:3000`.
