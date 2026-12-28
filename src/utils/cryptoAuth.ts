import { normalizeBdPhone } from './rules';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.length % 2 === 0 ? hex : '0' + hex;
  const arr = new Uint8Array(clean.length / 2);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return arr;
}

export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin.trim());
}

export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

/**
 * Computes a deterministic, non-reversible document key from a Bangladesh mobile number
 * so raw phone numbers are never used as public Firestore document IDs.
 */
export async function computePhoneKey(
  rawPhone: string,
  prefix: 't' | 'g'
): Promise<string> {
  const normalized = normalizeBdPhone(rawPhone);
  const enc = new TextEncoder();
  const data = enc.encode(`omega_cmc_v1:${prefix}:${normalized}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return `${prefix}_${bytesToHex(new Uint8Array(digest)).slice(0, 32)}`;
}

/**
 * Derives a salted PBKDF2-SHA256 hash for a tutor PIN so plaintext PINs are never stored.
 */
export async function derivePinHash(
  rawPhone: string,
  pin: string,
  saltHex: string
): Promise<string> {
  const normalized = normalizeBdPhone(rawPhone);
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(`${normalized}:${pin.trim()}`),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const saltBytes = hexToBytes(saltHex);
  const saltBuffer = new ArrayBuffer(saltBytes.byteLength);
  new Uint8Array(saltBuffer).set(saltBytes);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBuffer,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
