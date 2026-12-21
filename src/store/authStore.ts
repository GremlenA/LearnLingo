import type { Review } from '../types';
import { create } from 'zustand';
import {
  signInWithPopup,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import type { User, Unsubscribe } from 'firebase/auth';
import {
  doc,
  getDoc,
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
  currentLevel?: string;
  specializationLevel?: string;
  reviews?: Review[];
  nativeLanguage?: string;
  country?: string;
  age?: string | number;
  gender?: 'Male' | 'Female' | 'Other' | string;
  learningGoals?: string;
  topicsOfInterest?: string[];
  shortBio?: string;
  contactMethod?: 'Phone' | 'Telegram' | 'WhatsApp';
  phone?: string;
  [key: string]: unknown;
}

export interface RegisterExtraData extends Partial<UserData> {
  level?: string;
  price?: number | string;
}

interface AuthState {
  user: User | null;
  userRole: 'student' | 'teacher' | null;
  userData: UserData | null;
  googleAccessToken: string | null;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setGoogleToken: (token: string | null) => void;
  updateUserData: (newData: Partial<UserData>) => void;
  registerWithEmail: (
    email: string,
    pass: string,
    role: 'student' | 'teacher',
    name: string,
    extraData?: RegisterExtraData
  ) => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  loginWithGoogle: (roleForNewUser?: 'student' | 'teacher') => Promise<void>;
  loginWithFacebook: (roleForNewUser?: 'student' | 'teacher') => Promise<void>;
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

const createTeacherCardIfNeeded = async (
  uid: string,
  name: string,
  extraData: RegisterExtraData = {},
  photoURL?: string | null
) => {
  const teacherRef = doc(db, 'teachers', uid);
  const existing = await getDoc(teacherRef);
  if (existing.exists()) return;

  const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    name || 'Teacher'
  )}&background=FBE9BA&color=121417&size=128&bold=true`;

  await setDoc(teacherRef, {
    name: extraData.firstName || name.split(' ')[0] || 'Teacher',
    surname: extraData.lastName || name.split(' ').slice(1).join(' ') || '',
    languages: extraData.language ? [extraData.language] : ['English'],
    levels: extraData.level ? [extraData.level] : ['B2 Upper-Intermediate'],
    price_per_hour: Number(extraData.price) || 0,
    avatar_url: photoURL || fallbackAvatar,
    rating: 0,
    reviews: [],
    lessons_done: 0,
    experience:
      'New teacher on the platform. Ready to help you achieve your goals!',
    conditions: ['First lesson is free'],
  });
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  userRole: null,
  userData: null,
  googleAccessToken: null,
  isLoading: true,

  setUser: (user) => set({ user }),
  setGoogleToken: (token) => set({ googleAccessToken: token }),

  updateUserData: (newData) =>
    set((state) => ({
      userData: state.userData ? { ...state.userData, ...newData } : null,
    })),

  checkUserRole: async (uid: string) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        const data = userDoc.data() as UserData;
        set({ userRole: data.role, userData: data });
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
      await createTeacherCardIfNeeded(user.uid, name, extraData, user.photoURL);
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

  loginWithGoogle: async (roleForNewUser = 'student') => {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;

    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential?.accessToken || null;

    const userDocRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userDocRef);

    if (!userDoc.exists()) {
      const dataToSave = createDefaultUserData(user, roleForNewUser);
      await setDoc(userDocRef, dataToSave);

      if (roleForNewUser === 'teacher') {
        await createTeacherCardIfNeeded(
          user.uid,
          user.displayName || 'Teacher',
          {},
          user.photoURL
        );
      }

      set({
        user,
        userRole: roleForNewUser,
        userData: dataToSave,
        googleAccessToken: token,
      });
    } else {
      const data = userDoc.data() as UserData;
      set({
        user,
        userRole: data.role,
        userData: data,
        googleAccessToken: token,
      });
    }
  },

  loginWithFacebook: async (roleForNewUser = 'student') => {
    const result = await signInWithPopup(auth, facebookProvider);
    const user = result.user;

    const userDocRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userDocRef);

    if (!userDoc.exists()) {
      const dataToSave = createDefaultUserData(user, roleForNewUser);
      await setDoc(userDocRef, dataToSave);

      if (roleForNewUser === 'teacher') {
        await createTeacherCardIfNeeded(
          user.uid,
          user.displayName || 'Teacher',
          {},
          user.photoURL
        );
      }

      set({ user, userRole: roleForNewUser, userData: dataToSave });
    } else {
      const data = userDoc.data() as UserData;
      set({ user, userRole: data.role, userData: data });
    }
  },

  initAuth: () => {
    return onAuthStateChanged(auth, async (user) => {
      if (user) {
        set({ user });
        await get().checkUserRole(user.uid);
      } else {
        set({
          user: null,
          userRole: null,
          userData: null,
          googleAccessToken: null,
        });
      }
      set({ isLoading: false });
    });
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