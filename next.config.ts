import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: ['192.168.1.32','10.215.218.218','192.168.1.37'], 
  images: {
    domains: ['images.unsplash.com', 'cdn-icons-png.flaticon.com'],
  },
};

export default nextConfig;
