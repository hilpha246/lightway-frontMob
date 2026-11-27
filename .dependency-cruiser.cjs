/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Interdit les dépendances cycliques.',
      from: {},
      to: {
        circular: true,
      },
    },
    {
      name: 'domain-and-application-pure-typescript',
      severity: 'error',
      comment:
        'domain/ et application/ doivent rester du TypeScript pur (aucun import de framework ou infrastructure).',
      from: {
        path: '^src/modules/[^/]+/(domain|application)/',
      },
      to: {
        path: [
          '^react$',
          '^react-native$',
          '^expo-',
          '^@apollo/',
          '^drizzle-orm',
          '^src/ui',
          '^src/core/graphql',
          '^src/core/database',
          '^app/',
        ],
      },
    },
    {
      name: 'presentation-cannot-import-infrastructure',
      severity: 'error',
      comment: 'presentation/ ne doit pas importer infrastructure/ directement.',
      from: {
        path: '^src/modules/[^/]+/presentation/',
      },
      to: {
        path: '^src/modules/[^/]+/infrastructure/',
      },
    },
    {
      name: 'module-encapsulation',
      severity: 'error',
      comment: "Un module ne peut importer d'un autre module que sa façade publique index.ts.",
      from: {
        path: '^src/modules/([^/]+)/',
      },
      to: {
        path: '^src/modules/([^/]+)/.+',
        pathNot: ['^src/modules/$1/', '^src/modules/[^/]+/index(\\.ts)?$'],
      },
    },
    {
      name: 'core-cannot-import-modules-or-app',
      severity: 'error',
      comment: 'src/core ne doit jamais importer src/modules ou app/.',
      from: {
        path: '^src/core/',
      },
      to: {
        path: ['^src/modules/', '^app/'],
      },
    },
    {
      name: 'ui-cannot-import-modules',
      severity: 'error',
      comment: 'src/ui ne doit jamais importer src/modules.',
      from: {
        path: '^src/ui/',
      },
      to: {
        path: '^src/modules/',
      },
    },
  ],
  options: {
    doNotFollow: {
      path: ['node_modules', 'src/core/graphql/generated'],
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.json',
    },
  },
};
