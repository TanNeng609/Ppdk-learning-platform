/** "45 sec", "12 min" or "1 h 5 min". */
export function formatTime(totalSec: number): string {
  if (totalSec < 60) return `${totalSec} sec`;
  const minutes = Math.round(totalSec / 60);
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ''}`;
}

export function formatWhen(iso: string | null): string {
  if (!iso) return 'Not yet';
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatAccuracy(value: number | null): string {
  return value === null ? 'No results' : `${value}%`;
}

export function countOf(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}
