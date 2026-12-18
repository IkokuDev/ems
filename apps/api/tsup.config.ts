import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  platform: "node",
  target: "node20",
  outDir: "dist",
  clean: true,
  sourcemap: true,
  dts: false,
  splitting: false,
  shims: true,
  // Bundle internal workspace packages; keep third-party dependencies external.
  // @prisma/client is CommonJS and resolves its engine at runtime, so it must
  // stay external rather than being inlined into the ESM bundle.
  noExternal: [/^@ems\//],
  external: ["@prisma/client"],
});
