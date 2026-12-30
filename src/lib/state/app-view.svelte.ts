import { tick } from "svelte";
import { browser } from "$app/env";

const views = [
	"dashboard",
	"course",
	"lab",
	"studio",
	"sentences",
	"matrix",
	"reader",
	"settings",
] as const;
export type AppView = (typeof views)[number];

function readRoute() {
	const route = window.location.hash.slice(1);
	return views.includes(route as AppView) ||
		/^course\/(progress|\d+\/([1-6]|quiz))$/.test(route)
		? route
		: "dashboard";
}

class AppViewStore {
	route = $state(browser ? readRoute() : "dashboard");
	get current() {
		return this.route.split("/")[0] as AppView;
	}
	constructor() {
		if (browser) {
			const sync = () => {
				const route = readRoute();
				if (this.route === route) return;
				this.route = route;
				void this.focusView();
			};
			window.addEventListener("popstate", sync);
			window.addEventListener("hashchange", sync);
		}
	}
	private async focusView() {
		await tick();
		window.scrollTo(0, 0);
		document.querySelector<HTMLElement>("main")?.focus({ preventScroll: true });
	}
	private navigate(route: string, replace = false) {
		if (route === this.route) return;
		if (browser) {
			const url =
				route === "dashboard"
					? location.pathname + location.search
					: `#${route}`;
			const state = {
				...history.state,
				mandaxingFrom: replace ? history.state?.mandaxingFrom : this.route,
			};
			if (replace) history.replaceState(state, "", url);
			else history.pushState(state, "", url);
		}
		this.route = route;
		if (browser) void this.focusView();
	}
	set(view: AppView) {
		if (view === "course" && this.route.startsWith("course/")) this.path();
		else this.navigate(view);
	}
	lesson(order: number, part: number | "quiz", replace = false) {
		this.navigate(`course/${order}/${part}`, replace);
	}
	progress() {
		this.navigate("course/progress");
	}
	path() {
		if (browser && history.state?.mandaxingFrom === "course") history.back();
		else this.navigate("course", true);
	}
	back() {
		if (browser && history.state?.mandaxingFrom) history.back();
		else this.navigate("dashboard", true);
	}
}
export const appView = new AppViewStore();
