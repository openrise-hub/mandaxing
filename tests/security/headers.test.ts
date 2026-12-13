import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

describe("CSP, fonts, metadata, and security headers", () => {
	it("loads no external Google Fonts and defines document title and description", () => {
		const html = readFileSync(path.join(root, "src", "app.html"), "utf8");
		expect(html).not.toContain("fonts.googleapis.com");
		expect(html).not.toContain("fonts.gstatic.com");
		expect(html).toMatch(/<title>.+<\/title>/);
		expect(html).toMatch(/<meta\s+name="description"\s+content=".+"\s*\/>/);
	});

	it("self-hosts DM Mono 400 alongside 500 in layout.css", () => {
		const css = readFileSync(
			path.join(root, "src", "routes", "layout.css"),
			"utf8",
		);
		expect(css).toContain('@import "@fontsource/dm-mono/400.css";');
		expect(css).toContain('@import "@fontsource/dm-mono/500.css";');
	});

	it("ships a Mandaxing brand favicon instead of the default Svelte logo", () => {
		const svg = readFileSync(
			path.join(root, "src", "lib", "assets", "favicon.svg"),
			"utf8",
		);
		expect(svg).not.toContain("svelte-logo");
		expect(svg).toContain("<svg");
	});

	it("configures Referrer-Policy and Strict-Transport-Security in vercel.json", () => {
		const vercel = JSON.parse(
			readFileSync(path.join(root, "vercel.json"), "utf8"),
		) as {
			headers: Array<{ headers: Array<{ key: string; value: string }> }>;
		};
		const keys = new Map(
			vercel.headers.flatMap((entry) =>
				entry.headers.map((header) => [header.key, header.value] as const),
			),
		);
		expect(keys.get("Referrer-Policy")).toBeTruthy();
		expect(keys.get("Strict-Transport-Security")).toContain("max-age=");
	});
});
