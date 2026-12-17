import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function apiProxy(target, serviceName, startCommand) {
  return {
    target,
    configure(proxy) {
      proxy.on("error", (_error, _request, response) => {
        if (response.headersSent) return;
        response.writeHead(503, { "Content-Type": "application/json" });
        response.end(JSON.stringify({
          detail: `${serviceName} is unavailable. Start it with: ${startCommand}`,
        }));
      });
    },
  };
}

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": apiProxy("http://127.0.0.1:8000", "General API", "uvicorn main:app --reload --port 8000 from api-service/"),
      "/employees": apiProxy("http://127.0.0.1:8080", "Employee service", "uvicorn main:app --reload --port 8080 from employee-service/"),
    },
  },
});