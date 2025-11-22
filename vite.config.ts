import path from "path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  return {
    server: {
      port: 3000,
      host: "0.0.0.0",
      proxy: {
        "/api": {
          target: "https://hackatum25.sixt.io",
          changeOrigin: true,
          secure: false,
        },
      },
    },
    plugins: [
      react(),
      {
        name: "terminal-logger",
        configureServer(server) {
          server.middlewares.use("/__log", (req, res, next) => {
            if (req.method === "POST") {
              let body = "";
              req.on("data", (chunk) => {
                body += chunk.toString();
              });
              req.on("end", () => {
                try {
                  const { message, data } = JSON.parse(body);
                  const timestamp = new Date().toLocaleTimeString();
                  const color = "\x1b[36m"; // Cyan
                  const reset = "\x1b[0m";

                  console.log(
                    `${color}[Client Log ${timestamp}]${reset} ${message}`
                  );
                  if (data) {
                    console.log(JSON.stringify(data, null, 2));
                  }
                } catch (e) {
                  console.error("Failed to parse log body", e);
                }
                res.statusCode = 200;
                res.end();
              });
            } else {
              next();
            }
          });
        },
      },
    ],
    define: {
      "process.env.API_KEY": JSON.stringify(env.GEMINI_API_KEY),
      "process.env.GEMINI_API_KEY": JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "."),
      },
    },
  };
});
