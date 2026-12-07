// Component tests (jsdom). Catalogue/data checks live in tests/ and run on node:test.
import nextJest from "next/jest.js";

const createJestConfig = nextJest({ dir: "./" });

/** @type {import('jest').Config} */
const config = {
  testEnvironment: "jsdom",
  roots: ["<rootDir>/src"],
};

export default createJestConfig(config);
