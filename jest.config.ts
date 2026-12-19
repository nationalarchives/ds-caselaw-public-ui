/** @jest-config-loader ts-node */
import type { Config } from "jest";

const config: Config = {
  fakeTimers: { enableGlobally: true },
  testEnvironment: "jsdom",
  transform: {
    "^.+\\.m?[jt]s$": "babel-jest",
  },
  transformIgnorePatterns: ["/node_modules/(?!@nationalarchives/)"],
  testMatch: ["<rootDir>/ds_judgements_public_ui/javascript/**/*.test.ts"],
};

export default config;
