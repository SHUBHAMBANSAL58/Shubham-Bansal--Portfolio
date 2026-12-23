/**
 * Formats the developer's current local wall-clock time (Asia/Kolkata by default)
 * using Intl.DateTimeFormat without external dependencies or fabricated values.
 */
export function formatDeveloperLocalTime(
  date: Date = new Date(),
  timeZone: string = 'Asia/Kolkata'
): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone,
    }).format(date);
    const label = timeZone === 'Asia/Kolkata' ? 'IST' : timeZone;
    return `${formatted.toUpperCase()} ${label}`;
  } catch {
    return '';
  }
}
