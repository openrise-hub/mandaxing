import { render } from "svelte/server";
import { beforeEach, describe, expect, it } from "vitest";
import HomeDashboard from "#lib/components/HomeDashboard.svelte";
import SettingsView from "#lib/components/SettingsView.svelte";
import { appView } from "#lib/state/app-view.svelte";

describe("Home Dashboard and View Navigation", () => {
	beforeEach(() => {
		appView.set("dashboard");
	});

	it("renders all six study modules cleanly without card subtitles or index badges", () => {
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
		expect(body).not.toContain("Spaced Repetition");
		expect(body).not.toContain("Pitch and Pronunciation");
		expect(body).not.toContain("border-l-6");
		expect(body).toContain("aria-labelledby=");
		expect(body).not.toContain('aria-label="Daily Review"');
		expect(body).toContain("<h1");
		expect(body).toContain("Guided Path");
		expect(body).toContain("Unit 1/16");
		expect(body).toContain("All 16 Units");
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
