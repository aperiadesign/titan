import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import aperia from "aperia-ds5/eslint";

// eslint-config-next 16 ships flat configs, so they are spread in directly.
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // aperia-ds5: import sonner, recharts, TanStack Table and Radix from aperia-ds5, and use DatePicker over a native date input.
  ...aperia,
  globalIgnores(["node_modules/**", ".next/**", ".next-build/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
