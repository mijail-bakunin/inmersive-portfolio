const base = require('./lighthouserc.base.cjs')
const { createAssertions } = require('./lighthouse.budgets.cjs')

module.exports = {
  ci: {
    ...base.ci,
    collect: {
      ...base.ci.collect,
      settings: {
        ...base.ci.collect.settings,
        formFactor: 'mobile',
      },
    },
    assert: createAssertions('mobile'),
    upload: {
      target: 'filesystem',
      outputDir: './reports/lighthouse/mobile',
    },
  },
}
