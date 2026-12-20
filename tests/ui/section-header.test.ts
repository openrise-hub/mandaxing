import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import SectionHeader from "#lib/components/SectionHeader.svelte";

describe("SectionHeader component", () => {
	it("renders heading, subtitle, back button, and decorative tone stripes", () => {
		const { body } = render(SectionHeader, {
			props: {
				title: "Pinyin and Tones",
				subtitle: "Listen and match pitch",
				backLabel: "Home",
				onBack: () => {},
			},
		});

		expect(body).toContain("<h1");
		expect(body).toContain("Pinyin and Tones");
		expect(body).toContain("Listen and match pitch");
		expect(body).toContain("Home");
		expect(body).toContain("bg-tone-1");
		expect(body).toContain("bg-tone-4");
	});
});
