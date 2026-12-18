import { neon } from '@neondatabase/serverless';

export function getDatabaseUrl(): string | null {
  const url = (process.env.DATABASE_URL || '').trim();
  if (!url) return null;
  if (!url.startsWith('postgres://') && !url.startsWith('postgresql://')) {
    return null;
  }
  return url;
}

export function getSql() {
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error('DATABASE_URL_NOT_CONFIGURED');
  }
  return neon(url);
}

export function getFirebaseProjectId(): string {
  return (process.env.FIREBASE_PROJECT_ID || '').trim();
}
