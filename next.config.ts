import type { NextConfig } from "next";

const { buildCspHeader } = require("@navikt/nav-dekoratoren-moduler/ssr");

const appDirectives = {
  "default-src": ["'self'"],
  "script-src": [
    "'self'",
    "'unsafe-eval'",
    "https://uxsignals-frontend.uxsignals.app.iterate.no",
  ],
  "script-src-elem": [
    "'self'",
    "https://uxsignals-frontend.uxsignals.app.iterate.no",
  ],
  "style-src": ["'self'"],
  "style-src-elem": [
    "'self'",
    "http://localhost:3000",
    "https://uxsignals-frontend.uxsignals.app.iterate.no",
  ],
  "img-src": ["'self'", "data:", "https://cdn.nav.no"],
  "font-src": ["'self'", "https://cdn.nav.no"],
  "worker-src": ["'self'"],
  "connect-src": [
    "'self'",
    "https://*.nav.no",
    "https://*.uxsignals.com",
    "https://navtest.boost.ai",
  ],
};

const nextConfig: NextConfig = {
  async headers() {
    const environment =
      process.env.NEXT_PUBLIC_RUNTIME_ENVIRONMENT === "prod" ? "prod" : "dev";
    const cspValue = await buildCspHeader(appDirectives, { env: environment });

    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: cspValue,
          },
          {
            key: "Cross-Origin-Resource-Policy",
            value: "cross-origin",
          },
        ],
      },
    ];
  },

  reactStrictMode: true,
  reactCompiler: true,
  output: "standalone",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH,
  assetPrefix: process.env.NEXT_PUBLIC_ASSET_PREFIX || "",
  // Assets load from the CDN. Without CORS mode, the browser hides script
  // errors from them, and Faro reports only "Script error.".
  crossOrigin: "anonymous",
  productionBrowserSourceMaps: true,
  serverExternalPackages: ["@navikt/next-logger", "next-logger", "pino"],
  experimental: {
    optimizePackageImports: ["@navikt/ds-react", "@navikt/aksel-icons"],
    agentUpgrade: false,
  },
  agentRules: false,
};

module.exports = nextConfig;
