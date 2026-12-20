import { AudioPlayer } from "#lib/audio/reference-audio";
import { normalizePinyinSearch } from "#lib/data/pinyin";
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
	audioUnavailableId = $state<string | null>(null);
	stabilityMap = $state<Record<string, number>>({});
	private player = new AudioPlayer();

	get activeCategory(): CategoryMeta {
		const found = CATEGORIES.find((c) => c.key === this.selectedCategory);
		return found ?? (CATEGORIES[0] as CategoryMeta);
	}

	get filteredWords(): AnyWordBankItem[] {
		const rawQuery = this.searchQuery.trim().toLowerCase();
		const normalizedQuery = normalizePinyinSearch(this.searchQuery);
		const items = this.activeCategory.items;
		if (!rawQuery) return items;
		return items.filter(
			(item) =>
				item.characters.includes(rawQuery) ||
				item.pinyin.toLowerCase().includes(rawQuery) ||
				normalizePinyinSearch(item.pinyin).includes(normalizedQuery) ||
				item.syllables.join("").includes(normalizedQuery) ||
				item.en.toLowerCase().includes(rawQuery) ||
				item.es.toLowerCase().includes(rawQuery),
		);
	}

	async loadStability(): Promise<void> {
		try {
			const cards = await db.cards.where("itemType").equals("word").toArray();
			const map: Record<string, number> = {};
			for (const card of cards) {
				map[card.itemId] = Math.round(card.stability * 10) / 10;
			}
			this.stabilityMap = map;
		} catch {
			this.stabilityMap = {};
		}
	}

	async playAudio(item: AnyWordBankItem): Promise<void> {
		if (item.syllables.length === 0) return;
		this.audioUnavailableId = null;
		this.playingId = item.id;
		try {
			await this.player.play(
				item.syllables.map((syllable, idx) => ({
					syllable,
					tone: item.tones[idx] ?? 0,
				})),
			);
		} catch {
			this.audioUnavailableId = item.id;
		} finally {
			if (this.playingId === item.id) {
				this.playingId = null;
			}
		}
	}
}

export const wordMatrix = new WordMatrixState();
