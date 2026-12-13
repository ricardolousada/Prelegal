import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Exported as static files and served by the FastAPI backend.
  output: "export",
  // Emits /app/index.html instead of /app.html so routes map onto plain directory indexes.
  trailingSlash: true,
  // cacheComponents and partialPrefetching are not supported with `output: "export"` in Next 16.5.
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
