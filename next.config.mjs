export default {
  devIndicators: false,
  webpack(config) {
    if (process.env.LOW_DISK_BUILD) config.cache = false;
    return config;
  },
};
