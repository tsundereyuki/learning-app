const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const { createApiProxyMiddleware } = require("./dev/api-proxy.cjs");

const config = getDefaultConfig(__dirname);

const finalConfig = withNativeWind(config, { input: "./global.css" });
const enhanceMiddleware = finalConfig.server.enhanceMiddleware;
finalConfig.server.enhanceMiddleware = (middleware, server) =>
  createApiProxyMiddleware(enhanceMiddleware ? enhanceMiddleware(middleware, server) : middleware);

module.exports = finalConfig;
