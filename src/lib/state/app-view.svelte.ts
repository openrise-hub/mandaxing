import { browser } from "$app/env";

export type AppView =
	| "dashboard"
	| "course"
	| "lab"
	| "studio"
	| "sentences"
	| "matrix"
	| "review"
	| "reader"
	| "settings";

const VALID_VIEWS = new Set<AppView>([
	"dashboard",
	"course",
	"lab",
	"studio",
	"sentences",
	"matrix",
	"review",
	"reader",
	"settings",
]);

function parseHashView(hash: string): AppView {
	const cleaned = hash.replace(/^#/, "").trim() as AppView;
	return VALID_VIEWS.has(cleaned) ? cleaned : "dashboard";
}

class AppViewStore {
	current = $state<AppView>(
		browser ? parseHashView(window.location.hash) : "dashboard",
	);

	constructor() {
		if (browser) {
			const syncFromLocation = () => {
				this.current = parseHashView(window.location.hash);
			};
			window.addEventListener("popstate", syncFromLocation);
			window.addEventListener("hashchange", syncFromLocation);
		}
	}

	set(view: AppView): void {
		if (this.current === view) return;
		this.current = view;
		if (browser) {
			const nextUrl =
				view === "dashboard"
					? `${window.location.pathname}${window.location.search}`
					: `#${view}`;
			window.history.pushState({ view }, "", nextUrl);
		}
	}
}

export const appView = new AppViewStore();
