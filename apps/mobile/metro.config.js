const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

/**
 * Sentry sucht eine innere Datei von Expo Router, die es in dieser Version nicht gibt, und kommt
 * auch ohne sie aus. Ohne diese Regel stehen bei jedem Start 15 Warnungen über dem QR-Code.
 */
config.resolver.resolveRequest = (context, moduleName, platform) =>
  moduleName === 'expo-router/build/global-state/router-store'
    ? { type: 'empty' }
    : context.resolveRequest(context, moduleName, platform);

module.exports = config;
