const profiles = {
  desktop: {
    home: {
      performance: 0.6,
      lcp: 1000,
      tbt: 3500,
      cls: 0.1,
      transfer: 16 * 1024 * 1024,
      speedIndex: 3500,
    },
    secondary: {
      performance: 0.85,
      lcp: 1000,
      tbt: 200,
      cls: 0.25,
      transfer: 1.25 * 1024 * 1024,
      speedIndex: 1500,
    },
  },
  mobile: {
    home: {
      performance: 0.6,
      lcp: 2500,
      tbt: 18000,
      cls: 0.1,
      transfer: 16 * 1024 * 1024,
      speedIndex: 9500,
    },
    secondary: {
      performance: 0.8,
      lcp: 3000,
      tbt: 650,
      cls: 0.1,
      transfer: 1.25 * 1024 * 1024,
      speedIndex: 4000,
    },
  },
}

function minScore(value) {
  return [
    'warn',
    {
      minScore: value,
      aggregationMethod: 'median',
    },
  ]
}

function maxNumericValue(value) {
  return [
    'warn',
    {
      maxNumericValue: value,
      aggregationMethod: 'median',
    },
  ]
}

function assertions(budget) {
  return {
    'categories:performance': minScore(budget.performance),
    'categories:accessibility': minScore(0.95),
    'categories:best-practices': minScore(0.95),
    'categories:seo': minScore(0.95),

    'largest-contentful-paint': maxNumericValue(budget.lcp),
    'total-blocking-time': maxNumericValue(budget.tbt),
    'cumulative-layout-shift': maxNumericValue(budget.cls),
    'total-byte-weight': maxNumericValue(budget.transfer),
    'speed-index': maxNumericValue(budget.speedIndex),
  }
}

function createAssertions(profile) {
  const budget = profiles[profile]

  if (!budget) {
    throw new Error(`Unknown Lighthouse profile: ${profile}`)
  }

  return {
    assertMatrix: [
      {
        matchingUrlPattern: '^http://127\\.0\\.0\\.1:3194/?$',
        assertions: assertions(budget.home),
      },
      {
        matchingUrlPattern: '^http://127\\.0\\.0\\.1:3194/(about|articles|contact|credits|tools)/?$',
        assertions: assertions(budget.secondary),
      },
    ],
  }
}

module.exports = { createAssertions }
