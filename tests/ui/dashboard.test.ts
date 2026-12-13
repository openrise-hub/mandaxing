import { render } from "svelte/server";
import { beforeEach, describe, expect, it } from "vitest";
import HomeDashboard from "#lib/components/HomeDashboard.svelte";
import SettingsView from "#lib/components/SettingsView.svelte";
import { appView } from "#lib/state/app-view.svelte";

describe("Home Dashboard and View Navigation", () => {
	beforeEach(() => {
		appView.set("dashboard");
	});

	it("renders all six study modules with subtitles and accessible relationships", () => {
		const { body } = render(HomeDashboard);
		for (const title of [
			"Daily Review",
			"Tones",
			"Hanzi",
			"Sentences",
			"Vocabulary",
			"Graded Reader",
		]) {
			expect(body).toContain(title);
		}
		for (const subtitle of [
			"Spaced Repetition",
			"Pitch and Pronunciation",
			"Character Stroke Writing",
			"Syntax Assembly",
			"Core Word Banks",
			"Synchronized Audio Texts",
		]) {
			expect(body).toContain(subtitle);
		}
		expect(body).toContain("aria-labelledby=");
		expect(body).toContain("aria-describedby=");
		expect(body).not.toContain('aria-label="Daily Review"');
		expect(body).toContain("Guided Path");
		expect(body).toContain("All 8 Units");
		expect(body).toContain('role="progressbar"');
	});

	it("renders SettingsView with language toggles and keyboard-reachable backup import", () => {
		const { body } = render(SettingsView);
		expect(body).toContain("Settings and Data");
		expect(body).toContain('data-slot="toggle-group"');
		expect(body).toContain("Export JSON");
		expect(body).toContain("Import JSON");
		expect(body).toContain('tabindex="-1"');
	});

	it("initializes with dashboard as default view", () => {
		expect(appView.current).toBe("dashboard");
	});

	it("transitions to study views and returns to dashboard", () => {
		appView.set("lab");
		expect(appView.current).toBe("lab");

		appView.set("studio");
		expect(appView.current).toBe("studio");

		appView.set("sentences");
		expect(appView.current).toBe("sentences");

		appView.set("matrix");
		expect(appView.current).toBe("matrix");

		appView.set("review");
		expect(appView.current).toBe("review");

		appView.set("reader");
		expect(appView.current).toBe("reader");

		appView.set("settings");
		expect(appView.current).toBe("settings");

		appView.set("dashboard");
		expect(appView.current).toBe("dashboard");
	});
});
