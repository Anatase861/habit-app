// 預設習慣（CLAUDE.md 第 7 節）
import type { Habit, Identity } from '../types';
import { uid } from './actions';
import { db } from './schema';

const SHARED_REPLACEMENTS = [
  '起身倒杯水、走動五分鐘',
  '打開日文 App 背五個單字',
  '傳訊息給朋友或女朋友聊天',
];

export function buildDefaultData(now = new Date().toISOString()): {
  identities: Identity[];
  habits: Habit[];
} {
  const jpIdentity: Identity = { id: uid(), statement: '我是每天都會碰日文的人', createdAt: now };
  const workIdentity: Identity = {
    id: uid(),
    statement: '我是準時交件、說到做到的製片',
    createdAt: now,
  };

  const japanese: Habit = {
    id: uid(),
    kind: 'build',
    name: '學日文',
    identityId: jpIdentity.id,
    implementationIntention: { behavior: '學日文', time: '晚上 9 點', location: '家裡書桌' },
    habitStack: { after: '洗完澡', then: '打開日文課本' },
    temptationBundle: {
      need: '學日文',
      want: '喝喜歡的飲料；完成當天的日文練習之後才看日劇',
    },
    twoMinuteVersion: '打開日文 App 背五個單字',
    currentLevel: '10 分鐘',
    targetVersion: '每天 60 分鐘',
    reward: '完成後在 App 裡看到月曆格子變滿',
    reminderTime: '21:00',
    archived: false,
    createdAt: now,
  };

  const breakCommon = {
    trigger: '無聊、工作累了、睡前躺在床上',
    underlyingNeed: '放鬆、逃避壓力、無聊',
    unattractive: ['寫下每次滑完之後的感覺', '記下這週大概花掉多少時間'],
    unsatisfying: ['「沒忍住」時在 App 裡寫一句當下情境'],
    replacement: SHARED_REPLACEMENTS.join('\n'),
  };

  const threads: Habit = {
    id: uid(),
    kind: 'break',
    name: '無聊時滑 Threads',
    alias: '滑手機',
    breakPlan: {
      ...breakCommon,
      invisible: [
        '把 Threads 從主畫面移到資料夾最後一頁，或刪除 App 只用網頁版',
        '手機睡前放在床以外的地方充電',
      ],
      difficult: [
        '用 iPhone「螢幕使用時間」替 Threads 設每日上限，並請別人設定密碼',
        '登出帳號，每次都要重新登入',
      ],
    },
    archived: false,
    createdAt: now,
  };

  const habitB: Habit = {
    id: uid(),
    kind: 'break',
    name: '習慣 B', // 真實名稱請在 App 裡自己修改，只會存在你的裝置上
    alias: '習慣 B',
    breakPlan: {
      ...breakCommon,
      invisible: ['手機睡前放在床以外的地方充電'],
      difficult: ['iPhone「螢幕使用時間 > 內容與隱私權限制 > 限制成人網站」（系統內建、免費）'],
    },
    archived: false,
    createdAt: now,
  };

  const procrastination: Habit = {
    id: uid(),
    kind: 'work',
    name: '直接面對最想拖的事',
    identityId: workIdentity.id,
    implementationIntention: {
      behavior: '最想拖的那件事，先做兩分鐘',
      time: '早上 10 點',
      location: '辦公室座位',
    },
    habitStack: { after: '打開電腦', then: '先寫下今天最想逃避的一件事' },
    temptationBundle: { need: '處理最想拖的那件事', want: '處理完才打開 LINE 群組和 Threads' },
    twoMinuteVersion: '只打開那份檔案或那封信，寫下第一句',
    targetVersion: '把最想逃避的那件事做完',
    currentLevel: '先做兩分鐘，能多做就多做',
    reward: '完成後在 App 打勾，下午可以安排自己喜歡的工作',
    reminderTime: '10:00',
    archived: false,
    createdAt: now,
  };

  return {
    identities: [jpIdentity, workIdentity],
    habits: [japanese, threads, habitB, procrastination],
  };
}

export async function loadDefaults(): Promise<void> {
  const { identities, habits } = buildDefaultData();
  await db.transaction('rw', db.identities, db.habits, async () => {
    await db.identities.bulkAdd(identities);
    await db.habits.bulkAdd(habits);
  });
}
