// 2.10 review round 1: one test per finding and decision.
import { describe, it, expect } from 'vitest';
import { loadPortal, seedPost, setSetting } from './harness.mjs';
import { openLeader, storage, later, settle, OLD, BOOT, RELINK } from './leader-dom.mjs';

const plain = (x) => JSON.parse(JSON.stringify(x));
const sys = (gp) => gp.fakes.spreadsheets.get(gp.fakes.props.get('SYSTEM_ID'));
const logOf = (gp) => gp.fakes.system.rowsOf('Log');

function portal() {
  const gp = loadPortal({ seed: true });
  seedPost(gp, { 'Family emails': 'family.one@example.test' }, [{ 'Slot id': 'm1', Date: '2026-12-03', Needed: 3 }]);
  gp.fakes.props.set('SCHEMA_VERSION', gp.GP_VERSION);
  gp.fakes.mail.sent.length = 0;
  gp.gpBegin_();
  return gp;
}

describe('1. the second stamp bump comes before the lock is let go', () => {
  it('a run waiting on the lock never sees the old stamp', () => {
    const gp = portal();
    gp.gpBegin_();
    gp.cacheGens_();
    let afterWrite = null;
    let atRelease = null;
    const real = gp.LockService.getScriptLock;
    gp.LockService.getScriptLock = () => {
      const l = real();
      return { ...l, tryLock: l.tryLock, releaseLock: () => { atRelease = gp.fakes.cache.get('gp_gen_Tokens').v; } };
    };
    gp.withLock_(() => {
      gp.issueToken_('leader', 'sister.example@example.test', '2027-01-01 00:00');
      afterWrite = gp.fakes.cache.get('gp_gen_Tokens').v;
    });
    expect(atRelease).not.toBe(null);
    expect(atRelease).not.toBe(afterWrite);
  });
});

describe('2. queued notices are never lost when the Outbox can\'t be written', () => {
  it('a busy lock for the Outbox append: the notices are sent at once and the Log says so', () => {
    const gp = portal();
    gp.apiSignup_({ publicId: 'pubmeals01', slotId: 'm1', name: 'Brother Volunteer', email: 'brother.volunteer@example.test', bringing: '' });
    gp.drainOutbox_();
    const t = /(?:page=me|me\.html)#t=([0-9a-f]{64})/;
    const me = t.exec(gp.fakes.mail.sent.find((m) => t.test(m.body)).body)[1];
    gp.fakes.mail.sent.length = 0;
    const real = gp.systemTab_;
    gp.systemTab_ = (name) => {
      const tab = real(name);
      if (name === 'Outbox') {
        tab.appendMany = () => {
          const e = new Error('Busy, please try again.');
          e.gpBusy = true;
          throw e;
        };
      }
      return tab;
    };
    gp.gpBegin_();
    const id = gp.fakes.spreadsheet.rowsOf('Sign-ups')[0]['Sign-up id'];
    expect(plain(gp.dispatch_('cancelMine', { t: me, signupId: id })).ok).toBe(true);
    gp.systemTab_ = real;
    expect(gp.fakes.system.rowsOf('Outbox')).toEqual([]);
    const subjects = gp.fakes.mail.sent.map((m) => [m.to, m.subject]);
    expect(subjects.some(([to, s]) => to === 'sister.example@example.test' && /^Cancellation:/.test(s))).toBe(true);
    expect(subjects.some(([to, s]) => to === 'family.one@example.test' && /^Cancelled:/.test(s))).toBe(true);
    expect(logOf(gp).some((l) => l.What === 'outbox unavailable' && /cancel/.test(l.Detail))).toBe(true);
    expect(logOf(gp).filter((l) => l.What === 'mail sent' && /Outbox unavailable, sent at once/.test(l.Detail)).length).toBe(gp.fakes.mail.sent.length);
  });
});

