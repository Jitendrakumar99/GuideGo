const { getDefaultConfig } = require('expo/metro-config'); // ✅ Use @expo/metro-config
const path = require('path');
const url = require('url');
const fs = require('fs');

const defaultConfig = getDefaultConfig(__dirname);

module.exports = {
  ...defaultConfig, // ✅ Keep Expo's default config as base

  resolver: {
    ...defaultConfig.resolver,
    sourceExts: [...defaultConfig.resolver.sourceExts, 'cjs'], // safely add 'cjs'
    assetExts: [...defaultConfig.resolver.assetExts, 'ttf', 'otf', 'woff', 'woff2'],
    extraNodeModules: {
      idb: require.resolve('react-native-get-random-values'),
    },
  },

  transformer: {
    ...defaultConfig.transformer,
    babelTransformerPath: require.resolve('react-native-svg-transformer'), // custom transformer
  },

  server: {
    ...defaultConfig.server,
    enhanceMiddleware: (middleware) => {
      return (req, res, next) => {
        if (req.url.startsWith('/assets/')) {
          try {
            const parsedUrl = url.parse(req.url);
            const assetPath = path.join(__dirname, decodeURIComponent(parsedUrl.pathname));
            const cleanPath = assetPath.replace(/\?.*$/, '');

            if (fs.existsSync(cleanPath)) {
              const fileContent = fs.readFileSync(cleanPath);
              res.setHeader('Content-Type', getContentType(cleanPath));
              res.setHeader('Cache-Control', 'public, max-age=31536000');
              res.end(fileContent);
              return;
            } else {
              console.error('Asset not found:', cleanPath);
            }
          } catch (error) {
            console.error('Asset loading error:', error);
          }
        }
        return middleware(req, res, next);
      };
    },
  },
};

function getContentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentTypes = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.mp4': 'video/mp4',
    '.m4v': 'video/x-m4v',
    '.mov': 'video/quicktime',
    '.ttf': 'font/ttf',
    '.otf': 'font/otf',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
  };
  return contentTypes[ext] || 'application/octet-stream';
}
