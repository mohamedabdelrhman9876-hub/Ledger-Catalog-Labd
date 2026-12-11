import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
    fs: {
      strict: true,
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/src/knowledge/**",
      ],
    },
    proxy: {
      "/api": {
        target: "http://127.0.0.1:5000",
        changeOrigin: false,
        configure(proxy) {
          proxy.on("error", (_error, _request, response) => {
            if (
              !response ||
              response.headersSent ||
              typeof response.writeHead !== "function"
            ) {
              return;
            }

            response.writeHead(502, {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "no-store",
            });
            response.end(
              JSON.stringify({
                error:
                  "The local AI backend is unavailable. Start the app with npm run dev.",
              })
            );
          });
        },
      },
    },
  },
});
