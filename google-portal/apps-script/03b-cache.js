/**
 * Cross-call cache (2.10, decision 34, spec section 4.2). Settings, Leaders and Categories rows and
 * token look-ups are kept in the script cache (CacheService) for CACHE_DATA_SECONDS, so most calls
 * read none of them from the sheets.
 *
 * Every entry's key holds generation stamps: one per spreadsheet (service, system) and one per tab
 * (Settings, Leaders, Categories, Tokens; posts for the public post answer). A new stamp makes
 * every older entry unreachable at once:
 *   - the script's own writes through a table bump that tab's stamp (table_ in 03-store.js), once
 *     when the write is made and again after the writes are flushed, just before the lock is let
 *     go, so an entry another run filled from the sheet in between can never be read;
 *   - a hand edit bumps its spreadsheet's stamp through the installable onChange trigger
 *     (gpOnSheetChange), and the expiry is the backstop when no trigger runs;
 *   - Set up, Sync sharing, every Service Portal menu item and the upgrade bump both.
 * Never in the cache: a raw token, a pass, a nonce, SIGNIN_SECRET or PREAPPROVE_SALT. A token is
 * looked up only by the SHA-256 hash the Tokens tab already stores.
 */

var CACHE_DATA_SECONDS = 120;
var CACHE_GEN_SECONDS = 21600;
var CACHE_MAX_CHARS = 90000;
/** The public post answer (apiPost_). */
var POST_CACHE_SECONDS = 60;
/** Every stamp, read together with one getAll. */
var CACHE_GROUPS = ['service', 'system', 'Settings', 'Leaders', 'Categories', 'Tokens', 'posts'];
/** The tabs whose rows are cached (read-only callers use cachedRows_). */
var CACHED_TABS = ['Settings', 'Leaders', 'Categories'];
/** Tabs whose writes change the public post answer. */
var POST_TABS = ['Posts', 'Slots', 'Sign-ups'];

function newGen_() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 12);
}

/** Every generation stamp, read once per execution (and again after the lock is taken). */
function cacheGens_() {
  if (GP_MEMO_.gens) return GP_MEMO_.gens;
  var gens = {};
  var keys = CACHE_GROUPS.map(function (g) {
    return 'gp_gen_' + g;
  });
  var got = {};
  try {
    got = cache_().getAll(keys) || {};
  } catch (e) {
    got = {};
  }
  var fresh = {};
  CACHE_GROUPS.forEach(function (g, i) {
    var v = got[keys[i]];
    if (!v) {
      // A missing stamp is made fresh: a miss for every entry under it.
      v = newGen_();
      fresh[keys[i]] = v;
    }
    gens[g] = v;
  });
  if (Object.keys(fresh).length) {
    try {
      cache_().putAll(fresh, CACHE_GEN_SECONDS);
    } catch (e) {
      // the entries just miss
    }
  }
  GP_MEMO_.gens = gens;
  return gens;
}

function cacheGen_(group) {
  return cacheGens_()[group] || '';
}

/** A new stamp for group: every cached entry under the old one is gone for every run. */
function cacheBump_(group) {
  var v = newGen_();
  try {
    cache_().put('gp_gen_' + group, v, CACHE_GEN_SECONDS);
  } catch (e) {
    // the entries expire on their own
  }
  if (GP_MEMO_.gens) GP_MEMO_.gens[group] = v;
}

/** The cache group a tab's writes bump ('' for a tab nothing caches). */
function cacheGroupOf_(tabName) {
  if (CACHED_TABS.indexOf(tabName) >= 0 || tabName === SYS_TAB.tokens) return tabName;
  if (POST_TABS.indexOf(tabName) >= 0) return 'posts';
  return '';
}

/**
 * Called by table_ after a write to tabName. Outside the lock: bump now. Under the lock: bump at
 * the first write and again after the writes are flushed, just before the lock is let go
 * (cacheBumpDirty_). Until then this run reads that tab from the sheet, never from the cache
 * (cacheDirty_), so it always sees its own later writes too.
 */
function cacheWrote_(tabName) {
  var g = cacheGroupOf_(tabName);
  if (!g) return;
  if (tabName === TAB.settings) GP_MEMO_.settings = null;
  if (GP_LOCK_DEPTH_ > 0) {
    if (!GP_MEMO_.dirty) GP_MEMO_.dirty = {};
    if (GP_MEMO_.dirty[g]) return;
    GP_MEMO_.dirty[g] = true;
  }
  cacheBump_(g);
}

/** Whether this run has written the group under a lock not yet let go (read it from the sheet). */
function cacheDirty_(group) {
  return !!(GP_MEMO_.dirty && GP_MEMO_.dirty[group]);
}

/**
 * The second bump for every group written under the lock: withLock_ calls it after the flush and
 * before releaseLock, so the next run to take the lock never sees the old stamp.
 */
function cacheBumpDirty_() {
  var dirty = GP_MEMO_.dirty;
  GP_MEMO_.dirty = null;
  if (!dirty) return;
  Object.keys(dirty).forEach(cacheBump_);
}

/** Dates survive the trip through JSON. */
function rowsJson_(rows) {
  return JSON.stringify(
    rows.map(function (r) {
      var o = {};
      Object.keys(r).forEach(function (k) {
        var v = r[k];
        o[k] = isDateObj_(v) ? { __gpDate: v.getTime() } : v;
      });
      return o;
    })
  );
}

function rowsParse_(json) {
  return JSON.parse(json, function (k, v) {
    if (v && typeof v === 'object' && typeof v.__gpDate === 'number' && Object.keys(v).length === 1) return new Date(v.__gpDate);
    return v;
  });
}

