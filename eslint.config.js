import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'test.js']
  },
  ...firebaseRulesPlugin.configs['flat/recommended']
];
