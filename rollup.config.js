import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import json from "@rollup/plugin-json"; // <-- Add this line
import { terser } from "rollup-plugin-terser";

export default {
  input: "./index.js",
  output: {
    file: "./speakflow-translator.umd.js",
    format: "umd",
    name: "SpeakflowTranslator",
    sourcemap: true,
  },
  plugins: [resolve(), commonjs(), json(), terser()],
};
