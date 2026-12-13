import type { Grade } from "ts-fsrs";
import { ALL_WORD_BANK_ITEMS } from "#lib/data/word-banks";
import { db, type SRSCardRecord, type SRSItemType } from "#lib/db/database";
import {
	createNewFSRSCard,
	type ScheduledReview,
	scheduleReview,
} from "#lib/srs/scheduler";

export const DAILY_NEW_CARD_LIMIT = 20;

export interface DueCardsOptions {
	newCardLimit?: number | undefined;
	categoryItemIds?: ReadonlySet<string> | undefined;
}

async function countNewCardsIntroducedToday(now: Date): Promise<number> {
	const dayStart = new Date(now);
	dayStart.setHours(0, 0, 0, 0);
	const todayReviews = await db.reviews
		.where("reviewTime")
		.aboveOrEqual(dayStart)
		.toArray();
	if (todayReviews.length === 0) return 0;

	const countsByCard = new Map<number, number>();
	for (const review of todayReviews) {
		countsByCard.set(review.cardId, (countsByCard.get(review.cardId) ?? 0) + 1);
	}

	const cards = await db.cards.bulkGet([...countsByCard.keys()]);
	let introduced = 0;
	for (const card of cards) {
		if (!card || card.id === undefined) continue;
		const todayCount = countsByCard.get(card.id) ?? 0;
		if (card.reps > 0 && card.reps <= todayCount) {
			introduced += 1;
		}
	}
	return introduced;
}

export async function getDueCards(
	now = new Date(),
	options: DueCardsOptions = {},
): Promise<SRSCardRecord[]> {
	let due = await db.cards.where("due").belowOrEqual(now).sortBy("due");
	if (options.categoryItemIds) {
		const allowed = options.categoryItemIds;
		due = due.filter(
			(card) => card.itemType === "word" && allowed.has(card.itemId),
		);
	}
	if (options.newCardLimit === undefined) {
		return due;
	}

	const reviewAndLearning: SRSCardRecord[] = [];
	const newCards: SRSCardRecord[] = [];
	for (const card of due) {
		if (card.state === 0) {
			newCards.push(card);
		} else {
			reviewAndLearning.push(card);
		}
	}

	const introducedToday = await countNewCardsIntroducedToday(now);
	const remainingNewSlots = Math.max(0, options.newCardLimit - introducedToday);
	return [...reviewAndLearning, ...newCards.slice(0, remainingNewSlots)];
}

export async function initializeWordCards(now = new Date()): Promise<number> {
	return db.transaction("rw", [db.cards], async () => {
		const existing = new Set(
			(await db.cards.where("itemType").equals("word").toArray()).map(
				(card) => card.itemId,
			),
		);
		const missing = ALL_WORD_BANK_ITEMS.filter(
			(item) => !existing.has(item.id),
		);
		await db.cards.bulkAdd(
			missing.map((item) => createNewFSRSCard("word", item.id, now)),
		);
		return missing.length;
	});
}

export async function ensureCard(
	itemType: SRSItemType,
	itemId: string,
	now = new Date(),
): Promise<SRSCardRecord> {
	return db.transaction("rw", [db.cards], async () => {
		const existing = await db.cards
			.where("[itemType+itemId]")
			.equals([itemType, itemId])
			.first();
		if (existing) {
			return existing;
		}
		const card = createNewFSRSCard(itemType, itemId, now);
		card.id = await db.cards.add(card);
		return card;
	});
}

export async function submitReview(
	card: SRSCardRecord,
	rating: Grade,
	now = new Date(),
): Promise<ScheduledReview> {
	const scheduled = scheduleReview(card, rating, now);
	await db.transaction("rw", [db.cards, db.reviews], async () => {
		if (scheduled.card.id === undefined) {
			scheduled.card.id = await db.cards.add(scheduled.card);
		} else {
			await db.cards.put(scheduled.card);
		}
		await db.reviews.add({
			cardId: scheduled.card.id ?? 0,
			reviewTime: scheduled.reviewTime,
			rating: Number(rating) as 1 | 2 | 3 | 4,
		});
	});
	return scheduled;
}
