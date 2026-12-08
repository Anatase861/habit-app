import { describe, expect, it } from 'vitest';
import { buildIcs, escapeText, foldLine, remindable } from '../src/lib/ics';
import { buildDefaultData } from '../src/db/seed';

const { habits } = buildDefaultData('2026-12-09T00:00:00+08:00');
const opts = { privacyMode: true, startDate: '2026-12-09', now: new Date('2026-12-09T01:30:00Z') };

const unfold = (ics: string) => ics.replace(/\r\n /g, '');

describe('ics', () => {
  it('跳脫特殊字元', () => {
    expect(escapeText('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
  });

  it('折行：每行不超過 75 位元組，中文字不會被切斷，展開後還原', () => {
    const long = 'DESCRIPTION:' + '學日文背單字'.repeat(20);
    const folded = foldLine(long);
    for (const line of folded.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
      expect(line).not.toContain('�');
    }
    expect(folded.replace(/\r\n /g, '')).toBe(long);
  });

  it('只替有提醒時間、沒封存的習慣產生事件', () => {
    const list = remindable([...habits, { ...habits[0], id: 'x', archived: true }]);
    expect(list.map((h) => h.name)).toEqual(['學日文', '直接面對最想拖的事']);
  });

  it('每日重複、準時提醒、台北時區、CRLF 換行', () => {
    const ics = buildIcs(habits, opts);
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics).not.toMatch(/[^\r]\n/);
    const text = unfold(ics);
    expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(text.match(/RRULE:FREQ=DAILY/g)).toHaveLength(2);
    expect(text.match(/BEGIN:VALARM/g)).toHaveLength(2);
    expect(text).toContain('TRIGGER:PT0M');
    expect(text).toContain('DTSTART;TZID=Asia/Taipei:20261209T210000');
    expect(text).toContain('DTSTART;TZID=Asia/Taipei:20261209T100000');
    expect(text).toContain('DTSTAMP:20261209T013000Z');
    expect(text).toContain(`UID:${habits[0].id}@habit-app`);
    expect(text).toContain('SUMMARY:學日文');
    expect(text).toContain('兩分鐘版本：打開日文 App 背五個單字');
  });

  it('隱私模式用代稱', () => {
    const h = { ...habits[1], reminderTime: '23:00' };
    expect(unfold(buildIcs([h], opts))).toContain('SUMMARY:滑手機');
    expect(unfold(buildIcs([h], { ...opts, privacyMode: false }))).toContain('SUMMARY:無聊時滑 Threads');
  });

  it('沒有任何提醒時仍是合法的空行事曆', () => {
    const ics = buildIcs([], opts);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).not.toContain('BEGIN:VEVENT');
  });
});
