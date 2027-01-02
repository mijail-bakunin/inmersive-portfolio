const base = {
  ci: {
    collect: {
      startServerCommand: 'npm run start -- --hostname 127.0.0.1 --port 3194',
      startServerReadyPattern: 'Ready',
      startServerReadyTimeout: 60000,
      url: [
        'http://127.0.0.1:3194/',
        'http://127.0.0.1:3194/about',
        'http://127.0.0.1:3194/contact',
        'http://127.0.0.1:3194/articles',
        'http://127.0.0.1:3194/tools',
        'http://127.0.0.1:3194/credits',
      ],
      numberOfRuns: 3,
      settings: {
        chromeFlags: '--headless --disable-dev-shm-usage',
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      },
    },
  },
}

module.exports = base
