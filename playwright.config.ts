import { defineConfig } from "@playwright/test";
import {mkdirSync} from "node:fs";mkdirSync("evidence",{recursive:true});
export default defineConfig({
	testDir: "tests/browser",
	workers: 1,
	timeout: process.env.CI ? 240000 : 60000,
	expect: {timeout: process.env.CI ? 30000 : 5000},
	use: {
		channel: process.platform === "win32" && !process.env.CI ? "chrome" : undefined,
		screenshot: "only-on-failure",
		launchOptions: { args: ["--enable-unsafe-swiftshader","--disable-gpu-watchdog"] },
	},
});
