const { getDefaultConfig } = require("expo/metro-config");
const { withUniwindConfig } = require("uniwind/metro");
const { createApiProxyMiddleware } = require("./dev/api-proxy.cjs");

const config = getDefaultConfig(__dirname);

const enhanceMiddleware = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (middleware, server) =>
  createApiProxyMiddleware(enhanceMiddleware ? enhanceMiddleware(middleware, server) : middleware);

// Uniwind compiles Tailwind classes (used by the React Native Reusables
// components in src/components/reusables) at build time.
module.exports = withUniwindConfig(config, {
  cssEntryFile: "./src/global.css",
  dtsFile: "./uniwind-types.d.ts",
  polyfills: { rem: 16 },
});
