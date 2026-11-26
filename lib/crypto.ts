import crypto from 'crypto';

/** Generate a cryptographically secure random ID */
export function generateId(length: number = 10): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.randomBytes(length * 2);
  let result = '';
  for (let i = 0; i < bytes.length && result.length < length; i++) {
    const index = bytes[i] % chars.length;
    result += chars[index];
  }
  return result;
}

/** Generate a cryptographically secure random token */
export function generateToken(length: number = 32): string {
  return crypto.randomBytes(length).toString('hex');
}
