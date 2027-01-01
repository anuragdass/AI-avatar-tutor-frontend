import { resolve } from "node:path"
import babel from "@rolldown/plugin-babel"
import tailwindcss from "@tailwindcss/vite"
import react, { reactCompilerPreset } from "@vitejs/plugin-react"
import { viteStaticCopy } from "vite-plugin-static-copy"
import { defineConfig } from "vitest/config"

const backend = process.env.BACKEND_URL ?? "http://localhost:8000"

export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    // Speech detection loads these by address. See src/features/voice/microphone.ts.
    viteStaticCopy({
      targets: [
        "@ricky0123/vad-web/dist/vad.worklet.bundle.min.js",
        "@ricky0123/vad-web/dist/silero_vad_v5.onnx",
        "onnxruntime-web/dist/ort-wasm-simd-threaded.mjs",
        "onnxruntime-web/dist/ort-wasm-simd-threaded.wasm",
      ].map((file) => ({
        src: `node_modules/${file}`,
        dest: "voice",
        rename: { stripBase: true },
      })),
    }),
  ],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    strictPort: true, // the backend accepts only this address
    proxy: { "/api": { target: backend, changeOrigin: true } },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    coverage: {
      include: ["src/**"],
      exclude: [
        "src/components/ui/**",
        "src/api/generated.ts",
        "src/test/**",
        "src/main.tsx",
      ],
    },
  },
})