/**
 * The rows of a Service Sheet tab in CACHED_TABS, read-only (no _row: a caller that updates or
 * removes rows uses serviceTab_). Fresh objects on every call. A missing Settings tab is no rows
 * (the defaults); any other missing tab throws as serviceTab_ does. A value whose JSON is over
 * CACHE_MAX_CHARS is never put in the cache (the tab is read on every call instead).
 */
function cachedRows_(tabName) {
  if (cacheDirty_(tabName)) return rowsParse_(rowsJson_(serviceTab_(tabName).rows()));
  var g = cacheGens_();
  var key = 'gp_rows_' + tabName + '_' + g.service + '_' + g[tabName];
  if (!GP_MEMO_.crows) GP_MEMO_.crows = {};
  var json = GP_MEMO_.crows[key];
  if (!json) {
    try {
      json = cache_().get(key);
    } catch (e) {
      json = null;
    }
    if (!json) {
      var rows;
      try {
        rows = serviceTab_(tabName).rows();
      } catch (e) {
        if (tabName !== TAB.settings || !/is missing/.test(String(e && e.message))) throw e;
        rows = [];
      }
      json = rowsJson_(rows);
      if (json.length <= CACHE_MAX_CHARS) {
        try {
          cache_().put(key, json, CACHE_DATA_SECONDS);
        } catch (e) {
          // read the tab next time
        }
      }
    }
    GP_MEMO_.crows[key] = json;
  }
  return rowsParse_(json);
}

/** Categories rows (read-only, cached). */
function categories_() {
  return cachedRows_(TAB.categories);
}

/** One Categories row by Id (read-only, cached), or null. */
function categoryById_(id) {
  var all = categories_();
  for (var i = 0; i < all.length; i++) if (String(all[i].Id) === String(id)) return all[i];
  return null;
}

/**
 * A token row by its hash: {kind, subject, expires} or null, cached under the System Sheet's and
 * the Tokens tab's stamps. Every script write to Tokens bumps the Tokens stamp (table_), so a
 * revoked link fails on the very next call.
 */
function tokenLookup_(hash) {
  if (cacheDirty_(SYS_TAB.tokens)) return tokenRowByHash_(hash);
  var key = tokenCacheKey_(hash, cacheGens_());
  var hit = null;
  try {
    hit = cache_().get(key);
  } catch (e) {
    hit = null;
  }
  if (hit) {
    var o = JSON.parse(hit);
    return o.none ? null : o;
  }
  var val = tokenRowByHash_(hash);
  try {
    cache_().put(key, JSON.stringify(val || { none: true }), CACHE_DATA_SECONDS);
  } catch (e) {
    // look it up again next time
  }
  return val;
}

/** The cache key of a token look-up: its hash under the System Sheet's and the Tokens tab's stamps. */
function tokenCacheKey_(hash, g) {
  return 'gp_tok_' + hash + '_' + g.system + '_' + g[SYS_TAB.tokens];
}

/**
 * Puts a token row the script has just written into the cache under this run's current stamps
 * (2.12.1, decision 41: a renewed leader link's new expiry, so the next call reads no Tokens
 * rows). Called after the lock is let go; renewLeaderToken_ reads the stamps under the lock, so
 * the lock's own bumps are the ones used here and a revoke made after it bumps past this entry.
 * Under a lock still held it puts nothing (the lock's last bump would hide it). Keyed by the
 * hash only, never a raw token. Never throws.
 */
function tokenCachePut_(hash, row) {
  if (GP_LOCK_DEPTH_ > 0) return;
  try {
    var val = { kind: String(row.kind), subject: String(row.subject), expires: row.expires };
    cache_().put(tokenCacheKey_(hash, cacheGens_()), JSON.stringify(val), CACHE_DATA_SECONDS);
  } catch (e) {
    // look it up again next time
  }
}

function tokenRowByHash_(hash) {
  var row = systemTab_(SYS_TAB.tokens).find('Hash', hash);
  return row ? { kind: String(row.Kind), subject: String(row.Subject), expires: row.Expires } : null;
}

/** Forgets every cached Service Sheet and System Sheet entry (Set up, Sync sharing, menus, upgrade). */
function cacheBumpAll_() {
  cacheBump_('service');
  cacheBump_('system');
  cacheBump_('posts');
}

/**
 * Installable onChange trigger on the Service Sheet and on the System Sheet (Install triggers): a
 * hand edit forgets that spreadsheet's cached entries (and the Service Opportunities and post
 * answers). Runs only for a real change event (a web visitor can't send a spreadsheet object or
 * know a trigger's id). Never throws.
 */
function gpOnSheetChange(e) {
  try {
    if (!e || typeof e !== 'object') return;
    var id = '';
    if (e.source && typeof e.source.getId === 'function') {
      id = String(e.source.getId());
    } else if (e.triggerUid) {
      var uid = String(e.triggerUid);
      var mine = ScriptApp.getProjectTriggers().filter(function (t) {
        return String(t.getUniqueId()) === uid && t.getHandlerFunction() === 'gpOnSheetChange';
      })[0];
      if (!mine) return;
      try {
        id = String(mine.getTriggerSourceId() || '');
      } catch (e2) {
        id = '';
      }
    } else {
      return;
    }
    gpBegin_();
    var serviceId = prop_('SERVICE_ID');
    var systemId = prop_('SYSTEM_ID');
    if (id && id === serviceId) {
      cacheBump_('service');
      cacheBump_('posts');
    } else if (id && id === systemId) {
      cacheBump_('system');
    } else {
      cacheBumpAll_();
    }
    clearServeCache_();
  } catch (err) {
    try {
      console.error('gpOnSheetChange: ' + (err && err.message ? err.message : err));
    } catch (e3) {
      // nothing more to do
    }
  }
}
