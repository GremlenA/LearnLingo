import { useState, useEffect, useRef, useCallback } from 'react';
import {
  collection,
  query,
  where,
  onSnapshot,
  getDocs,
  documentId,
} from 'firebase/firestore';
import { db } from '../firebase/getFirestore';
import { useAuthStore } from '../store/authStore';

export interface ActiveTutor {
  id: string;
  name: string;
  surname: string;
  languages: string[];
  specialization: string;
  avatar_url: string;
  lessonsTogether: number;
  upcomingLessonsCount: number;
}

interface RawLesson {
  id: string;
  teacherId?: string;
  status?: string;
}

const chunkArray = <T,>(arr: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(arr.length / size) }, (_, i) =>
    arr.slice(i * size, i * size + size)
  );

export const useActiveTutors = (): {
  tutors: ActiveTutor[];
  isLoading: boolean;
  error: string | null;
} => {
  const { user, userData } = useAuthStore();
  const [tutors, setTutors] = useState<ActiveTutor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const teachersCacheRef = useRef(new Map<string, Record<string, unknown>>());
  const latestLessonsRef = useRef<RawLesson[]>([]);
  const favoritesRef = useRef<string[]>(userData?.favorites || []);

  useEffect(() => {
    favoritesRef.current = userData?.favorites || [];
  }, [userData?.favorites]);

  const buildTutorsList = useCallback(async () => {
    const relevantLessons = latestLessonsRef.current.filter(
      (l) =>
        l.status === 'confirmed' ||
        l.status === 'scheduled' ||
        l.status === 'pending' ||
        l.status === 'completed'
    );

    const teacherIdsFromLessons = [
      ...new Set(relevantLessons.map((l) => l.teacherId).filter(Boolean)),
    ] as string[];
    const allTeacherIds = [
      ...new Set([...teacherIdsFromLessons, ...favoritesRef.current]),
    ];

    if (allTeacherIds.length === 0) {
      setTutors([]);
      setIsLoading(false);
      return;
    }

    const missingIds = allTeacherIds.filter(
      (id) => !teachersCacheRef.current.has(id)
    );

    if (missingIds.length > 0) {
      const usersRef = collection(db, 'users');
      for (const chunk of chunkArray(missingIds, 10)) {
        const teachersQuery = query(usersRef, where(documentId(), 'in', chunk));
        const teachersSnapshot = await getDocs(teachersQuery);
        teachersSnapshot.forEach((docSnap) => {
          teachersCacheRef.current.set(
            docSnap.id,
            docSnap.data() as Record<string, unknown>
          );
        });
      }
    }

    const activeTutors: ActiveTutor[] = allTeacherIds
      .map((teacherId) => {
        const teacherData = teachersCacheRef.current.get(teacherId);
        if (!teacherData) return null;

        const teacherLessons = relevantLessons.filter(
          (l) => l.teacherId === teacherId
        );

        const lessonsTogether = teacherLessons.length;
        const upcomingLessonsCount = teacherLessons.filter(
          (l) =>
            l.status === 'confirmed' ||
            l.status === 'scheduled' ||
            l.status === 'pending'
        ).length;

        const rawLanguages = teacherData.languages;
        const languages: string[] =
          Array.isArray(rawLanguages) && rawLanguages.length > 0
            ? (rawLanguages as string[])
            : typeof teacherData.language === 'string' && teacherData.language
            ? [teacherData.language]
            : ['English'];

        const levels = teacherData.levels;
        const specialization =
          (teacherData.specialization as string) ||
          (teacherData.lesson_info as string) ||
          (teacherData.specializationLevel as string) ||
          (Array.isArray(levels) && levels.length > 0
            ? levels.slice(0, 2).join(' & ')
            : 'General & Conversational');

        const firstName =
          (teacherData.firstName as string) || (teacherData.name as string) || '';
        const lastName =
          (teacherData.lastName as string) || (teacherData.surname as string) || '';
        const photoURL = teacherData.photoURL as string | undefined;
        const avatarUrlRaw = teacherData.avatar_url as string | undefined;
        const avatarUrl =
          photoURL ||
          (avatarUrlRaw && !avatarUrlRaw.includes('ui-avatars.com')
            ? avatarUrlRaw
            : '');

        return {
          id: teacherId,
          name: firstName || (teacherData.displayName as string) || 'Teacher',
          surname: lastName,
          languages,
          specialization,
          avatar_url: avatarUrl,
          lessonsTogether,
          upcomingLessonsCount,
        };
      })
      .filter(Boolean) as ActiveTutor[];

    activeTutors.sort((a, b) => b.lessonsTogether - a.lessonsTogether);

    setTutors(activeTutors);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      latestLessonsRef.current = [];
      setTutors([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    let isMounted = true;
    const lessonsQuery = query(
      collection(db, 'lessons'),
      where('studentId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      lessonsQuery,
      async (lessonsSnapshot) => {
        try {
          latestLessonsRef.current = lessonsSnapshot.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          })) as RawLesson[];

          if (isMounted) {
            await buildTutorsList();
          }
        } catch (err) {
          console.error('Error fetching active tutors:', err);
          if (isMounted) {
            setError('Failed to load tutors');
            setIsLoading(false);
          }
        }
      },
      (err) => {
        console.error('Lessons snapshot error:', err);
        if (isMounted) {
          setError('Failed to listen for lessons');
          setIsLoading(false);
        }
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [user?.uid, buildTutorsList]);

  useEffect(() => {
    if (user?.uid) {
      buildTutorsList().catch((err) =>
        console.error('Error updating favorite tutors:', err)
      );
    }
  }, [user?.uid, userData?.favorites, buildTutorsList]);

  return { tutors, isLoading, error };
};