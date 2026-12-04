import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { viteStaticCopy } from "vite-plugin-static-copy"

const root = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [
    react(),
    ...viteStaticCopy({
      targets: [
        {
          src: "node_modules/@8thwall/engine-binary/dist/**/*",
          dest: "xr",
          rename: { stripBase: 4 },
        },
        {
          src: "node_modules/@8thwall/xrextras/dist/**/*",
          dest: "xrextras",
          rename: { stripBase: 4 },
        },
      ],
    }),
  ],
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, "index.html"),
        ar: resolve(root, "ar/index.html"),
      },
    },
  },
  server: { host: true, port: 4731 },
  preview: { host: true, port: 4731 },
})
