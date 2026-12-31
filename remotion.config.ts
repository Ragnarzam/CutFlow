/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(false);
Config.setDefaultPremountInSeconds(2);

// Linux/portable Dot: use existing Chromium instead of downloading a browser.
if (process.env.CUTFLOW_BROWSER_EXECUTABLE) {
  Config.setBrowserExecutable(process.env.CUTFLOW_BROWSER_EXECUTABLE);
}
