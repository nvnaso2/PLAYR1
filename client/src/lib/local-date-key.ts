export function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function dateKeyOrdinal(dateKey: string): number {
  const timestamp = Date.parse(`${dateKey}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)
    || !Number.isFinite(timestamp)
    || new Date(timestamp).toISOString().slice(0, 10) !== dateKey
  ) {
    throw new Error("A date key must be a valid YYYY-MM-DD value.");
  }
  return Math.floor(timestamp / 86_400_000);
}
