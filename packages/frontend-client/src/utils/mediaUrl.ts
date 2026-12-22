/**
 * Single media URL resolver so a CDN base URL can be swapped in later
 * without changing any activity or component code.
 */
const MEDIA_BASE = import.meta.env.VITE_MEDIA_BASE_URL ?? '/assets';

export function mediaUrl(relativePath: string): string {
  if (!relativePath) return '';
  if (
    relativePath.startsWith('http://') ||
    relativePath.startsWith('https://') ||
    relativePath.startsWith('/')
  ) {
    return relativePath;
  }
  return `${MEDIA_BASE}/${relativePath}`;
}
