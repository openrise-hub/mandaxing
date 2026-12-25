import type { Locale } from "#lib/i18n/types";

export function formatUnit(
	locale: Locale,
	count: number,
	singular: string,
	plural: string,
): string {
	return new Intl.PluralRules(locale).select(count) === "one"
		? singular
		: plural;
}

export function formatCount(
	locale: Locale,
	count: number,
	singular: string,
	plural: string,
): string {
	const formatted = new Intl.NumberFormat(locale).format(count);
	return `${formatted} ${formatUnit(locale, count, singular, plural)}`;
}
