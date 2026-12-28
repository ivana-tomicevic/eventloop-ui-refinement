/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  // The case study is a plain page in public/case-study, outside the app.
  async rewrites() {
    return [{ source: '/case-study', destination: '/case-study/index.html' }]
  },
}

export default nextConfig
