import { hashPasswordDeterministic } from './security-utils';

const prefix = 'pbkdf2-sha256-v2';
const iterations = 600_000;
const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const hash = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256);
  return toHex(new Uint8Array(hash));
}

export async function hashLocalPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `${prefix}$${toHex(salt)}$${await derive(password, salt)}`;
}

export async function verifyLocalPassword(password: string, email: string, stored: string) {
  if (/^pbkdf2_s256\$[a-f0-9]{32}$/.test(stored)) {
    const valid = hashPasswordDeterministic(password, email) === stored;
    return { valid, replacement: valid ? await hashLocalPassword(password) : undefined };
  }

  const [format, salt, digest, ...rest] = stored.split('$');
  if (format !== prefix || !/^[a-f0-9]{32}$/.test(salt ?? '') ||
      !/^[a-f0-9]{64}$/.test(digest ?? '') || rest.length) return { valid: false };

  const saltBytes = Uint8Array.from(salt.match(/../g) ?? [], (byte) => Number.parseInt(byte, 16));
  return { valid: await derive(password, saltBytes) === digest };
}
