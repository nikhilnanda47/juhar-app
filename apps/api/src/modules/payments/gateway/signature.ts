import { createHmac, timingSafeEqual } from 'crypto';

/** Hex HMAC-SHA256. */
export function hmacSha256Hex(secret: string, payload: string | Buffer): string {
  return createHmac('sha256', secret).update(payload).digest('hex');
}

/** Constant-time comparison of a hex signature with the expected one; false for anything malformed. */
export function signatureMatches(secret: string, payload: string | Buffer, signature: unknown): boolean {
  if (typeof signature !== 'string' || !/^[0-9a-f]{64}$/i.test(signature)) return false;
  const expected = Buffer.from(hmacSha256Hex(secret, payload), 'hex');
  const given = Buffer.from(signature, 'hex');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** The text Razorpay signs for a completed payment. */
export const paymentSignaturePayload = (orderId: string, paymentId: string): string => `${orderId}|${paymentId}`;
