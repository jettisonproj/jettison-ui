import js from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier";
import checkFile from "eslint-plugin-check-file";
import importPlugin from "eslint-plugin-import";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

import { filenameMatchesExport } from "./eslint-rules/filename-matches-export.js";

export default defineConfig([
  globalIgnores(["coverage", "dist"]),
  {
    settings: {
      react: { version: "19.2" },
      "import/resolver": {
        typescript: true,
        node: true,
      },
    },
    extends: [
      js.configs.recommended,
      ...tseslint.configs.strictTypeChecked,
      ...tseslint.configs.stylisticTypeChecked,
      importPlugin.flatConfigs.recommended,
      importPlugin.flatConfigs.typescript,
    ],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      globals: globals.browser,
      parserOptions: {
        project: ["./tsconfig.node.json", "./tsconfig.app.json"],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      react,
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
      ...react.configs.recommended.rules,
      ...react.configs["jsx-runtime"].rules,
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExportDefaultDeclaration",
          message: "Please use named exports instead.",
        },
      ],
      "@typescript-eslint/explicit-function-return-type": "error",
      "import/no-unresolved": ["error", { ignore: ["\\.svg$"] }],
      "import/exports-last": "error",
      "import/extensions": [
        "error",
        "ignorePackages",
        { checkTypeImports: true },
      ],
      "object-shorthand": "error",
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["./*", "../*"],
              message:
                "Relative imports (including type imports) are not allowed. Use path aliases instead.",
              allowTypeImports: false, // Explicitly catches `import type`
            },
          ],
        },
      ],
    },
  },
  {
    // File naming: PascalCase for components (*.tsx), camelCase for modules (*.ts)
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      // Declaration files: vite-env.d.ts and generated *.module.css.d.ts
      "**/*.d.ts",
      // Entry point
      "src/main.tsx",
      // Non-component helpers that need JSX
      "src/components/flow/flowComponentsUtil.tsx",
    ],
    plugins: {
      "check-file": checkFile,
      local: { rules: { "filename-matches-export": filenameMatchesExport } },
    },
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        { "**/*.tsx": "PASCAL_CASE", "**/*.ts": "CAMEL_CASE" },
        // Check foo.test.ts as "foo"
        { ignoreMiddleExtensions: true },
      ],
      "check-file/folder-naming-convention": [
        "error",
        { "src/**/": "FLAT_CASE" },
      ],
    },
  },
  {
    // Component files must export a component named after the file
    files: ["src/**/*.tsx"],
    ignores: [
      "src/main.tsx",
      "src/components/flow/flowComponentsUtil.tsx",
      // Files exporting a family of related components, none named after the file
      "src/components/flow/graph/nodes/steps/FlowGraphArgoCDBadge.tsx",
      "src/components/header/NavHeader.tsx",
    ],
    rules: {
      "local/filename-matches-export": "error",
    },
  },
  eslintConfigPrettier,
]);
