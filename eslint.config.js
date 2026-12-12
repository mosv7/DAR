import ts from 'typescript-eslint'
export default [
  {ignores:['**/target/**','**/gen/**']},
  ...ts.configs.recommended,
  { rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] } },
]
