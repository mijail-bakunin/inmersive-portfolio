import ts from 'typescript-eslint'
import hooks from 'eslint-plugin-react-hooks'
import next from '@next/eslint-plugin-next'
export default [
  ...ts.configs.recommended,
  {
    plugins: { 'react-hooks': hooks, '@next/next': next },
    rules: {
      ...next.configs.recommended.rules,
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
]
