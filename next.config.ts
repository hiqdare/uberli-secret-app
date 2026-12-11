import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Self-contained server bundle for Azure App Service (Node 24).
  output: 'standalone',
  // The docs routes read openapi.yaml at runtime; ship it with the standalone bundle.
  outputFileTracingIncludes: {
    '/openapi.json': ['./openapi.yaml'],
    '/openapi.yaml': ['./openapi.yaml'],
  },
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ];
  },
};

export default nextConfig;
