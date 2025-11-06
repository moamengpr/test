import jwt from 'jsonwebtoken';
import { sessionModel, userModel } from '../db/database';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d';

export interface JWTPayload {
  userId: number;
  username: string;
  role: string;
}

export function generateToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
    
    // التحقق من وجود الجلسة في قاعدة البيانات
    const session = sessionModel.findByToken(token);
    if (!session) {
      return null;
    }
    
    return decoded;
  } catch (error) {
    return null;
  }
}

export function createSession(userId: number, username: string, role: string): string {
  const token = generateToken({ userId, username, role });
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);
  
  sessionModel.create(userId, token, expiresAt);
  return token;
}

export function deleteSession(token: string): void {
  sessionModel.delete(token);
}

export async function validateRequest(request: Request): Promise<JWTPayload | null> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.substring(7);
  return verifyToken(token);
}
