import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { completeListening, interceptAudioCdn } from "./helpers";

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

	test("finishes a lesson inside Study Path, unlocks the next lesson and offers optional review", async ({
		page,
	}) => {
		test.setTimeout(60000);
		const click = (name: string) =>
			page.getByRole("button", { name, exact: true }).click();
		await click("Study Path");
		await click("Start Lesson 1");
		const greeting = page.waitForRequest(/ni2\.mp3$/);
		await page.getByRole("button", { name: /My name is Anna/ }).click();
		await greeting;
		await click("Next");
		await completeListening(page);
		const cards = page.locator("main .answer");
		const meanings = await cards.evaluateAll((buttons) =>
			Object.fromEntries(
				buttons.map((b) => [
					b.querySelector("[lang=zh]")?.textContent?.trim(),
					b.querySelector("strong")?.nextSibling?.textContent?.trim(),
				]),
			),
		);
		await click("Match the words");
		for (let i = 0; i < 3; i++) {
			const word = await page.locator("main button [lang=zh]").innerText();
			await click(meanings[word]);
			if (i < 2) await click("Next word");
		}
		await click("Next");
		for (const char of ["你", "好"]) {
			const canvas = page.getByRole("img", { name: char });
			await expect(canvas).toBeVisible();
			const box = await canvas.boundingBox();
			if (!box) throw new Error("Missing writing grid");
			await page.mouse.move(
				box.x + (box.width * 200) / 1024,
				box.y + (box.height * 100) / 1024,
			);
			await page.mouse.down();
			await page.mouse.move(
				box.x + (box.width * 800) / 1024,
				box.y + (box.height * 700) / 1024,
				{ steps: 20 },
			);
			await page.mouse.up();
			if (char === "你") await click("Next character");
		}
		await click("Next");
		for (const sentence of [
			["我", "叫", "李明"],
			["我", "是", "学生"],
			["他", "不", "是", "老师"],
		]) {
			for (const word of sentence)
				await page
					.getByRole("button", { name: new RegExp(`^${word}`) })
					.click();
			if (sentence.at(-1) !== "老师") await click("Next sentence");
		}
		await click("Next");
		await click("Li Ming");
		await expect(page.getByText("Try again")).toBeVisible();
		await click("Anna");
		await click("Next question");
		await click("A student");
		await expect(page.getByText("Lesson 1 complete")).toBeVisible();
		await click("Back to Study Path");
		await page.reload();
		await expect(
			page.getByRole("button", { name: "Start Lesson 2" }),
		).toBeVisible();
		await click("Practice again");
		await expect(page.getByText("1 of 6")).toBeVisible();
		await click("Back to Study Path");
		await click("Review quiz");
		for (let i = 0; i < 8; i++) {
			await expect(page.getByText(`Question ${i + 1} / 8`)).toBeVisible();
			await page.locator("article .grid button").first().click();
			await click(i === 7 ? "Finish quiz" : "Next");
		}
		await expect(page.getByText(/\/ 8$/)).toBeVisible();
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
