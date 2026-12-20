// ==========================================================================
// CONFIGURATION & CONSTANTS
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
