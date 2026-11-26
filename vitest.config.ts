import path from "node:path";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { loadEnv, type Plugin } from "vite";
import svgr from "vite-plugin-svgr";
import { defineConfig } from "vitest/config";

const root = import.meta.dirname;
const env = loadEnv("", process.cwd(), "");

/**
 * Vite 8's Rolldown-based dependency optimizer does not apply `__esModule`
 * interop in Browser Mode, so CJS packages are imported as their module
 * namespace instead of their default export. That breaks
 * `import Image from "next/image"` and `import useMedia from "use-media"`
 * (both would be objects instead of a component/hook).
 *
 * This rewrites default imports of those packages into an explicit namespace
 * import with the interop unwrapping Vite does for SSR/jsdom.
 *
 * Still required on Vite 8.3 + Vitest 5.1. Remove it once a cold-cache browser
 * run works with plain default imports.
 */
function cjsDefaultInterop(dependencies: string[]): Plugin {
  const escaped = dependencies.map((dependency) =>
    dependency.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  const defaultImport = new RegExp(
    `import\\s+([A-Za-z_$][\\w$]*)(\\s*,\\s*\\{[^}]*\\})?\\s+from\\s*(["'])(${escaped.join("|")})\\3;?`,
    "g",
  );

  return {
    name: "vitest:cjs-default-interop",
    enforce: "pre",
    transform(code, id) {
      if (!id.includes("/src/")) {
        return;
      }

      let index = 0;
      let changed = false;

      const transformed = code.replace(
        defaultImport,
        (
          _match,
          name: string,
          named: string | undefined,
          quote,
          dependency,
        ) => {
          changed = true;
          const namespace = `__cjsInterop${index++}`;
          const namedImport = named
            ? `import ${named.slice(1).trim()} from ${quote}${dependency}${quote};\n`
            : "";

          return `${namedImport}import * as ${namespace} from ${quote}${dependency}${quote};\nconst ${name} = ${namespace}.default?.default ?? ${namespace}.default;`;
        },
      );

      return changed ? { code: transformed, map: null } : undefined;
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    svgr({
      svgrOptions: {
        ref: true,
        svgo: false,
        titleProp: true,
      },
      include: "**/*.svg",
    }),
  ],
  resolve: {
    alias: {
      "~": path.resolve(root, "src"),
      "@sanity/lib": path.resolve(root, "sanity/lib"),
      "prisma/generated": path.resolve(root, "prisma/generated"),
    },
  },
  test: {
    env,
    coverage: {
      include: ["src/{components,hooks,lib,store}"],
      reporter: "text",
    },
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "jsdom",
          include: ["src/tests/**/*.spec.ts"],
          exclude: ["src/tests/e2e/**"],
          setupFiles: ["./src/tests/vitest-setup.ts"],
        },
      },
      {
        extends: true,
        // `define` is applied to the browser bundle so the `process.env` shim
        // in `vitest-browser-setup.ts` can receive the real env values.
        define: {
          __VITEST_ENV__: JSON.stringify(env),
        },
        optimizeDeps: {
          include: ["gsap/all"],
        },
        // plugins: [cjsDefaultInterop(["next/image", "use-media"])],
        test: {
          name: "browser",
          include: ["src/tests/**/*.spec.tsx"],
          setupFiles: [
            "./src/tests/vitest-browser-setup.ts",
            "./src/mocks/gsap.mock.ts",
          ],
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