describe('3. no device list after a relink', () => {
  it('a background list that answers after the link stopped working is not kept', async () => {
    const store = storage();
    const listed = later();
    const page = await openLeader(
      { boot: BOOT(), decide: { ok: true, message: 'Approved.' }, listPosts: () => listed, waiting: RELINK },
      { hash: '#k=' + OLD, store }
    );
    const key = () => [...store.map.keys()].find((k) => /^gp_leader_list_/.test(k));
    expect(key()).toBeTruthy();
    await page.click(page.all().find((n) => n.className === 'gp-pcard'));
    await page.click(page.button('Approve')); // the list is fetched behind; the waiting count relinks
    expect(key()).toBeUndefined();
    expect(page.all().some((n) => n.id === 'gp-relink')).toBe(true);
    listed.resolve({ ok: true, posts: BOOT().posts });
    await settle();
    expect(key()).toBeUndefined();
  });
});

describe('4. Log batching keeps limit counts and long jobs safe', () => {
  it('(a) leader link requests: the count and its line under the lock, before the link is sent; 3 a day', () => {
    const gp = portal();
    const real = gp.sendLeaderLink_;
    const seenAtSend = [];
    gp.sendLeaderLink_ = (leader) => {
      seenAtSend.push(logOf(gp).filter((l) => l.What === 'leader link requested').length);
      return real(leader);
    };
    for (let i = 0; i < 4; i++) {
      gp.gpBegin_();
      gp.dispatch_('requestLeaderLink', { email: 'sister.example@example.test' });
    }
    expect(seenAtSend).toEqual([1, 2, 3]); // written before the send, inside the lock
    expect(gp.fakes.mail.sent.filter((m) => m.to === 'sister.example@example.test')).toHaveLength(3);
  });

  it('(b) a job writes each part\'s lines when the part ends, and never holds more than 20', () => {
    const gp = portal();
    gp.gpBegin_();
    gp.logBegin_();
    let seenInSecond = null;
    gp.runParts_('test job', [
      ['first', () => gp.log_('first part', 'x')],
      ['second', () => {
        seenInSecond = logOf(gp).some((l) => l.What === 'first part');
        for (let i = 0; i < 25; i++) gp.log_('many', String(i));
        // 20 were written as soon as the buffer reached them.
        expect(logOf(gp).filter((l) => l.What === 'many')).toHaveLength(20);
      }],
    ]);
    expect(seenInSecond).toBe(true);
    expect(logOf(gp).filter((l) => l.What === 'many')).toHaveLength(25);
    gp.logFlush_();
  });
});

describe('6. test_mail_only is read from the sheet, never from the cache', () => {
  it('turned on by hand with a warm cache and no change trigger: the very next email is redirected', () => {
    const gp = portal();
    gp.gpBegin_();
    expect(gp.settings_().test_mail_only).toBe(''); // the cache is warm
    const sh = gp.fakes.spreadsheet.getSheetByName('Settings');
    const keys = sh.raw().map((r) => r[0]);
    sh.getRange(keys.indexOf('test_mail_only') + 1, 2).setValue('tester@example.test'); // no onChange
    gp.gpBegin_();
    expect(gp.settings_().test_mail_only).toBe(''); // still the cached copy...
    gp.dispatch_('signup', { publicId: 'pubmeals01', slotId: 'm1', name: 'Brother New', email: 'brother.new@example.test', bringing: '' });
    // ...but the email went to the tester.
    expect(gp.fakes.mail.sent.map((m) => [m.to, m.subject])).toEqual([['tester@example.test', '[TEST for brother.new@example.test] Please confirm your email: Meals for the Sample family']]);
    // And the Outbox drain reads it from the sheet too.
    sh.getRange(keys.indexOf('test_mail_only') + 1, 2).setValue('not-an-address');
    gp.systemTab_('Outbox').append({ Id: 'mq', 'Queued at': '2026-12-01 09:00', To: 'someone@example.test', Subject: 'Queued', Html: 'h', Text: 't', Priority: 'normal', Status: 'Queued' });
    gp.gpBegin_();
    gp.fakes.mail.sent.length = 0;
    gp.drainOutbox_();
    expect(gp.fakes.mail.sent).toEqual([]);
  });
});

