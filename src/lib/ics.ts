// 行事曆提醒檔（.ics）產生器（CLAUDE.md 6.5），不用套件，自己組字串
import type { Habit } from '../types';

const CRLF = '\r\n';

/** 依 iCalendar 規則跳脫文字：反斜線、分號、逗號、換行 */
export function escapeText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** 每行最多 75 個位元組（UTF-8），超過就折行；不會把中文字切成兩半 */
export function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74; // 續行開頭有一個空白
    if (bytes + size > limit) {
      parts.push(current);
      current = '';
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  parts.push(current);
  return parts.join(CRLF + ' ');
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

/** UTC 時間戳記，例：20261209T013000Z */
function utcStamp(d: Date): string {
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  );
}

export interface IcsOptions {
  privacyMode: boolean;
  /** 事件從哪天開始（台北日期 YYYY-MM-DD） */
  startDate: string;
  now?: Date;
}

/** 有設定提醒時間、沒封存的習慣才會產生事件 */
export function remindable(habits: Habit[]): Habit[] {
  return habits.filter((h) => !h.archived && h.reminderTime && /^\d{2}:\d{2}$/.test(h.reminderTime));
}

export function buildIcs(habits: Habit[], opts: IcsOptions): string {
  const now = opts.now ?? new Date();
  const ymd = opts.startDate.replace(/-/g, '');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//habit-app//zh-TW',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:習慣小舖',
    'X-WR-TIMEZONE:Asia/Taipei',
    // 台北沒有日光節約時間，固定 +08:00
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Taipei',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0800',
    'TZOFFSETTO:+0800',
    'TZNAME:CST',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];

  for (const h of remindable(habits)) {
    const [hh, mm] = h.reminderTime!.split(':');
    const name = opts.privacyMode && h.alias ? h.alias : h.name;
    const desc: string[] = [];
    if (h.twoMinuteVersion) desc.push(`兩分鐘版本：${h.twoMinuteVersion}`);
    const ii = h.implementationIntention;
    if (ii && (ii.time || ii.location)) {
      desc.push(`執行意圖：我會在${ii.time}於${ii.location}做${ii.behavior}`);
    }
    if (h.habitStack?.after) desc.push(`習慣堆疊：${h.habitStack.after.replace(/之後$/, "")}之後，${h.habitStack.then}`);
    desc.push('做完記得打開習慣小舖打勾。');

    lines.push(
      'BEGIN:VEVENT',
      `UID:${h.id}@habit-app`,
      `DTSTAMP:${utcStamp(now)}`,
      `DTSTART;TZID=Asia/Taipei:${ymd}T${hh}${mm}00`,
      'DURATION:PT15M',
      'RRULE:FREQ=DAILY',
      `SUMMARY:${escapeText(name)}`,
      `DESCRIPTION:${escapeText(desc.join('\n'))}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(name)}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join(CRLF) + CRLF;
}
