// 首次開啟提示「加入主畫面」，並說明原因
import { useState } from 'react';
import { isIOS, isStandalone } from '../lib/platform';

const KEY = 'installHintDismissed';

function readDismissed(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export default function InstallHint() {
  const [hidden, setHidden] = useState(() => isStandalone() || readDismissed());
  if (hidden) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      // 無法記住也沒關係，只是下次還會看到
    }
    setHidden(true);
  };

  const ios = isIOS();

  return (
    <section className="rounded-3xl bg-sky-50 p-4 text-sky-950 ring-1 ring-sky-200 dark:bg-sky-950 dark:text-sky-100 dark:ring-sky-900">
      <p className="font-semibold">📲 建議把習慣小舖加入主畫面</p>
      <p className="mt-1 text-sm">
        iPhone 的 Safari 可能會清掉一陣子沒打開的網站資料。加入主畫面之後，紀錄比較不會被清掉，沒有網路也能打卡。
      </p>
      {ios ? (
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">
          <li>用 Safari 打開這個網頁</li>
          <li>點畫面下方的「分享」按鈕（方框加向上箭頭）</li>
          <li>往下滑，點「加入主畫面」</li>
          <li>右上角按「加入」，之後從主畫面的圖示打開</li>
        </ol>
      ) : (
        <p className="mt-2 text-sm">在 iPhone 上用 Safari 打開這個網址，就會看到加入主畫面的步驟。</p>
      )}
      <button onClick={dismiss} className="mt-3 text-sm font-medium text-sky-700 underline dark:text-sky-300">
        知道了，不再顯示
      </button>
    </section>
  );
}
