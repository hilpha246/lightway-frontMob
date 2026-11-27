module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'header-max-length': [2, 'always', 72],
    'type-enum': [2, 'always', ['feat', 'fix', 'refactor', 'test', 'docs', 'chore', 'ci', 'perf']],
    'scope-enum': [
      2,
      'always',
      [
        'auth',
        'utilisateurs',
        'referentiel',
        'signalements',
        'alertes',
        'navigation',
        'contracts',
        'docs',
        'core',
        'ui',
        'i18n',
        'config',
        'sync',
      ],
    ],
  },
};
