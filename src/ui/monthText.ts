import { formatCents } from '../domain/money';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "February" for a YYYY-MM month. */
export const monthOnly = (month: string) => MONTHS[Number(month.slice(5)) - 1];
/** "February 2027". */
export const monthName = (month: string) => `${monthOnly(month)} ${month.slice(0, 4)}`;
/** The change from last month, in words. */
export const change = (now: number, before: number) =>
  now === before ? 'same as last month' : `${formatCents(Math.abs(now - before))} ${now > before ? 'more' : 'less'} than last month`;
