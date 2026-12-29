import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Transcrições de várias horas passam do limite padrão de 1 MB.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
