export interface IntervalUnits {
	lessThanAMinute: string;
	minutesUnit: string;
	hourUnit: string;
	hoursUnit: string;
	dayUnit: string;
	daysUnit: string;
}

export function formatReviewInterval(
	minutes: number,
	units: IntervalUnits,
): string {
	if (minutes < 1) return units.lessThanAMinute;
	if (minutes < 60) {
		return `${Math.round(minutes)} ${units.minutesUnit}`;
	}
	if (minutes < 1440) {
		const hours = Math.round(minutes / 60);
		if (hours >= 24) {
			return `1 ${units.dayUnit}`;
		}
		return `${hours} ${hours === 1 ? units.hourUnit : units.hoursUnit}`;
	}
	const days = Math.round(minutes / 1440);
	return `${days} ${days === 1 ? units.dayUnit : units.daysUnit}`;
}