describe('7. the device list\'s who is salted on the server', () => {
  it('who is not the plain hash of the address, and the answer never holds the salt', () => {
    const gp = portal();
    const k = gp.issueToken_('leader', 'bishop.example@example.test', '2027-01-01 00:00');
    gp.gpBegin_();
    const boot = plain(gp.dispatch_('boot', { k }));
    const salt = gp.fakes.props.get('SYSTEM_ID');
    expect(boot.who).toBe(gp.sha256Hex_(salt + '|gp-who|bishop.example@example.test').slice(0, 16));
    expect(boot.who).not.toBe(gp.sha256Hex_('gp-who|bishop.example@example.test').slice(0, 16));
    expect(JSON.stringify(boot)).not.toContain(salt);
  });
});

describe('8. Install triggers within Google\'s 20', () => {
  function ward(extra) {
    const gp = loadPortal({ seed: true });
    const cats = gp.serviceTab_('Categories');
    for (let i = 1; i <= extra; i++) cats.append({ Id: `extra-${i}`, Name: `Extra ${i}`, Kind: 'Request', 'Owning organizations': 'Relief Society' });
    gp.fakes.props.delete('SYSTEM_ID');
    gp.gpBegin_();
    gp.gpMenuSetUp();
    return gp;
  }

  it('18 forms: timed and change triggers first, then 15 forms; the 3 left out and every edit trigger are named', () => {
    const gp = ward(12);
    const forms = sys(gp).rowsOf('Request files').filter((f) => f['Form id']);
    expect(forms).toHaveLength(18);
    expect(() => gp.gpMenuInstallTriggers()).not.toThrow();
    const by = (h) => gp.fakes.triggers.filter((t) => t.handler === h).length;
    expect(gp.fakes.triggers).toHaveLength(20);
    expect([by('gpTenMinute'), by('gpHourly'), by('gpDaily'), by('gpOnSheetChange'), by('gpOnRequestSubmit'), by('gpOnRequestEdit')]).toEqual([1, 1, 1, 2, 15, 0]);
    const alert = gp.fakes.alerts.at(-1);
    expect(alert).toContain('Triggers installed: every 10 minutes, hourly, daily at 2 am, 15 request form trigger(s) of 18, 2 change triggers (Service Sheet and System Sheet), and 0 Make opportunity trigger(s).');
    expect(alert).toContain('3 request sheet(s) got no Make opportunity trigger (Google allows 20 triggers): Moving help, Meals for New Moms & Dads, Meals for Members in Hardship. The hourly job makes their drafts instead.');
    expect(alert).toContain('LEFT OUT (Google allows 20 triggers): the request form trigger(s) for Extra 10, Extra 11, Extra 12.');
    const line = gp.healthLines_({ job: false }).find((l) => /Triggers:/.test(l));
    expect(line).toMatch(/^PROBLEM Triggers: .*gpOnRequestSubmit 15 of 18/);
    expect(line).toContain('No form trigger for: Extra 10, Extra 11, Extra 12');
    expect(line).toContain('Google allows 20 triggers: archive the request kinds you no longer use');
  });

  it('Archived kinds\' forms come last', () => {
    const gp = ward(12);
    const cats = gp.serviceTab_('Categories');
    cats.update(cats.find('Id', 'extra-1'), { Archived: true });
    gp.gpBegin_();
    gp.gpMenuInstallTriggers();
    expect(gp.fakes.alerts.at(-1)).toContain('the request form trigger(s) for Extra 11, Extra 12, Extra 1.');
  });

  it('Google refusing a trigger part-way: no error, the rest named', () => {
    const gp = ward(0);
    const real = gp.ScriptApp.newTrigger;
    gp.ScriptApp.newTrigger = (h) => {
      const b = real(h);
      const wrap = (o) =>
        new Proxy(o, {
          get(t, prop) {
            const v = t[prop];
            if (prop === 'create') {
              return () => {
                if (gp.fakes.triggers.length >= 6) throw new Error('This script has too many triggers.');
                return v();
              };
            }
            return typeof v === 'function' ? (...a) => wrap(v(...a)) : v;
          },
        });
      return wrap(b);
    };
    expect(() => gp.gpMenuInstallTriggers()).not.toThrow();
    expect(gp.fakes.triggers).toHaveLength(6);
    const alert = gp.fakes.alerts.at(-1);
    expect(alert).toContain('Google refused a trigger: This script has too many triggers.');
    expect(alert).toMatch(/LEFT OUT \(Google allows 20 triggers\): the request form trigger\(s\) for /);
  });
});
