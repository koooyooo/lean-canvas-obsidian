import esbuild from "esbuild";
import { builtinModules } from "node:module";

const prod = process.argv[2] === "production";

// Which skins the bundle offers (see src/core/edition.ts). A production build is the free edition
// unless EDITION says otherwise; the watch build (npm run dev) offers everything.
const EDITIONS = ["free", "pro", "development"];
const edition = process.env.EDITION || (prod ? "free" : "development");
if (!EDITIONS.includes(edition)) {
  console.error(`EDITION must be one of ${EDITIONS.join(" / ")} (got "${edition}").`);
  process.exit(1);
}
console.log(`edition: ${edition}`);

const ctx = await esbuild.context({
  entryPoints: ["src/obsidian/main.ts"],
  bundle: true,
  external: ["obsidian", "electron", "@codemirror/*", "@lezer/*", ...builtinModules],
  format: "cjs",
  target: "es2022",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  outfile: "main.js",
  minify: prod,
  define: { __LC_EDITION__: JSON.stringify(edition) },
});

if (prod) {
  await ctx.rebuild();
  await ctx.dispose();
} else {
  await ctx.watch();
}
