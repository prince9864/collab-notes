import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The dev server proxies API + websocket traffic to the Express backend,
// so there are no CORS problems and the client code uses relative URLs.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/notes": "http://localhost:5000",
      "/socket.io": { target: "http://localhost:5000", ws: true },
    },
  },
});
