import {
	ALL_STUDIO_CHARACTERS,
	type StudioCharacterEntry,
} from "#lib/data/word-banks";

export interface RadicalGroup {
	radical: string;
	meaningEn: string;
	meaningEs: string;
	characters: StudioCharacterEntry[];
}

export const RADICAL_GROUPS: readonly RadicalGroup[] = (() => {
	const groups = new Map<string, RadicalGroup>();

	for (const entry of ALL_STUDIO_CHARACTERS) {
		const radical = entry.breakdown?.radical?.trim();
		if (!radical) continue;
		const existing = groups.get(radical);
		if (existing) {
			existing.characters.push(entry);
		} else {
			groups.set(radical, {
				radical,
				meaningEn: entry.breakdown?.radicalMeaning.en ?? radical,
				meaningEs: entry.breakdown?.radicalMeaning.es ?? radical,
				characters: [entry],
			});
		}
	}

	return [...groups.values()].sort((a, b) => {
		if (b.characters.length !== a.characters.length) {
			return b.characters.length - a.characters.length;
		}
		return a.radical.localeCompare(b.radical);
	});
})();

export function getRadicalGroup(radical: string): RadicalGroup | null {
	return RADICAL_GROUPS.find((group) => group.radical === radical) ?? null;
}
