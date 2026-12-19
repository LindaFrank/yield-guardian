type ProfileLike = {
  yearLow?: unknown;
  yearLowAsOf?: unknown;
  range?: unknown;
  [key: string]: unknown;
} | null | undefined;

function positiveNumber(value: unknown): number | undefined {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

/** Read the 52-week low from a company profile without using its live price. */
export function profileYearLow(profile: ProfileLike): number | undefined {
  const direct = positiveNumber(profile?.yearLow);
  if (direct !== undefined) return direct;

  const range = profile?.range;
  if (typeof range === 'string') {
    const match = range.trim().match(/^\s*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*$/);
    return match ? positiveNumber(match[1]) : undefined;
  }

  if (range && typeof range === 'object') {
    const values = range as Record<string, unknown>;
    return positiveNumber(values.low ?? values.min ?? values.yearLow);
  }

  return undefined;
}

/** Commercial lows belong to one completed trading date, not to the cache row forever. */
export function commercialYearLowNeedsRefresh(profile: ProfileLike, completedDate: string): boolean {
  return profileYearLow(profile) === undefined || profile?.yearLowAsOf !== completedDate;
}

/** Merge company details without letting an older direct yearLow hide the refreshed range. */
export function mergeRefreshedProfile(
  profile: ProfileLike,
  fetchedProfile: ProfileLike,
  completedDate: string,
): Record<string, unknown> {
  const refreshedYearLow = profileYearLow(fetchedProfile);
  return {
    ...profile,
    ...fetchedProfile,
    ...(refreshedYearLow !== undefined
      ? { yearLow: refreshedYearLow, yearLowAsOf: completedDate }
      : {}),
  };
}
