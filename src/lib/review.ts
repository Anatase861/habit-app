// 每週回顧的固定問題
export const REVIEW_QUESTIONS: { key: string; question: string; hint: string }[] = [
  { key: 'smooth', question: '這週哪個習慣最順？為什麼？', hint: '例：學日文很順，因為洗完澡就順手打開課本' },
  {
    key: 'stuck',
    question: '哪個最卡？卡在四大法則的哪一條？',
    hint: '提示（忘了）、吸引力（不想做）、簡便（太麻煩）、滿足（做完沒感覺）',
  },
  {
    key: 'adjust',
    question: '下週要調整什麼？',
    hint: '改時間、改地點、縮小版本、替壞習慣多加一道關卡',
  },
  { key: 'identity', question: '這週的行為，有沒有更接近你想成為的人？', hint: '寫一兩句就好' },
];
