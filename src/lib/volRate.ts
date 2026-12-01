// D1-backed rate limits for the public volunteer forms (they send email to any address typed
// in, so they must not become a way to spam strangers). Events are pruned by the hourly cron.
import type { Env } from '../types';
import { newId } from './ids';
import { sha256Hex } from './volSession';

// A bucket for a typed email address: the prefix plus the SHA-256 (hex) of the trimmed,
// lower-cased address, so the same address always counts in the same bucket but the address
// itself is never stored in vol_rate_events (privacy, 2026-12-01). The service request form's
// 'req:email:' bucket predates this and stays as it is.
export async function emailBucket(prefix: string, email: string): Promise<string> {
  return prefix + (await sha256Hex(email.trim().toLowerCase()));
}

// Records one event in `bucket` and returns true when the bucket already had `max` or more
// events in the last `windowMinutes` (i.e. this one is over the limit).
export async function hitLimit(
  env: Env,
  wardId: string,
  bucket: string,
  max: number,
  windowMinutes: number,
  now: Date,
): Promise<boolean> {
  const since = new Date(now.getTime() - windowMinutes * 60_000).toISOString();
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM vol_rate_events WHERE ward_id = ? AND bucket = ? AND created_at > ?`,
  )
    .bind(wardId, bucket, since)
    .first<{ n: number }>();
  await env.DB.prepare(`INSERT INTO vol_rate_events (id, ward_id, bucket, created_at) VALUES (?, ?, ?, ?)`)
    .bind(newId('vre'), wardId, bucket, now.toISOString())
    .run();
  return (row?.n ?? 0) >= max;
}
