import { format, formatDistanceToNowStrict, parseISO } from 'date-fns';

export function formatDateRange(start: string, end: string): string {
  const s = parseISO(start);
  const e = parseISO(end);
  if (start === end) return format(s, 'd MMM yyyy');
  if (s.getFullYear() === e.getFullYear()) return `${format(s, 'd MMM')} – ${format(e, 'd MMM yyyy')}`;
  return `${format(s, 'd MMM yyyy')} – ${format(e, 'd MMM yyyy')}`;
}

export const formatDay = (day: string): string => format(parseISO(day), 'EEE, d MMM');

export const timeAgo = (iso: string): string => `${formatDistanceToNowStrict(parseISO(iso))} ago`;

export const labelize = (value: string): string => value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ');

export const splitList = (text: string): string[] =>
  text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
