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
  // Titan's standard way into parameters: a count that opens their list (DQ Details, or the Parameters popup), where each
  // one's definition is on its help mark. Codes joined into text, such as "P#C2, P#C5", skip both.
  {
    files: ["src/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "JSXExpressionContainer CallExpression[callee.property.name='join'][callee.object.property.name=/^(violated|vwViolated|params|reAlerted)$/], JSXExpressionContainer CallExpression[callee.property.name='join'][callee.object.callee.name=/^(violatedOf|vwOf|allParams|vwAlertsFor)$/]",
          message:
            "Do not render parameter codes as joined text. Show them as a count that opens their list: DqDetailsLink for one queue's alert, ParameterCount elsewhere, so each parameter's definition is one hover away.",
        },
      ],
    },
  },
  globalIgnores(["node_modules/**", ".next/**", ".next-build/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
