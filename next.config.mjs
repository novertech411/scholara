/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  experimental: {
    // Going back to a tab within 30 seconds is instant. Saving a change clears this.
    staleTimes: { dynamic: 30 },
  },
  async redirects() {
    return [{ source: '/fee-structure', destination: '/dashboard/fee-structure', permanent: true }]
  },
}

export default nextConfig
