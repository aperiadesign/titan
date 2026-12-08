import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Open the dev server from a phone on the same network, such as http://192.168.1.20:3000: Next.js blocks its dev
  // scripts for any other address, which left the page without taps working. Private network addresses only; it does
  // nothing in a production build.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.16.*.*", "172.17.*.*", "172.18.*.*", "172.19.*.*", "172.2*.*.*", "172.30.*.*", "172.31.*.*"],
};

export default nextConfig;
