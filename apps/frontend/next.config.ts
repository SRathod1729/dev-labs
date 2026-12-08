import type { NextConfig } from 'next';

const config: NextConfig = {
  async rewrites() {
    return [{ source: '/api/:path*', destination: `http://127.0.0.1:${process.env.LAB_API_PORT ?? 4101}/api/:path*` }];
  },
};
export default config;
