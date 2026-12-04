import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

interface ClaimedAdminCredential {
  saltHex: string;
  hashHex: string;
  claimedAt: string;
}

const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ADMIN_EMAIL_ALLOWLIST = new Set(['cengkeh777@gmail.com']);

let claimedCredential: ClaimedAdminCredential | null = null;

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

export function isEnvPasscodeConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

export function isAdminConfigured(): boolean {
  return isEnvPasscodeConfigured() || claimedCredential !== null;
}

export function claimFirstRunAdminPasscode(passcode: string): { ok: boolean; error?: string } {
  if (isEnvPasscodeConfigured()) {
    return { ok: false, error: 'Passcode administrator sudah dikonfigurasi di server environment.' };
  }
  if (claimedCredential !== null) {
    return { ok: false, error: 'Akses administrator sudah diklaim sebelumnya.' };
  }
  if (!passcode || passcode.trim().length < 6 || passcode.length > 128) {
    return { ok: false, error: 'Passcode administrator minimal 6 karakter.' };
  }
  const saltHex = crypto.randomBytes(16).toString('hex');
  const hashHex = hashPasswordScrypt(passcode.trim(), saltHex);
  claimedCredential = {
    saltHex,
    hashHex,
    claimedAt: new Date().toISOString(),
  };
  return { ok: true };
}

export function verifyAdminPasscode(passcode: string): boolean {
  const candidate = passcode?.trim() ?? '';
  if (!candidate) return false;

  if (isEnvPasscodeConfigured()) {
    const expected = process.env.ADMIN_PASSCODE!.trim();
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(expected).digest();
    return crypto.timingSafeEqual(a, b);
  }

  if (!claimedCredential) return false;
  const computedHex = hashPasswordScrypt(candidate, claimedCredential.saltHex);
  return crypto.timingSafeEqual(
    Buffer.from(computedHex, 'hex'),
    Buffer.from(claimedCredential.hashHex, 'hex')
  );
}

export function mintAdminToken(subject: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + 8 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ sub: subject, exp: expiresAt })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

export function verifyAdminToken(authHeader: string | undefined): { valid: boolean; subject?: string } {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { valid: false };
  }
  const token = authHeader.slice(7).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return { valid: false };

  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp || !parsed.sub) {
      return { valid: false };
    }
    return { valid: true, subject: parsed.sub };
  } catch {
    return { valid: false };
  }
}

function getFirebaseWebApiKey(): string | null {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(cfgPath)) return null;
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
    return raw.apiKey || null;
  } catch {
    return null;
  }
}

export async function verifyFirebaseAdminIdToken(
  idToken: string
): Promise<{ valid: boolean; email?: string; error?: string }> {
  const apiKey = getFirebaseWebApiKey();
  if (!apiKey) {
    return { valid: false, error: 'Konfigurasi Firebase belum tersedia.' };
  }
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) {
      return { valid: false, error: 'Token Firebase tidak valid.' };
    }
    const data = (await resp.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.email || !user.emailVerified || !ADMIN_EMAIL_ALLOWLIST.has(user.email)) {
      return { valid: false, error: 'Akun Google ini bukan administrator terdaftar.' };
    }
    return { valid: true, email: user.email };
  } catch {
    return { valid: false, error: 'Gagal memverifikasi sesi Google.' };
  }
}
