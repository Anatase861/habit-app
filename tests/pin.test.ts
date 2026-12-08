import { describe, expect, it } from 'vitest';
import { hashPin, isValidPin, verifyPin } from '../src/lib/pin';

describe('PIN', () => {
  it('只接受 4 到 6 位數字', () => {
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('123456')).toBe(true);
    expect(isValidPin('123')).toBe(false);
    expect(isValidPin('12ab')).toBe(false);
  });
  it('存的是雜湊，不是原本的數字', async () => {
    const stored = await hashPin('2580');
    expect(stored).not.toContain('2580');
    expect(await verifyPin('2580', stored)).toBe(true);
    expect(await verifyPin('0000', stored)).toBe(false);
  });
  it('同一個 PIN 每次的鹽不同', async () => {
    expect(await hashPin('2580')).not.toBe(await hashPin('2580'));
  });
});
