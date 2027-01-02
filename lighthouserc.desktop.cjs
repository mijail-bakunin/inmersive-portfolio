const base = require('./lighthouserc.base.cjs')
const { createAssertions } = require('./lighthouse.budgets.cjs')

module.exports = {
  ci: {
    ...base.ci,
    collect: {
      ...base.ci.collect,
      settings: {
        ...base.ci.collect.settings,
        preset: 'desktop',
      },
    },
    assert: createAssertions('desktop'),
    upload: {
      target: 'filesystem',
      outputDir: './reports/lighthouse/desktop',
    },
  },
}
