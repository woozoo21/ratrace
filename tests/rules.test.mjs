// Emulator tests for firestore.rules and database.rules.json.
// Run: npm run test:rules   (needs Java; never touches the live project)
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { ref, set, update, remove, get, serverTimestamp } from 'firebase/database';

let env;
const now = new Date();
const ymd = (d) => d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
const TODAY = ymd(now), YESTERDAY = ymd(new Date(now - 864e5)), OLD = ymd(new Date(now - 3 * 864e5));

const score = (over = {}) => ({
  name: 'Remy', time: 15.5, lvl: 'easy', date: TODAY,
  frames: [{ t: 0, x: 0, z: 0, yaw: 0 }], splits: Array(8).fill(1.9), uid: 'alice', ...over,
});
const id = (s) => `${s.date}_${s.lvl}_${s.name}`;
const fs = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
const db = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).database();
const put = (uid, s) => setDoc(doc(fs(uid), 'scores', id(s)), s);

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-ratrace',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
    database:  { rules: readFileSync('database.rules.json', 'utf8'), host: '127.0.0.1', port: 9000 },
  });
});
after(() => env.cleanup());
beforeEach(async () => { await env.clearFirestore(); await env.clearDatabase(); });

// ── Firestore scores ─────────────────────────────────────────
test('normal save, read and improve', async () => {
  await assertSucceeds(put('alice', score()));
  await assertSucceeds(put('alice', score({ date: YESTERDAY })));
  await assertSucceeds(put('alice', score({ lvl: 'hard', time: 30, splits: Array(15).fill(2) })));
  await assertSucceeds(getDoc(doc(fs(null), 'scores', id(score()))));
  await assertSucceeds(getDocs(query(collection(fs(null), 'scores'), where('date', '==', TODAY))));
  await assertSucceeds(put('alice', score({ time: 12 })));
});

test('rejects bad scores', async () => {
  await assertFails(put(null, score()));                                   // not signed in
  await assertFails(put('bob', score()));                                  // uid mismatch
  await assertFails(put('alice', score({ time: 3 })));                     // below floor
  await assertFails(put('alice', score({ time: '15' })));
  await assertFails(put('alice', score({ lvl: 'insane' })));
  await assertFails(put('alice', score({ date: OLD })));
  await assertFails(put('alice', score({ name: '' })));
  await assertFails(put('alice', score({ name: 'x'.repeat(15) })));
  await assertFails(put('alice', score({ name: 'a<b>' })));
  await assertFails(put('alice', score({ splits: Array(7).fill(2) })));
  await assertFails(put('alice', score({ frames: Array(4001).fill({ t: 0 }) })));
  await assertFails(put('alice', score({ extra: 1 })));
  await assertFails(setDoc(doc(fs('alice'), 'scores', 'wrong_id'), score()));
});

test('only a faster run by the same player updates; no deletes', async () => {
  await put('alice', score());
  await assertFails(put('alice', score({ time: 20 })));
  await assertFails(put('bob', score({ time: 12, uid: 'bob' })));
  await assertFails(deleteDoc(doc(fs('alice'), 'scores', id(score()))));
  await assertFails(setDoc(doc(fs('alice'), 'other', 'x'), { a: 1 }));
});

// ── Realtime Database rooms ──────────────────────────────────
const player = (uid, over = {}) => ({ uid, name: 'Remy', color: '#ff4444', joinedAt: 1, x: 0, z: 0, yaw: 0, rk: '', finished: false, finishTime: 0, ...over });

test('normal room flow', async () => {
  const a = db('alice'), b = db('bob');
  await assertSucceeds(set(ref(a, 'rooms/AB12'), { host: 'p_a', level: 'easy', createdAt: Date.now() }));
  await assertSucceeds(set(ref(a, 'rooms/AB12/sync/p_a'), serverTimestamp()));
  await assertSucceeds(remove(ref(a, 'rooms/AB12/sync/p_a')));
  await assertSucceeds(update(ref(a, 'rooms/AB12/players/p_a'), player('alice')));
  await assertSucceeds(get(ref(b, 'rooms/AB12')));
  await assertSucceeds(update(ref(b, 'rooms/AB12/players/p_b'), player('bob')));
  await assertSucceeds(update(ref(a, 'rooms/AB12'), { level: 'hard' }));
  await assertSucceeds(update(ref(a, 'rooms/AB12'), { host: 'p_a', race: { match: 1, round: 1, seed: 42, level: 'hard', startAt: Date.now() } }));
  await assertSucceeds(set(ref(b, 'rooms/AB12/cheese'), { rk: '1_1', pid: 'p_b', name: 'Remy' }));
  await assertSucceeds(update(ref(b, 'rooms/AB12/players/p_b'), { x: 3, z: 4, yaw: 1 }));
  // host leaves; last one out removes the room
  await assertSucceeds(remove(ref(a, 'rooms/AB12/players/p_a')));
  await assertSucceeds(update(ref(b, 'rooms/AB12'), { host: 'p_b' }));
  await assertSucceeds(remove(ref(b, 'rooms/AB12/players/p_b')));
  await assertSucceeds(remove(ref(b, 'rooms/AB12')));
});

test('rejects root writes, listing and tampering', async () => {
  const a = db('alice'), b = db('bob');
  await assertFails(get(ref(a, '/')));
  await assertFails(get(ref(a, 'rooms')));
  await assertFails(set(ref(a, '/'), null));
  await assertFails(set(ref(a, 'rooms'), null));
  await assertFails(set(ref(db(null), 'rooms/AB12'), { host: 'x', level: 'easy', createdAt: 1 }));
  await assertFails(set(ref(a, 'rooms/bad!'), { host: 'x', level: 'easy', createdAt: 1 }));
  await set(ref(a, 'rooms/AB12'), { host: 'p_a', level: 'easy', createdAt: Date.now() });
  await update(ref(a, 'rooms/AB12/players/p_a'), player('alice'));
  await assertFails(remove(ref(b, 'rooms/AB12')));                           // room has players
  await assertFails(set(ref(b, 'rooms/AB12'), { host: 'p_b', level: 'easy', createdAt: 1 }));
  await assertFails(update(ref(b, 'rooms/AB12/players/p_a'), { x: 99 }));   // someone else's record
  await assertFails(remove(ref(b, 'rooms/AB12/players/p_a')));
  await assertFails(update(ref(b, 'rooms/AB12/players/p_b'), player('alice')));
  await assertFails(update(ref(a, 'rooms/AB12/players/p_a'), { name: 'x'.repeat(20) }));
  await assertFails(update(ref(a, 'rooms/AB12/players/p_a'), { hacked: true }));
  await assertFails(update(ref(a, 'rooms/AB12'), { level: 'insane' }));
  await assertFails(update(ref(a, 'rooms/AB12'), { junk: 1 }));
  await assertFails(set(ref(a, 'rooms/AB12/race'), { match: 1, round: 9, seed: 1, level: 'easy', startAt: 1 }));
});

test('abandoned rooms older than a day can be cleared', async () => {
  await env.withSecurityRulesDisabled((ctx) => set(ref(ctx.database(), 'rooms/OLD1'),
    { host: 'p_x', level: 'easy', createdAt: Date.now() - 2 * 864e5, players: { p_x: player('ghost') } }));
  await assertSucceeds(remove(ref(db('bob'), 'rooms/OLD1')));
});
