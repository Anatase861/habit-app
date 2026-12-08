// 判斷裝置與存檔

export function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isIOS(): boolean {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

/**
 * 存檔。iPhone 用分享選單（可以選「儲存到檔案」或傳給自己），電腦直接下載。
 * 回傳 false 代表使用者取消。
 */
export async function saveFile(text: string, filename: string, mime = 'application/json'): Promise<boolean> {
  const blob = new Blob([text], { type: mime });
  if (isIOS() && typeof File !== 'undefined') {
    const file = new File([blob], filename, { type: mime });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return true;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return false;
        // 分享失敗就改用一般下載
      }
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}

/**
 * 打開行事曆檔。iPhone 的 Safari 直接開啟 .ics 會跳出「加入行事曆」，
 * 其他裝置就下載檔案。
 */
export function openCalendarFile(text: string, filename: string): void {
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  if (isIOS()) {
    window.location.href = url;
  } else {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
