const ISO_TIMESTAMP_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})[Tt ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(Z|z|([+-])(\d{2})(?::?(\d{2}))?)$/;

/**
 * Parses strict ISO-8601 or Postgres timestamptz strings into epoch ms
 * with explicit calendar validation across V8 and JavaScriptCore.
 */
export function parseIsoTimestampMs(ts?: string | null): number | null {
  if (!ts || typeof ts !== "string") return null;
  const match = ISO_TIMESTAMP_PATTERN.exec(ts.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] ? Number(match[6]) : 0;
  const fracMs = match[7] ? Number(match[7].slice(0, 3).padEnd(3, "0")) : 0;

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null;
  }

  let tzOffsetMs = 0;
  const tzSign = match[9];
  if (tzSign) {
    const tzHour = Number(match[10]);
    const tzMin = match[11] ? Number(match[11]) : 0;
    if (tzHour < 0 || tzHour > 23 || tzMin < 0 || tzMin > 59) return null;
    tzOffsetMs = (tzSign === "+" ? 1 : -1) * (tzHour * 60 + tzMin) * 60_000;
  }

  const utcDate = new Date(0);
  utcDate.setUTCFullYear(year, month - 1, day);
  utcDate.setUTCHours(hour, minute, second, fracMs);

  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return null;
  }

  const epochMs = utcDate.getTime() - tzOffsetMs;
  return Number.isFinite(epochMs) ? epochMs : null;
}

export function normalizeIsoTimestamp(ts?: string | null): string | undefined {
  const ms = parseIsoTimestampMs(ts);
  return ms !== null ? new Date(ms).toISOString() : undefined;
}

export function isTimestampAfter(
  candidate?: string | null,
  baseline?: string | null,
): boolean {
  const candMs = parseIsoTimestampMs(candidate);
  const baseMs = parseIsoTimestampMs(baseline);
  if (candMs !== null && baseMs !== null) return candMs > baseMs;
  if (candMs !== null && baseMs === null) return true;
  if (candMs === null && baseMs !== null) return false;
  return (candidate ?? "") > (baseline ?? "");
}
