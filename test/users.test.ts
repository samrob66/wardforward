import { describe, it, expect } from 'vitest';
import { env } from './helpers';
import { upsertGoogleUser } from '../src/lib/users';

// Privacy follow-up (2026-12-01): sign-in never keeps the Google profile picture link, and a
// returning user's old link is cleared on their next sign-in. users.avatar_url stays in the
// schema (no migration) and is always written NULL.
async function avatarOf(id: string): Promise<string | null> {
  const row = await env.DB.prepare(`SELECT avatar_url FROM users WHERE id = ?`).bind(id).first<{ avatar_url: string | null }>();
  return row!.avatar_url;
}

describe('upsertGoogleUser', () => {
  it('a new user is stored with no picture link', async () => {
    const id = await upsertGoogleUser(env, { sub: 'sub-new-user', email: 'New.User@example.test', name: 'New User' });
    expect(await avatarOf(id)).toBeNull();
    const row = await env.DB.prepare(`SELECT email, name, last_login_at FROM users WHERE id = ?`).bind(id).first<{ email: string; name: string; last_login_at: string | null }>();
    expect(row).toMatchObject({ email: 'new.user@example.test', name: 'New User' });
    expect(row!.last_login_at).not.toBeNull();
  });

  it("a returning user's old picture link is cleared on their next sign-in", async () => {
    await env.DB.prepare(
      `INSERT INTO users (id, google_sub, email, name, avatar_url) VALUES ('usr_pic', 'sub-returning', 'returning@example.test', 'Returning', 'https://example.test/pic.png')`,
    ).run();
    expect(await avatarOf('usr_pic')).toBe('https://example.test/pic.png');
    const id = await upsertGoogleUser(env, { sub: 'sub-returning', email: 'returning@example.test', name: 'Returning' });
    expect(id).toBe('usr_pic');
    expect(await avatarOf('usr_pic')).toBeNull();
  });

  it('ignores a picture claim even if a caller passes one', async () => {
    const profile = { sub: 'sub-with-pic', email: 'pic@example.test', name: 'Pic', picture: 'https://example.test/other.png' };
    const id = await upsertGoogleUser(env, profile as Parameters<typeof upsertGoogleUser>[1]);
    expect(await avatarOf(id)).toBeNull();
  });
});
