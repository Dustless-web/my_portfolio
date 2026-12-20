// ==========================================================================
// CONFIGURATION, CONSTANTS & CURATED REPOSITORY METADATA FALLBACKS
// ==========================================================================

export const CONFIG = {
    githubUser: 'Dustless-web',
    email: 'avinashsangisetti@gmail.com',
    phone: '+91 7795150609',
    resumeUrl: 'resume.pdf?v=2',
    contactEndpoint: null, // Optional: add Formspree / Web3Forms endpoint for inline POST
    cacheTtlMs: 15 * 60 * 1000, // 15 minutes
    fetchTimeoutMs: 6000,
    contribGlyphs: ['·', ':', '+', '#', '█'],
    monthNames: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
};

// Curated truthful descriptions & language fallbacks for repos lacking GitHub descriptions
export const REPO_META_FALLBACKS = {
    my_portfolio: {
        description: 'Monochrome ASCII spatial portfolio with live GitHub sync & Web Audio.'
    },
    maderoot: {
        description: 'Full-stack marketplace connecting local Indian artisans and makers with buyers.'
    },
    'steer-ps2': {
        description: 'Local AI research-to-content studio built for Steer Hackathon PS2.'
    },
    'dustless-web': {
        language: 'JavaScript',
        description: 'Procedural monochrome SVG GitHub profile with animated ASCII eye.'
    },
    adi: {
        description: 'Minimal static HTML/CSS personal web page.'
    },
    'agrivision-demo': {
        description: 'React & AI agricultural monitoring and crop diagnostics dashboard.'
    },
    safetycode: {
        language: 'Spec',
        description: 'Safety workflow prototype and emergency logic specifications.'
    },
    '4code': {
        description: 'AI reverse-proxy cyber defense system and real-time API threat visualizer.'
    },
    smart_triage: {
        description: 'Dynamic hybrid-heuristic ER triage scheduler and priority command center.'
    },
    'sentient-x-engine': {
        description: 'Python AI/NLP processing backend engine for Sentient-X.'
    },
    'sentient-x-web': {
        description: 'Next.js web dashboard and interface for the Sentient-X AI engine.'
    },
    'portfolio-2': {
        description: 'Earlier static HTML/CSS portfolio iteration.'
    },
    'ai-portfolio': {
        description: 'Next.js AI-themed portfolio experiment.'
    },
    portfolio: {
        description: 'Earlier Next.js and Tailwind CSS portfolio iteration.'
    }
};

// Known defunct deployments (HTTP 404) suppressed from rendering broken [live ↗] links
export const SUPPRESSED_LIVE_HOSTS = new Set([
    'adi-seven-mu.vercel.app',
    'smart-triage-psi.vercel.app',
    'portfolio-zeta-gules-d6h4isa0mw.vercel.app'
]);

export const OFFLINE_FALLBACK_REPOS = [
    {
        name: 'Basanti',
        description: 'Zero-UI Telegram & voice inventory assistant for Kirana stores with LLM intent routing and FastAPI.',
        language: 'Python',
        stars: 3,
        forks: 0,
        url: `https://github.com/${CONFIG.githubUser}/Basanti`
    },
    {
        name: 'ResQ',
        description: 'Decentralized Wi-Fi Direct & BLE mesh network for disaster triage using edge NLP and XGBoost routing.',
        language: 'Kotlin',
        stars: 2,
        forks: 0,
        url: `https://github.com/${CONFIG.githubUser}/ResQ`
    },
    {
        name: 'SGuardian',
        description: 'On-device SVM fall detection Android app with Jetpack Compose, Room persistence, and GPS SMS alerts.',
        language: 'Kotlin',
        stars: 2,
        forks: 0,
        url: `https://github.com/${CONFIG.githubUser}/SGuardian`
    },
    {
        name: 'WeatherWise',
        description: 'Weather Based Lifestyle Advisory System.',
        language: 'Python',
        stars: 2,
        forks: 0,
        url: `https://github.com/${CONFIG.githubUser}/WeatherWise`
    }
];
