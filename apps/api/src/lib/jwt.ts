import type { PlanTier } from '@zelro/shared';

export interface JwtClaims {
  sub: string;
  email: string;
  planTier: PlanTier;
  iat: number;
  exp: number;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function base64UrlEncode(data: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < data.length; i++) {
    binary += String.fromCharCode(data[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export async function signJwt(
  payload: Omit<JwtClaims, 'iat' | 'exp'>,
  secret: string,
  ttlSeconds = 60 * 60 * 24 * 7,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const claims: JwtClaims = {
    ...payload,
    iat: now,
    exp: now + ttlSeconds,
  };

  const headerPart = base64UrlEncode(encoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const payloadPart = base64UrlEncode(encoder.encode(JSON.stringify(claims)));
  const signingInput = `${headerPart}.${payloadPart}`;

  const key = await importHmacKey(secret);
  const signature = await globalThis.crypto.subtle.sign('HMAC', key, encoder.encode(signingInput));
  const sigPart = base64UrlEncode(new Uint8Array(signature));

  return `${signingInput}.${sigPart}`;
}

export async function verifyJwt(token: string, secret: string): Promise<JwtClaims | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerPart, payloadPart, sigPart] = parts;
  if (!headerPart || !payloadPart || !sigPart) return null;

  try {
    const key = await importHmacKey(secret);
    const signingInput = `${headerPart}.${payloadPart}`;
    const signature = base64UrlDecode(sigPart);
    const valid = await globalThis.crypto.subtle.verify(
      'HMAC',
      key,
      signature.buffer as ArrayBuffer,
      encoder.encode(signingInput),
    );
    if (!valid) return null;

    const claims = JSON.parse(decoder.decode(base64UrlDecode(payloadPart))) as JwtClaims;
    const now = Math.floor(Date.now() / 1000);
    if (!claims.sub || !claims.exp || claims.exp <= now) return null;

    return claims;
  } catch {
    return null;
  }
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoder.encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
