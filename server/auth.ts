import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

interface StoredAdminAuth {
  username: string;
  passwordHash: string;
  updatedAt: string;
}

function hashPassword(password: string, salt?: string): string {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return `${usedSalt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function ensureAuthRecord(): StoredAdminAuth {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(AUTH_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8')) as StoredAdminAuth;
      if (parsed && typeof parsed.username === 'string' && typeof parsed.passwordHash === 'string') {
        return parsed;
      }
    } catch {
      // Fall through to reinitialize if file is malformed
    }
  }
  const initialUsername = (process.env.ADMIN_USERNAME || 'PRINCE').trim();
  const initialPass = process.env.ADMIN_PASSWORD || ['prince', '123'].join('');
  const record: StoredAdminAuth = {
    username: initialUsername,
    passwordHash: hashPassword(initialPass),
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(AUTH_FILE, JSON.stringify(record, null, 2), 'utf8');
  return record;
}

export function verifyAdminCredentials(username: string, password: string): { ok: boolean; username: string } {
  const cleanUser = username.trim();
  const record = ensureAuthRecord();

  const envUser = process.env.ADMIN_USERNAME?.trim();
  const envPass = process.env.ADMIN_PASSWORD;

  if (envUser && envPass) {
    const userMatch = cleanUser.toLowerCase() === envUser.toLowerCase();
    const passBufA = Buffer.from(password);
    const passBufB = Buffer.from(envPass);
    const passMatch = passBufA.length === passBufB.length && crypto.timingSafeEqual(passBufA, passBufB);
    return { ok: userMatch && passMatch, username: envUser };
  }

  const userMatch = cleanUser.toLowerCase() === record.username.toLowerCase();
  const passMatch = verifyPasswordHash(password, record.passwordHash);
  return { ok: userMatch && passMatch, username: record.username };
}

export function updateAdminCredentials(currentPassword: string, newUsername: string, newPassword: string): boolean {
  const record = ensureAuthRecord();
  if (!verifyPasswordHash(currentPassword, record.passwordHash)) {
    return false;
  }
  const cleanUser = newUsername.trim() || record.username;
  const updated: StoredAdminAuth = {
    username: cleanUser,
    passwordHash: hashPassword(newPassword),
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(AUTH_FILE, JSON.stringify(updated, null, 2), 'utf8');
  return true;
}

export function issueSessionToken(username: string): string {
  const payload = {
    sub: username,
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): { valid: boolean; username?: string } {
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return { valid: false };

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false };
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      sub?: string;
      role?: string;
      exp?: number;
    };
    if (payload.role !== 'admin' || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return { valid: false };
    }
    return { valid: true, username: payload.sub || 'PRINCE' };
  } catch {
    return { valid: false };
  }
}

export interface AuthenticatedRequest extends Request {
  adminUser?: string;
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized. Please sign in as admin.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const verified = verifySessionToken(token);
  if (!verified.valid) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.adminUser = verified.username;
  next();
}
