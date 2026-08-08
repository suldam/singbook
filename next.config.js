/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 외부 앨범 커버 이미지(iTunes CDN)를 최적화하기 위한 허용 목록
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "is*-ssl.mzstatic.com",
      },
      {
        protocol: "https",
        hostname: "**.mzstatic.com",
      },
    ],
  },
};

module.exports = nextConfig;
