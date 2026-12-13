import js from "@eslint/js";
import globals from "globals";

export default [
  /* _backup/ — локальные черновики и копии, в git их нет (.gitignore), в CI их тоже нет */
  { ignores: ["dist/", "node_modules/", "_backup/"] },
  js.configs.recommended,
  {
    files: ["src/**/*.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: globals.browser }
  },
  {
    files: ["scripts/**/*.mjs", "vite.config.js", "eslint.config.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: globals.node }
  },
  {
    rules: {
      "no-unused-vars": ["warn", { args: "none", caughtErrors: "none" }],
      /* пустой catch нужен намеренно: localStorage/sessionStorage могут быть недоступны */
      "no-empty": ["error", { allowEmptyCatch: true }]
    }
  }
];
