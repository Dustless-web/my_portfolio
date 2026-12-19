// ==========================================================================
// CONFIGURATION & CONSTANTS
// ==========================================================================

export const CONFIG = {
    githubUser: 'Dustless-web',
    cacheTtlMs: 15 * 60 * 1000, // 15 minutes
    fetchTimeoutMs: 6000,
    contribGlyphs: ['·', ':', '+', '#', '█'],
    monthNames: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
};

export const OFFLINE_FALLBACK_REPOS = [
    {
        name: 'WeatherWise',
        description: 'Weather Based Lifestyle Advisory System',
        language: 'Python',
        stars: 1,
        forks: 0,
        url: `https://github.com/${CONFIG.githubUser}/WeatherWise`
    },
    {
        name: 'SGuardian',
        description: 'Edge computing fall detection app running local TensorFlow Lite inference on Android.',
        language: 'Kotlin',
        stars: 0,
        forks: 0,
        url: `https://github.com/${CONFIG.githubUser}/SGuardian`
    }
];
