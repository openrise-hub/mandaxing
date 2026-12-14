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

	test("displays front-page Guided Path strip while keeping all 6 study emblems", async ({
		page,
	}) => {
		await expect(
			page.getByText(/Guided Path · Unit 1\/16/i).filter({ visible: true }),
		).toBeVisible();
		await expect(
			page.getByRole("button", { name: /Start Unit 1/i }),
		).toBeVisible();
		await expect(
			page.getByRole("button", { name: "All 16 Units" }),
		).toBeVisible();
		await expect(
			page.getByRole("button", { name: "Daily Review", exact: true }),
		).toBeVisible();
		await expect(
			page.getByRole("button", { name: "Tones", exact: true }),
		).toBeVisible();
	});

	test("walks through Guided Course steps, persists progress, and hands off across modules", async ({
		page,
	}) => {
		await page.getByRole("button", { name: "All 16 Units" }).click();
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
		await expect(page.getByText("Correct answer!")).toBeVisible();
	});
});
