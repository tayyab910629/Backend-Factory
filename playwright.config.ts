import { defineConfig } from "@playwright/test";
import {mkdirSync} from "node:fs";mkdirSync("evidence",{recursive:true});
export default defineConfig({
	testDir: "tests/browser",
	workers: 1,
	timeout: 60000,
	use: {
		channel: process.platform === "win32" ? "chrome" : undefined,
		launchOptions: { args: ["--enable-unsafe-swiftshader"] },
	},
});
