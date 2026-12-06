/** @type {import('next').NextConfig} */
const apiInternal = process.env.API_INTERNAL_URL;
const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ['127.0.0.1', 'localhost', '**.replit.dev', '**.repl.co', '**.replit.app', process.env.REPLIT_DEV_DOMAIN].filter(Boolean),
  async rewrites() {
    // Only for local Docker: Replit's shared proxy routes /api to the backend otherwise.
    if (!apiInternal) return [];
    return [{ source: '/api/:path*', destination: `${apiInternal.replace(/\/$/, '')}/api/:path*` }];
  },
};
export default nextConfig;
