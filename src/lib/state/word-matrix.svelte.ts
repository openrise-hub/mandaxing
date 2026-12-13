import { AudioPlayer } from "#lib/audio/reference-audio";
import {
	type AnyWordBankItem,
	WORD_BANKS,
	type WordBankDefinition,
	type WordCategory,
} from "#lib/data/word-banks";
import { db } from "#lib/db/database";

export type { WordCategory };
export type CategoryMeta = WordBankDefinition;
export const CATEGORIES: readonly CategoryMeta[] = WORD_BANKS;

class WordMatrixState {
	selectedCategory = $state<WordCategory>("pronouns");
	searchQuery = $state("");
	playingId = $state<string | null>(null);
	stabilityMap = $state<Record<string, number>>({});
	private player = new AudioPlayer();

	get activeCategory(): CategoryMeta {
		const found = CATEGORIES.find((c) => c.key === this.selectedCategory);
		return found ?? (CATEGORIES[0] as CategoryMeta);
	}

	get filteredWords(): AnyWordBankItem[] {
		const query = this.searchQuery.trim().toLowerCase();
		const items = this.activeCategory.items;
		if (!query) return items;
		return items.filter(
			(item) =>
				item.characters.includes(query) ||
				item.pinyin.toLowerCase().includes(query) ||
				item.en.toLowerCase().includes(query) ||
				item.es.toLowerCase().includes(query),
		);
	}

	async loadStability(): Promise<void> {
		try {
			const cards = await db.cards.toArray();
			const map: Record<string, number> = {};
			for (const c of cards) {
				map[c.itemId] = Math.round(c.stability * 10) / 10;
			}
			this.stabilityMap = map;
		} catch {
			this.stabilityMap = {};
		}
	}

	async playAudio(item: AnyWordBankItem): Promise<void> {
		if (item.syllables.length === 0) return;
		this.playingId = item.id;
		try {
			await this.player.play(
				item.syllables.map((syllable, idx) => ({
					syllable,
					tone: item.tones[idx] ?? 0,
				})),
			);
		} catch {
			return;
		} finally {
			if (this.playingId === item.id) {
				this.playingId = null;
			}
		}
	}
}

export const wordMatrix = new WordMatrixState();
