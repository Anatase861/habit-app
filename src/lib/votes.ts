// 身分投票（CLAUDE.md 6.3）：done、two_min、resisted 各算一票
import type { Habit, HabitLog, LogStatus } from '../types';

const VOTE_STATUSES: LogStatus[] = ['done', 'two_min', 'resisted'];

export function isVote(status: LogStatus): boolean {
  return VOTE_STATUSES.includes(status);
}

/** 每個身分的票數；給 date 就只算那天 */
export function votesByIdentity(
  habits: Pick<Habit, 'id' | 'identityId'>[],
  logs: Pick<HabitLog, 'habitId' | 'date' | 'status'>[],
  date?: string,
): Map<string, number> {
  const identityOf = new Map(habits.map((h) => [h.id, h.identityId]));
  const result = new Map<string, number>();
  for (const l of logs) {
    if (date && l.date !== date) continue;
    if (!isVote(l.status)) continue;
    const identityId = identityOf.get(l.habitId);
    if (!identityId) continue;
    result.set(identityId, (result.get(identityId) ?? 0) + 1);
  }
  return result;
}

/** 「我是每天都會碰日文的人」→「每天都會碰日文的人」，讓句子讀起來順 */
export function identityShort(statement: string): string {
  return statement.replace(/^我是/, '');
}
