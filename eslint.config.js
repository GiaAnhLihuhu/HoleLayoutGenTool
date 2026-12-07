import globals from 'globals';
export default [{
  files: ['js/**/*.js'],
  languageOptions: { ecmaVersion: 2022, sourceType: 'module', globals: { ...globals.browser } },
  rules: {
    'no-undef': 'error',
    'no-import-assign': 'error',
    'no-const-assign': 'error',
    'no-redeclare': 'error',
    'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
  },
}];
