import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import HomeDashboard from "#lib/components/HomeDashboard.svelte";
import MizigeVisual from "#lib/components/shapes/MizigeVisual.svelte";
import PerspectiveStripes from "#lib/components/shapes/PerspectiveStripes.svelte";
import ReaderVisual from "#lib/components/shapes/ReaderVisual.svelte";
import ReviewVisual from "#lib/components/shapes/ReviewVisual.svelte";
import SentenceVisual from "#lib/components/shapes/SentenceVisual.svelte";
import SerpentineRibbon from "#lib/components/shapes/SerpentineRibbon.svelte";
import TonesVisual from "#lib/components/shapes/TonesVisual.svelte";
import VocabularyVisual from "#lib/components/shapes/VocabularyVisual.svelte";

describe("retrofuturistic shape visual components", () => {
	it("renders decorative SVGs for all active shape components", () => {
		const components = [
			PerspectiveStripes,
			SerpentineRibbon,
			TonesVisual,
			MizigeVisual,
			SentenceVisual,
			VocabularyVisual,
			ReviewVisual,
			ReaderVisual,
		];

		for (const Component of components) {
			const { body } = render(Component);
			expect(body).toContain("<svg");
			expect(body).toContain('aria-hidden="true"');
		}
	});

	it("generates unique clipPath IDs across multiple ReviewVisual instances in one document", () => {
		const { body } = render(HomeDashboard);
		const ids = Array.from(body.matchAll(/clipPath id="([^"]+)"/g)).map(
			(match) => match[1],
		);

		expect(ids.length).toBeGreaterThanOrEqual(2);
		expect(new Set(ids).size).toBe(ids.length);
	});
});
