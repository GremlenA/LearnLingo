import { useEffect, useState } from 'react';
import { beforeAuthStateChanged } from 'firebase/auth';
import {
  collection, deleteDoc, doc, limit, onSnapshot, orderBy, query,
  serverTimestamp, setDoc, Timestamp,
} from 'firebase/firestore';
import { auth, db } from './getFirestore';

const interval = 30_000;
const timeout = 90_000;
const sessions = (uid: string) => collection(db, 'presence', uid, 'sessions');

export function usePublishPresence(uid?: string) {
  useEffect(() => {
    if (!uid) return;
    // Each tab owns only its own document. Closing one must not hide the others.
    const session = doc(sessions(uid));
    let timer: ReturnType<typeof setInterval> | undefined;
    let pending = false;
    const pulse = () => {
      if (pending || !navigator.onLine || auth.currentUser?.uid !== uid) return;
      pending = true;
      void setDoc(session, { lastSeen: serverTimestamp() })
        .catch(error => console.warn('Could not update presence', error))
        .finally(() => { pending = false; });
    };
    const start = () => {
      if (timer !== undefined) return;
      pulse();
      timer = setInterval(pulse, interval);
    };
    const stop = () => {
      if (timer === undefined) return;
      clearInterval(timer);
      timer = undefined;
      if (auth.currentUser?.uid === uid) {
        return deleteDoc(session).catch(error => console.warn('Could not clear presence', error));
      }
    };
    const unsubscribe = beforeAuthStateChanged(auth, async next => {
      if (next?.uid === uid) return;
      const removal = stop();
      // Give the authenticated delete a chance without blocking offline sign-out.
      if (removal && navigator.onLine) {
        await Promise.race([removal, new Promise(resolve => setTimeout(resolve, 1200))]);
      }
    }, start);
    start();
    window.addEventListener('pagehide', stop);
    window.addEventListener('pageshow', start);
    window.addEventListener('online', pulse);
    return () => {
      unsubscribe();
      window.removeEventListener('pagehide', stop);
      window.removeEventListener('pageshow', start);
      window.removeEventListener('online', pulse);
      stop();
    };
  }, [uid]);
}

export function useOnline(uid?: string) {
  const [onlineId, setOnlineId] = useState<string>();
  useEffect(() => {
    if (!uid) return;
    let timer: ReturnType<typeof setTimeout>;
    const offline = () => setOnlineId(undefined);
    const latest = query(sessions(uid), orderBy('lastSeen', 'desc'), limit(1));
    const unsubscribe = onSnapshot(latest, { includeMetadataChanges: true }, snapshot => {
      clearTimeout(timer);
      const seen = snapshot.docs[0]?.get('lastSeen', { serverTimestamps: 'previous' });
      const remaining = seen instanceof Timestamp ? seen.toMillis() + timeout - Date.now() : 0;
      if (snapshot.metadata.fromCache || !navigator.onLine || remaining <= 0) {
        offline();
        return;
      }
      setOnlineId(uid);
      timer = setTimeout(offline, Math.min(remaining, timeout));
    }, error => {
      offline();
      console.warn('Could not read presence', error);
    });
    window.addEventListener('offline', offline);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('offline', offline);
      unsubscribe();
    };
  }, [uid]);
  return Boolean(uid && uid === onlineId);
}
