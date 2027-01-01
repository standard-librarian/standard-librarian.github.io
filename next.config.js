/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      { source: "/weights", destination: "/weight", permanent: false },
      { source: "/food", destination: "/foods", permanent: false },
      { source: "/macros", destination: "/foods", permanent: false },
      { source: "/log", destination: "/days", permanent: false },
      { source: "/diary", destination: "/days", permanent: false },
      { source: "/7d", destination: "/foods/latest", permanent: false },
      { source: "/latest-foods", destination: "/foods/latest", permanent: false },
    ];
  },
};

module.exports = nextConfig;
