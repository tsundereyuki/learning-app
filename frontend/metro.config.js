const { getDefaultConfig } = require("expo/metro-config");
const { createApiProxyMiddleware } = require("./dev/api-proxy.cjs");

const config = getDefaultConfig(__dirname);

const finalConfig = config;
const enhanceMiddleware = finalConfig.server.enhanceMiddleware;
finalConfig.server.enhanceMiddleware = (middleware, server) =>
  createApiProxyMiddleware(enhanceMiddleware ? enhanceMiddleware(middleware, server) : middleware);

module.exports = finalConfig;
