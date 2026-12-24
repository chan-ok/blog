import { bindings, defineConfig, defineWorker } from 'cf/config';

export default defineConfig({
  worker: defineWorker({
    name: 'chanho-blog-production',
    workersDev: false,
    previewUrls: false,
    observability: {
      enabled: true,
      redactQueryString: true,
      logs: { enabled: true, headSamplingRate: 0.1 },
      traces: { enabled: true, headSamplingRate: 0.01 },
    },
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
        namespace: '1002',
        simple: { limit: 5, period: 60 },
      }),
      CONTACT_EMAIL: bindings.secret(),
      ASSETS: bindings.assets(),
      VINEXT_KV_CACHE: bindings.kv(),
    },
  }),
});
