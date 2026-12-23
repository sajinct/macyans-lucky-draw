import {release} from "./scripts/pwa.mjs";
export default {
  env: {NEXT_PUBLIC_APP_VERSION:release},
  devIndicators: false,
  webpack(config) {
    if (process.env.LOW_DISK_BUILD) config.cache = false;
    return config;
  },
};
