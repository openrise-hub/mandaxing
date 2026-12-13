import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT || 4173);
const baseURL = `http://localhost:${port}`;

const audioFixture = path
	.join(process.cwd(), "tests", "fixtures", "audio", "sine-220hz.wav")
	.split(path.sep)
	.join("/");

export default defineConfig({
	testDir: "./tests/e2e",
	fullyParallel: false,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? "github" : "list",
	use: {
		baseURL,
		trace: "retain-on-failure",
		permissions: ["microphone"],
		launchOptions: {
			args: [
				"--use-fake-ui-for-media-stream",
				"--use-fake-device-for-media-stream",
				`--use-file-for-fake-audio-capture=${audioFixture}`,
				"--autoplay-policy=no-user-gesture-required",
			],
		},
	},
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command: process.env.CI
			? `pnpm build && pnpm preview --port ${port} --strictPort`
			: `corepack pnpm build && corepack pnpm preview --port ${port} --strictPort`,
		url: baseURL,
		reuseExistingServer: !process.env.CI && !process.env.PLAYWRIGHT_PORT,
		timeout: 180_000,
	},
});
