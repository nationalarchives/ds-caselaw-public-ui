import type { InputOptions } from "@babel/core";

const config = {
  presets: ["@babel/preset-env", "@babel/preset-typescript"],
} satisfies InputOptions;

module.exports = config;
