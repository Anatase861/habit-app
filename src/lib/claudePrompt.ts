// 「交給 Claude 分析」：把最近的紀錄整理成一段可以貼給 Claude 的文字（CLAUDE.md 6.4）
import type { Habit, HabitLog, Identity, LogStatus, WeeklyReview } from '../types';
import { addDays, dayOfWeek, formatShort, toTaipeiDate } from './dates';
import { splitLines } from './habitDraft';
import { REVIEW_QUESTIONS } from './review';
import { identityShort, isVote } from './votes';

export const DEFAULT_PROMPT_TEMPLATE = `我在用《原子習慣》的方法養成習慣，以下是我最近 {天數} 天的紀錄。
請你：
1. 指出哪些習慣進展順利、哪些卡住
2. 對卡住的習慣，判斷問題出在四大法則的哪一條（提示、吸引力、簡便、滿足），並給一到兩個具體調整
3. 從我「沒忍住」的備註找出共同的觸發情境
4. 建議下週一個最值得改的小地方
請用繁體中文回答，簡短具體。

我想成為的人：{身分列表}

習慣紀錄：
{每個習慣的設定摘要與每日紀錄}

本週回顧：
{回顧答案}`;

export const PROMPT_PLACEHOLDERS = ['{天數}', '{身分列表}', '{每個習慣的設定摘要與每日紀錄}', '{回顧答案}'];

const WEEKDAY = ['日', '一', '二', '三', '四', '五', '六'];
const KIND_TEXT = { build: '想建立的好習慣', break: '想戒除的習慣', work: '工作習慣' } as const;
const STATUS_TEXT: Record<LogStatus, string> = {
  done: '完成',
  two_min: '只做了兩分鐘版本',
  resisted: '有忍住',
  slipped: '沒忍住',
  skipped: '刻意跳過',
};

export interface PromptInput {
  days: number;
  today: string;
  privacyMode: boolean;
  template?: string;
  identities: Identity[];
  habits: Habit[];
  logs: HabitLog[];
  reviews: WeeklyReview[];
}

export function buildClaudePrompt(input: PromptInput): string {
  const { days, today, privacyMode, identities, reviews } = input;
  const start = addDays(today, -(days - 1));
  const habits = input.habits.filter((h) => !h.archived);
  const logs = input.logs.filter((l) => l.date >= start && l.date <= today);
  const nameOf = (h: Habit) => (privacyMode && h.alias ? h.alias : h.name);

  // 身分與這段期間的票數
  const votes = new Map<string, number>();
  for (const l of logs) {
    const h = habits.find((x) => x.id === l.habitId);
    if (h?.identityId && isVote(l.status)) votes.set(h.identityId, (votes.get(h.identityId) ?? 0) + 1);
  }
  const identityText = identities.length
    ? '\n' +
      identities
        .map((i) => `- ${i.statement}（這段期間投了 ${votes.get(i.id) ?? 0} 票）`)
        .join('\n')
    : '（還沒設定）';

  const habitText = habits.length
    ? habits.map((h) => habitSection(h, logs.filter((l) => l.habitId === h.id), start, today, identities, nameOf, privacyMode)).join('\n\n')
    : '（還沒有習慣）';

  const reviewText = reviewSection(reviews, start, today);

  return (input.template?.trim() || DEFAULT_PROMPT_TEMPLATE)
    .replaceAll('{天數}', String(days))
    .replaceAll('{身分列表}', identityText)
    .replaceAll('{每個習慣的設定摘要與每日紀錄}', habitText)
    .replaceAll('{回顧答案}', reviewText);
}

function habitSection(
  h: Habit,
  logs: HabitLog[],
  start: string,
  today: string,
  identities: Identity[],
  nameOf: (h: Habit) => string,
  privacyMode: boolean,
): string {
  const lines: string[] = [`【${nameOf(h)}】（${KIND_TEXT[h.kind]}）`];
  const add = (label: string, value?: string) => value && lines.push(`- ${label}：${value}`);

  if (h.kind === 'break') {
    const bp = h.breakPlan;
    add('觸發情境', bp?.trigger);
    add('背後的需求', bp?.underlyingNeed);
    add('替代行為', splitLines(bp?.replacement).join('、'));
    // 隱私模式下，避免細節透露這個習慣是什麼
    if (!privacyMode) {
      add('讓它看不到', bp?.invisible.join('、'));
      add('增加阻力', bp?.difficult.join('、'));
    }
  } else {
    const identity = identities.find((i) => i.id === h.identityId);
    add('對應身分', identity && identityShort(identity.statement));
    const ii = h.implementationIntention;
    if (ii) add('執行意圖', [ii.time, ii.location && `在${ii.location}`, ii.behavior].filter(Boolean).join('，'));
    if (h.habitStack) add('習慣堆疊', `${h.habitStack.after}之後 → ${h.habitStack.then}`);
    add('誘惑綁定', h.temptationBundle?.want);
    add('兩分鐘版本', h.twoMinuteVersion);
    add('目前版本', h.currentLevel);
    add('最終目標', h.targetVersion);
  }

  const created = toTaipeiDate(new Date(h.createdAt));
  const from = created > start ? created : start;
  const byDate = new Map(logs.map((l) => [l.date, l]));
  const count: Partial<Record<LogStatus | 'none', number>> = {};
  let minutes = 0;
  const daily: string[] = [];
  for (let d = from; d <= today; d = addDays(d, 1)) {
    const l = byDate.get(d);
    const label = `${formatShort(d)}（${WEEKDAY[dayOfWeek(d)]}）`;
    if (!l) {
      if (d === today) continue; // 今天還沒結束
      count.none = (count.none ?? 0) + 1;
      daily.push(`  ${label} 沒有紀錄`);
      continue;
    }
    count[l.status] = (count[l.status] ?? 0) + 1;
    if (l.minutes) minutes += l.minutes;
    const extra = [l.minutes ? `${l.minutes} 分鐘` : '', l.note ?? ''].filter(Boolean).join('；');
    daily.push(`  ${label} ${STATUS_TEXT[l.status]}${extra ? `：${extra}` : ''}`);
  }

  const summary =
    h.kind === 'break'
      ? `有忍住 ${count.resisted ?? 0} 天、沒忍住 ${count.slipped ?? 0} 天、沒紀錄 ${count.none ?? 0} 天`
      : `完成 ${count.done ?? 0} 天、兩分鐘版本 ${count.two_min ?? 0} 天、跳過 ${count.skipped ?? 0} 天、沒紀錄 ${count.none ?? 0} 天` +
        (minutes ? `，共 ${minutes} 分鐘` : '');
  lines.push(`- 這段期間：${summary}`);
  if (daily.length) lines.push('- 每日紀錄：', ...daily);
  return lines.join('\n');
}

function reviewSection(reviews: WeeklyReview[], start: string, today: string): string {
  const relevant = reviews
    .filter((r) => r.weekStart >= addDays(start, -6) && r.weekStart <= today)
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart));
  const parts = relevant
    .map((r) => {
      const qa = REVIEW_QUESTIONS.filter((q) => r.answers[q.key]?.trim()).map(
        (q) => `${q.question}\n${r.answers[q.key].trim()}`,
      );
      return qa.length ? `（${formatShort(r.weekStart)} 那週）\n${qa.join('\n')}` : '';
    })
    .filter(Boolean);
  return parts.length ? parts.join('\n\n') : '（這段期間還沒寫回顧）';
}
