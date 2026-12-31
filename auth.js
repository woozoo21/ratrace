// ============================================================
// AUTH.JS — anonymous Firebase sign-in. Rules use the uid to tell who wrote
// a score or a player record; there are no accounts or passwords.
// ============================================================

import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';

let ready = null;

export function initAuth(fbApp) {
  const auth = getAuth(fbApp);
  ready = new Promise((resolve, reject) => {
    const off = onAuthStateChanged(auth, (user) => {
      if (user) { off(); resolve(user.uid); }
    });
    signInAnonymously(auth).catch((e) => { off(); reject(e); });
  });
  ready.catch((e) => console.error('Sign-in failed', e));
}

/** Resolves to this browser's anonymous uid once signed in. */
export function getUid() {
  if (!ready) return Promise.reject(new Error('initAuth was not called'));
  return ready;
}
