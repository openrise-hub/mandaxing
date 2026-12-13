import { expect, test } from "@playwright/test";
import { interceptAudioCdn } from "./helpers";

test.describe("Pinyin sound chart and tone sandhi trainer", () => {
	test("explores Pinyin Sound Chart cells and tones without mobile overflow", async ({
		page,
	}) => {
		await interceptAudioCdn(page);
		await page.goto("/");
		await page.getByRole("button", { name: "Tones", exact: true }).click();

		await page.getByRole("button", { name: "Pinyin Chart" }).click();
		await expect(
			page.getByRole("heading", { name: "Interactive Pinyin Sound Chart" }),
		).toBeVisible();

		await page.getByRole("button", { name: "j / q / x" }).click();
		await page.getByRole("button", { name: "ju", exact: true }).click();
		await expect(page.getByRole("button", { name: /jū/ })).toBeVisible();
		await expect(page.getByRole("button", { name: /jù/ })).toBeVisible();

		await page.setViewportSize({ width: 390, height: 844 });
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth,
		);
		expect(overflow).toBeLessThanOrEqual(0);
	});

	test("filters Tone Sandhi rules and grades Practice Quiz answers", async ({
		page,
	}) => {
		await interceptAudioCdn(page);
		await page.goto("/");
		await page.getByRole("button", { name: "Tones", exact: true }).click();

		await page.getByRole("button", { name: "Tone Sandhi" }).click();
		await expect(
			page.getByRole("heading", { name: "Tone Sandhi Trainer" }),
		).toBeVisible();

		await page.getByRole("button", { name: "Practice Quiz" }).click();
		await page.getByRole("button", { name: "3 + 3 -> 2 + 3" }).click();
		await expect(page.getByText("你好")).toBeVisible();

		await page.getByRole("button", { name: "T2 + T3" }).first().click();
		await expect(page.getByText(/Correct shift: T2 \+ T3/)).toBeVisible();
	});
});
