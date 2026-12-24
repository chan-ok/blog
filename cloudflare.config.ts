import { bindings, defineConfig, defineWorker } from 'cf/config';

const production = process.env.WORKER_TARGET === 'production';

export default defineConfig({
  worker: defineWorker({
    name: production ? 'chanho-blog-production' : 'chanho-blog-preview',
    workersDev: !production,
    observability: production
      ? {
          enabled: true,
          redactQueryString: true,
          logs: { enabled: true, headSamplingRate: 0.1 },
          traces: { enabled: true, headSamplingRate: 0.01 },
        }
      : undefined,
    entrypoint: './src/worker.ts',
    compatibilityDate: '2026-12-24',
    compatibilityFlags: ['nodejs_compat'],
    assets: {
      htmlHandling: 'none',
      notFoundHandling: 'none',
      runWorkerFirst: ['/*', '!/_next/static/*', '!/*/_next/static/*'],
    },
    env: {
      CF_VERSION_METADATA: bindings.versionMetadata(),
      CONTACT_LIMIT: bindings.rateLimit({
        namespace: production ? '1002' : '1001',
        simple: { limit: 5, period: 60 },
      }),
      CONTACT_EMAIL: bindings.secret(),
      ASSETS: bindings.assets(),
      VINEXT_KV_CACHE: bindings.kv(),
    },
  }),
});
