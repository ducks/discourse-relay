import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";
const target = process.env.FORUM || "http://127.0.0.1:3063";
const proxy = {
  "/forum/": { target, changeOrigin: true, rewrite: (path) => path.slice(6) },
};
export default defineConfig({
  plugins: [sveltekit()],
  server: { proxy, host: "127.0.0.1", port: 5173, strictPort: true },
  preview: { proxy },
});
