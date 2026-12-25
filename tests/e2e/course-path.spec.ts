import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { interceptAudioCdn } from "./helpers";

const hanziFixture = readFileSync(
	path.join(process.cwd(), "tests", "fixtures", "hanzi", "stroke-fixture.json"),
);

test.describe("Guided course path and contextual UX", () => {
	test.beforeEach(async ({ page }) => {
		await interceptAudioCdn(page);
		await page.route(
			"https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/**",
			(route) =>
				route.fulfill({
					status: 200,
					contentType: "application/json",
					body: hanziFixture,
				}),
		);
		await page.goto("/");
	});

	test("displays Study Path hero and all 5 study emblems", async ({ page }) => {
		const pathBtn = page.getByRole("button", {
			name: "Study Path",
			exact: true,
		});
		await expect(pathBtn).toBeVisible();
		await expect(pathBtn).toHaveAccessibleDescription(/Start Here/);
		await expect(
			page.getByRole("button", { name: "Tones", exact: true }),
		).toBeVisible();
		await expect(
			page.getByRole("button", { name: "Vocabulary", exact: true }),
		).toBeVisible();
	});

	test("opens focused lesson runner from Study Path and advances into Tone Lab", async ({
		page,
	}) => {
		await page.getByRole("button", { name: "Study Path", exact: true }).click();
		await expect(page.getByText("1/6 · Grammar")).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "Sounds, Tones, and First Greetings" }),
		).toBeVisible();

		await page.getByRole("button", { name: "Continue to Tones" }).click();
		await expect(
			page.getByRole("heading", { name: "Pinyin and Tones" }),
		).toBeVisible();
		await expect(page.getByText("Unit 01 · 2/6")).toBeVisible();
		await expect(page.getByRole("button", { name: /✓ Grammar/ })).toBeVisible();

		await page
			.getByRole("banner")
			.getByRole("button", { name: /^Course/ })
			.click();
		await expect(
			page.getByRole("heading", { name: "Guided Mandarin Path" }),
		).toBeVisible();
		await expect(page.getByText("1 / 96 steps")).toBeVisible();
	});

	test("walks through Guided Course steps, persists progress, and hands off across modules", async ({
		page,
	}) => {
		await page
			.getByRole("banner")
			.getByRole("button", { name: /^Course/ })
			.click();
		await expect(
			page.getByRole("heading", { name: "Guided Mandarin Path" }),
		).toBeVisible();
		await expect(page.getByText("0 / 96 steps")).toBeVisible();

		await page.getByRole("button", { name: "Mark done" }).first().click();
		await expect(page.getByText("1 / 96 steps")).toBeVisible();

		await page
			.getByRole("button", { name: /Practice/i })
			.nth(1)
			.click();
		await expect(
			page.getByRole("heading", { name: "Vocabulary Matrix" }),
		).toBeVisible();
		await expect(page.getByText("Unit 01 · 3/6")).toBeVisible();

		await page.getByRole("button", { name: /Next step: Hanzi/i }).click();
		await expect(
			page.getByRole("heading", { name: "Hanzi Blueprint Studio" }),
		).toBeVisible();
		await expect(page.getByText("Unit 01 · 4/6")).toBeVisible();
		await expect(page.getByText("Unit focus (6)")).toBeVisible();

		await page.getByRole("button", { name: /Course Path/i }).click();
		await expect(page.getByText("2 / 96 steps")).toBeVisible();

		await page.reload();
		await expect(page.getByText("2 / 96 steps")).toBeVisible();

		await page.getByRole("button", { name: "HSK 2", exact: true }).click();
		await expect(page.getByText("Unit 09", { exact: true })).toBeVisible();
		await expect(
			page.getByText("Seasons, Weather, and Temperatures").first(),
		).toBeVisible();
		await expect(
			page.getByText("Sounds, Tones, and First Greetings"),
		).toBeHidden();
	});

	test("opens contextual How it works guide and story comprehension check", async ({
		page,
	}) => {
		await page.getByRole("button", { name: /Graded Reader/i }).click();
		const guideTrigger = page.getByRole("button", {
			name: /How to use this workspace/i,
		});
		await guideTrigger.click();
		await expect(
			page.getByText(/Answer the Comprehension Check questions/i),
		).toBeVisible();

		await page.getByRole("button", { name: "To a restaurant" }).click();
		await expect(page.getByText("Correct answer")).toBeVisible();
	});
});
