import { copyFile } from "node:fs/promises";
await copyFile(
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  "public/inter.woff2",
);
import { build, context } from "esbuild";
const watch = process.argv.includes("--watch");
const targets = [
  ["app/index.ts", "public/app.js", "browser"],
  ["app/shared/index.ts", "public/core.js", "browser"],
  ["app/backend/index.ts", "netlify/functions/state.mjs", "node"],
  ["app/backend/services/schedule.ts", "netlify/time.mjs", "node"],
];
await Promise.all(
  targets.map(async ([entry, outfile, platform]) => {
    const options = {
      entryPoints: [entry],
      outfile,
      platform,
      bundle: true,
      format: "esm",
      target: "es2022",
      packages: platform === "node" ? "external" : "bundle",
      banner: { js: "// Generated from " + entry + " by npm run build." },
    };
    if (!watch) return build(options);
    const ctx = await context(options);
    await ctx.rebuild();
    await ctx.watch();
  }),
);
if (watch) await import("./dev.mjs");
