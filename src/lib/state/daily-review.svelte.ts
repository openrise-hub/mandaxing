import { type Grade, Rating } from "ts-fsrs";
import { AudioPlayer } from "#lib/audio/reference-audio";
import {
	type AnyWordBankItem,
	CHARACTER_DETAILS_MAP,
	getCategoryItemIds,
	hasBreakdown,
	WORD_BANK_BY_ID,
	type WordCategory,
} from "#lib/data/word-banks";
import type { SRSCardRecord } from "#lib/db/database";
import {
	DAILY_NEW_CARD_LIMIT,
	getDueCards,
	initializeWordCards,
	submitReview,
} from "#lib/srs/queue";
import { previewRatings, type RatingPreview } from "#lib/srs/scheduler";
import type { ComponentBreakdown } from "#lib/types/catalogs";

export interface ReviewCardView {
	card: SRSCardRecord;
	characters: string;
	pinyin: string | null;
	en: string | null;
	es: string | null;
	breakdown: ComponentBreakdown | null;
	syllables: string[];
	tones: number[];
}

export type ReviewStatus = "idle" | "loading" | "offline";

function firstBreakdown(item: AnyWordBankItem): ComponentBreakdown | null {
	if (!hasBreakdown(item)) return null;
	return item.breakdown[0] ?? null;
}

export function toReviewCardView(card: SRSCardRecord): ReviewCardView | null {
	if (card.itemType === "word") {
		const item = WORD_BANK_BY_ID.get(card.itemId);
		if (!item) return null;
		return {
			card,
			characters: item.characters,
			pinyin: item.pinyin,
			en: item.en,
			es: item.es,
			breakdown: firstBreakdown(item),
			syllables: item.syllables,
			tones: item.tones,
		};
	}
	const details = CHARACTER_DETAILS_MAP.get(card.itemId);
	return {
		card,
		characters: card.itemId,
		pinyin: details?.pinyin || null,
		en: details?.en || null,
		es: details?.es || null,
		breakdown: details?.breakdown ?? null,
		syllables: details?.syllable ? [details.syllable] : [],
		tones: details?.syllable ? [details.tone] : [],
	};
}

class DailyReview {
	status = $state<ReviewStatus>("idle");
	queue = $state<ReviewCardView[]>([]);
	categoryFilter = $state<WordCategory | null>(null);
	revealed = $state(false);
	submitting = $state(false);
	playing = $state(false);
	audioUnavailable = $state(false);
	private player = new AudioPlayer();

	get current(): ReviewCardView | undefined {
		return this.queue[0];
	}

	get dueCount(): number {
		return this.queue.length;
	}

	get previews(): RatingPreview[] {
		const current = this.current;
		return current ? previewRatings(current.card) : [];
	}

	setCategoryFilter(category: WordCategory | null): void {
		this.categoryFilter = category;
		this.revealed = false;
		this.audioUnavailable = false;
	}

	async clearCategoryFilter(): Promise<void> {
		this.setCategoryFilter(null);
		await this.refresh();
	}

	private async refresh(): Promise<void> {
		const due = await getDueCards(new Date(), {
			newCardLimit: this.categoryFilter ? undefined : DAILY_NEW_CARD_LIMIT,
			categoryItemIds: this.categoryFilter
				? getCategoryItemIds(this.categoryFilter)
				: undefined,
		});
		this.queue = due.flatMap((card) => {
			const view = toReviewCardView(card);
			return view ? [view] : [];
		});
	}

	async init(): Promise<void> {
		this.status = "loading";
		try {
			await initializeWordCards();
			await this.refresh();
			this.status = "idle";
		} catch {
			this.status = "offline";
		}
	}

	async rehydrate(): Promise<void> {
		try {
			await this.refresh();
			this.revealed = false;
			this.audioUnavailable = false;
			this.status = "idle";
		} catch {
			this.status = "offline";
		}
	}

	reveal(): void {
		if (this.current) {
			this.revealed = true;
		}
	}

	async grade(rating: Grade): Promise<void> {
		const current = this.current;
		if (!current || this.submitting || !this.revealed) return;
		this.submitting = true;
		try {
			const scheduled = await submitReview(current.card, rating);
			const rest = this.queue.slice(1);
			if (rating === Rating.Again) {
				const requeued = toReviewCardView(scheduled.card);
				this.queue = requeued ? [...rest, requeued] : rest;
			} else {
				this.queue = rest;
			}
			this.revealed = false;
			this.audioUnavailable = false;
		} catch {
			this.status = "offline";
		} finally {
			this.submitting = false;
		}
	}

	async playAudio(): Promise<void> {
		const current = this.current;
		if (!current || current.syllables.length === 0) return;
		this.audioUnavailable = false;
		this.playing = true;
		try {
			await this.player.play(
				current.syllables.map((syllable, index) => ({
					syllable,
					tone: current.tones[index] ?? 0,
				})),
			);
		} catch {
			this.audioUnavailable = true;
		} finally {
			this.playing = this.player.playing;
		}
	}
}

export const review = new DailyReview();
