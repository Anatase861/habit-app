// 台北時區日期工具。日期一律用 "YYYY-MM-DD" 字串表示。

const TZ = 'Asia/Taipei';

const ymdFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** 取得某個時間點在台北的日期（預設現在） */
export function toTaipeiDate(d: Date = new Date()): string {
  return ymdFormatter.format(d);
}

function parse(date: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** 日期加減天數，會正確處理跨月、跨年、閏年 */
export function addDays(date: string, n: number): string {
  const t = parse(date);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

/** 兩個日期相差幾天（b - a） */
export function diffDays(a: string, b: string): number {
  return Math.round((parse(b).getTime() - parse(a).getTime()) / 86_400_000);
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

/** 例：「11 月 29 日 星期日」 */
export function formatDateLabel(date: string): string {
  const t = parse(date);
  return `${t.getUTCMonth() + 1} 月 ${t.getUTCDate()} 日 星期${WEEKDAYS[t.getUTCDay()]}`;
}

/** 星期幾：0 = 星期日 */
export function dayOfWeek(date: string): number {
  return parse(date).getUTCDay();
}

/** 這個日期所在那週的週一 */
export function weekStartOf(date: string): string {
  const dow = dayOfWeek(date);
  return addDays(date, dow === 0 ? -6 : 1 - dow);
}

/** 例：「11/29」 */
export function formatShort(date: string): string {
  const t = parse(date);
  return `${t.getUTCMonth() + 1}/${t.getUTCDate()}`;
}
