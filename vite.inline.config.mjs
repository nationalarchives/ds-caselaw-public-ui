import { defineConfig } from "vite";

// Scripts that must run while the page is still being parsed, so cannot be loaded
// as (always deferred) module scripts. This compiles the entry to a standalone
// classic script at static/inline/<name>.js, and inline_script() in
// judgments/inline_scripts.py writes it into the page. Name entries <name>.inline.ts.
//
// Rollup cannot emit several entries as IIFEs in one pass, so a second inline script
// would need its own pass (for example, by reading the entry from an env var).
const INLINE_SCRIPT = "javascript/search_scope_restore.inline.ts";
const name = INLINE_SCRIPT.split("/")
  .pop()
  .replace(/\.inline\.ts$/, "");

export default defineConfig({
  root: "ds_judgements_public_ui",
  publicDir: false,
  build: {
    outDir: "static/inline",
    emptyOutDir: true,
    copyPublicDir: false,
    manifest: false,
    rollupOptions: {
      input: { [name]: INLINE_SCRIPT },
      output: {
        format: "iife",
        entryFileNames: "[name].js",
      },
    },
  },
});
