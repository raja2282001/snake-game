module.exports = {
  globDirectory: "build/",
  globPatterns: ["**/*.{html,js,css,png,json}"],
  swDest: "build/sw.js",
  runtimeCaching: [
    {
      urlPattern: /.*/,
      handler: "NetworkFirst",
      options: {
        cacheName: "offline-cache",
        expiration: { maxEntries: 100 },
      },
    },
  ],
};
