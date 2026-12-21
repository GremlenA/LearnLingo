import { profileOptions } from '../constants/learningOptions';
import type { Review } from '../types';
import { create } from 'zustand';
import {
  signInWithPopup,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import type { User, Unsubscribe } from 'firebase/auth';
import {
  doc,
  getDoc,
  runTransaction,
  setDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  facebookProvider,
} from '../firebase/getFirestore';

export interface UserStats {
  completed_lessons_total: number;
  completed_lessons_this_month: number;
  hours_learned_total: number;
  monthly_hours_goal: number;
  weekly_streak: number;
  lessons_balance: number;
}

export interface UserData {
  defaultMeetingLink?: string;
  uid: string;
  email: string | null;
  displayName: string | null;
  firstName?: string;
  lastName?: string;
  photoURL?: string | null;
  role: 'student' | 'teacher';
  createdAt: string;
  favorites: string[];
  stats: UserStats;
  hasCompletedOnboarding: boolean;
  language?: string;
  level?: string;
  hourlyRate?: number | string;
  mainGoal?: string;
  teachingTopics?: string[];
  reviews?: Review[];
  nativeLanguage?: string;
  country?: string;
  age?: string | number;
  gender?: 'Male' | 'Female' | 'Other' | string;
  learningGoal?: string;
  topicsOfInterest?: string[];
  shortBio?: string;
  contactMethod?: 'Phone' | 'Telegram' | 'WhatsApp';
  phone?: string;
  [key: string]: unknown;
}

type RegisterExtraData = Partial<UserData>;

interface AuthState {
  user: User | null;
  userRole: 'student' | 'teacher' | null;
  userData: UserData | null;
  isLoading: boolean;
  pendingUser: User | null;
  socialBusy: boolean;
  loginWithSocial: (provider: 'Google' | 'Facebook') => Promise<boolean>;
  finishSocialSignup: (role: UserData['role']) => Promise<void>;
  cancelSocialSignup: () => Promise<void>;
  savePreferences: (newData: Partial<UserData>) => Promise<void>;
  registerWithEmail: (
    email: string,
    pass: string,
    role: 'student' | 'teacher',
    name: string,
    extraData?: RegisterExtraData
  ) => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  checkUserRole: (uid: string) => Promise<void>;
  initAuth: () => Unsubscribe;
  addToFavorites: (teacherId: string) => Promise<void>;
  removeFromFavorites: (teacherId: string) => Promise<void>;
  checkIfFavorite: (teacherId: string) => boolean;
}

const DEFAULT_STATS: UserStats = {
  completed_lessons_total: 0,
  completed_lessons_this_month: 0,
  hours_learned_total: 0,
  monthly_hours_goal: 20,
  weekly_streak: 0,
  lessons_balance: 0,
};

const createDefaultUserData = (
  user: User,
  role: 'student' | 'teacher',
  overrides: Partial<UserData> = {}
): UserData => {
  const displayName = overrides.displayName ?? user.displayName ?? '';
  const nameParts = displayName.trim().split(/\s+/);

  return {
    uid: user.uid,
    email: user.email,
    displayName,
    firstName: overrides.firstName ?? nameParts[0] ?? '',
    lastName: overrides.lastName ?? nameParts.slice(1).join(' ') ?? '',
    photoURL: overrides.photoURL ?? user.photoURL ?? null,
    role,
    createdAt: new Date().toISOString(),
    hasCompletedOnboarding: false,
    favorites: [],
    stats: { ...DEFAULT_STATS },
    ...overrides,
  };
};

const teacherCard = (
  name: string,
  extraData: RegisterExtraData = {},
  photoURL?: string | null
) => {
  const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    name || 'Teacher'
  )}&background=FBE9BA&color=121417&size=128&bold=true`;

  return {
    name: extraData.firstName || name.split(' ')[0] || 'Teacher',
    surname: extraData.lastName || name.split(' ').slice(1).join(' ') || '',
    languages: extraData.language ? [extraData.language] : [],
    levels: extraData.level ? [extraData.level] : [],
    price_per_hour: Number(extraData.hourlyRate) || 0,
    avatar_url: photoURL || fallbackAvatar,
    rating: 0,
    reviews: [],
    lessons_done: 0,
    experience:
      'New teacher on the platform. Ready to help you achieve your goals!',
    conditions: ['First lesson is free'],
  };
};

const emptySession = { user: null, userRole: null, userData: null, pendingUser: null };
const profileSession = (user: User, data: UserData) => {
  if (data.role !== 'teacher' && data.role !== 'student') throw new Error('Missing profile role');
  const options = profileOptions(data);
  const userData = {
    ...data,
    language: options.languages[0] || '',
    level: options.levels[0] || '',
    hourlyRate: options.hourlyRate || '',
    teachingTopics: options.teachingTopics,
    learningGoal: data.learningGoal || String(data.learningGoals || ''),
  };
  return { user, userRole: data.role, userData, pendingUser: null };
};

export const useAuthStore = create<AuthState>((set, get) => ({
  ...emptySession,
  isLoading: true,
  socialBusy: false,

  savePreferences: async (newData) => {
    const { user, userData } = get();
    if (!user || !userData) throw new Error('Profile not loaded');
    const legacyLevel = userData.role === 'teacher' ? 'specializationLevel' : 'currentLevel';
    const changes = { ...newData };
    if (legacyLevel in userData && newData.level !== undefined) {
      changes[legacyLevel] = newData.level;
    }
    await updateDoc(doc(db, 'users', user.uid), changes);
    if (get().user?.uid === user.uid) {
      set(state => ({ userData: state.userData ? { ...state.userData, ...changes } : null }));
    }
  },

  checkUserRole: async (uid: string) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        const data = userDoc.data() as UserData;
        if (auth.currentUser?.uid === uid) set(profileSession(auth.currentUser, data));
      }
    } catch (error) {
      console.error('Ошибка при получении данных пользователя:', error);
    }
  },

  registerWithEmail: async (email, password, role, name, extraData = {}) => {
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );
    const user = userCredential.user;

    await updateProfile(user, { displayName: name });

    const userDataToSave = createDefaultUserData(user, role, {
      displayName: name,
      firstName: extraData.firstName || '',
      lastName: extraData.lastName || '',
      ...extraData,
    });

    await setDoc(doc(db, 'users', user.uid), userDataToSave);

    if (role === 'teacher') {
      const ref = doc(db, 'teachers', user.uid);
      if (!(await getDoc(ref)).exists()) await setDoc(ref, teacherCard(name, extraData, user.photoURL));
    }

    set({
      user: { ...user, displayName: name } as User,
      userRole: role,
      userData: userDataToSave,
    });
  },

  loginWithEmail: async (email, password) => {
    const userCredential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );
    set({ user: userCredential.user });
    await get().checkUserRole(userCredential.user.uid);
  },

  loginWithSocial: async (provider) => {
    if (get().socialBusy || get().pendingUser) throw new Error('Sign-in already in progress');
    set({ socialBusy: true });
    let signedIn: User | undefined;
    try {
      const result = await signInWithPopup(auth, provider === 'Google' ? googleProvider : facebookProvider);
      signedIn = result.user;
      const snapshot = await getDoc(doc(db, 'users', signedIn.uid));
      if (auth.currentUser !== signedIn) throw new Error('Session changed');
      if (!snapshot.exists()) {
        set({ ...emptySession, pendingUser: signedIn });
        return false;
      }
      set(profileSession(signedIn, snapshot.data() as UserData));
      return true;
    } catch (error) {
      if (signedIn && auth.currentUser === signedIn) {
        set(emptySession);
        await signOut(auth);
      }
      throw error;
    } finally {
      set({ socialBusy: false, isLoading: false });
    }
  },

  finishSocialSignup: async (role) => {
    const user = get().pendingUser;
    if (!user || get().socialBusy || auth.currentUser !== user) throw new Error('Session changed');
    set({ socialBusy: true });
    try {
      const ref = doc(db, 'users', user.uid);
      const data = await runTransaction(db, async (tx) => {
        // Another tab may have completed signup while the role picker was open.
        const existing = await tx.get(ref);
        if (existing.exists()) return existing.data() as UserData;
        const profile = createDefaultUserData(user, role);
        if (role === 'teacher') {
          const card = doc(db, 'teachers', user.uid);
          if (!(await tx.get(card)).exists()) {
            tx.set(card, teacherCard(user.displayName || 'Teacher', {}, user.photoURL));
          }
        }
        tx.set(ref, profile);
        return profile;
      });
      if (auth.currentUser !== user) throw new Error('Session changed');
      set(profileSession(user, data));
    } finally {
      set({ socialBusy: false });
    }
  },

  cancelSocialSignup: async () => {
    if (get().socialBusy || !get().pendingUser) return;
    set({ socialBusy: true });
    try {
      await signOut(auth);
      set(emptySession);
    } finally {
      set({ socialBusy: false });
    }
  },

  initAuth: () => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        set({ ...emptySession, isLoading: false });
        return;
      }
      // The popup handler owns the profile read during interactive sign-in.
      if (get().socialBusy || get().pendingUser === user || get().user === user) return;
      set({ ...emptySession, isLoading: true });
      try {
        const snapshot = await getDoc(doc(db, 'users', user.uid));
        if (!active || auth.currentUser !== user) return;
        if (snapshot.exists()) {
          set(profileSession(user, snapshot.data() as UserData));
        } else if (user.providerData.some(p => p.providerId === 'google.com' || p.providerId === 'facebook.com')) {
          set({ pendingUser: user });
        }
      } catch (error) {
        console.error('Could not restore profile', error);
      } finally {
        if (active && auth.currentUser === user) set({ isLoading: false });
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  },

  addToFavorites: async (teacherId: string) => {
    const user = get().user;
    if (!user) return;

    await updateDoc(doc(db, 'users', user.uid), {
      favorites: arrayUnion(teacherId),
    });

    const currentData = get().userData;
    if (currentData && !currentData.favorites?.includes(teacherId)) {
      set({
        userData: {
          ...currentData,
          favorites: [...(currentData.favorites || []), teacherId],
        },
      });
    }
  },

  removeFromFavorites: async (teacherId: string) => {
    const user = get().user;
    if (!user) return;

    await updateDoc(doc(db, 'users', user.uid), {
      favorites: arrayRemove(teacherId),
    });

    const currentData = get().userData;
    if (currentData) {
      set({
        userData: {
          ...currentData,
          favorites: (currentData.favorites || []).filter(
            (id: string) => id !== teacherId
          ),
        },
      });
    }
  },

  checkIfFavorite: (teacherId: string) => {
    const userData = get().userData;
    return userData?.favorites?.includes(teacherId) || false;
  },
}));