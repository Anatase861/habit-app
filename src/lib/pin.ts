// 簡易 PIN 鎖：只存雜湊值，防止旁人隨手打開（不是加密，資料本身沒有被鎖起來）

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256(text: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin);
}

/** 產生要存的字串：「鹽:雜湊」 */
export async function hashPin(pin: string, salt = toHex(crypto.getRandomValues(new Uint8Array(8)).buffer)): Promise<string> {
  return `${salt}:${await sha256(`${salt}:${pin}`)}`;
}

export async function verifyPin(pin: string, stored: string): Promise<boolean> {
  const [salt] = stored.split(':');
  return (await hashPin(pin, salt)) === stored;
}
