/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      { source: "/weights", destination: "/weight", permanent: false },
      { source: "/food", destination: "/foods", permanent: false },
      { source: "/macros", destination: "/foods", permanent: false },
    ];
  },
};

module.exports = nextConfig;
