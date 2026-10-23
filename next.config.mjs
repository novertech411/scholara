/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [{ source: '/fee-structure', destination: '/dashboard/fee-structure', permanent: true }]
  },
}

export default nextConfig
