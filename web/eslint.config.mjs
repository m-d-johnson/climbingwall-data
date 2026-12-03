// ESLint flat config. Reuses Create React App's shareable config
// (eslint-config-react-app) via the eslintrc compatibility layer.
import { FlatCompat } from "@eslint/eslintrc";
import path from "node:path";
import { fileURLToPath } from "node:url";

const compat = new FlatCompat({
  baseDirectory: path.dirname(fileURLToPath(import.meta.url)),
});

const config = [
  { ignores: ["build/", "coverage/", "node_modules/"] },
  ...compat.extends("react-app", "react-app/jest"),
];

export default config;
