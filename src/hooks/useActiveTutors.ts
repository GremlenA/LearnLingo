import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, getDocs } from 'firebase/firestore';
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

export const useActiveTutors = (): {
  tutors: ActiveTutor[];
  isLoading: boolean;
  error: string | null;
} => {
  const { user, userData } = useAuthStore();
  const [tutors, setTutors] = useState<ActiveTutor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.uid) {
      setTutors([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    let isMounted = true;

    const lessonsRef = collection(db, 'lessons');
    const lessonsQuery = query(lessonsRef, where('studentId', '==', user.uid));

    const unsubscribe = onSnapshot(
      lessonsQuery,
      async (lessonsSnapshot) => {
        try {
          const allLessons = lessonsSnapshot.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          })) as any[];

          // Берём только активные или завершённые уроки (исключаем canceled)
          const relevantLessons = allLessons.filter(
            (l) =>
              l.status === 'confirmed' ||
              l.status === 'scheduled' ||
              l.status === 'pending' ||
              l.status === 'completed'
          );

          const teacherIdsFromLessons = [
            ...new Set(relevantLessons.map((l) => l.teacherId).filter(Boolean)),
          ];
          const favoriteIds = userData?.favorites || [];
          const allTeacherIds = [
            ...new Set([...teacherIdsFromLessons, ...favoriteIds]),
          ];

          if (!isMounted) return;

          if (allTeacherIds.length === 0) {
            setTutors([]);
            setIsLoading(false);
            return;
          }

          const usersRef = collection(db, 'users');
          const teachersMap = new Map<string, any>();

          const chunkArray = (arr: string[], size: number) =>
            Array.from({ length: Math.ceil(arr.length / size) }, (_, i) =>
              arr.slice(i * size, i * size + size)
            );

          for (const chunk of chunkArray(allTeacherIds, 10)) {
            const teachersQuery = query(usersRef, where('__name__', 'in', chunk));
            const teachersSnapshot = await getDocs(teachersQuery);
            teachersSnapshot.forEach((docSnap) => {
              teachersMap.set(docSnap.id, docSnap.data());
            });
          }

          if (!isMounted) return;

          const activeTutors: ActiveTutor[] = allTeacherIds
            .map((teacherId) => {
              const teacherData = teachersMap.get(teacherId);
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

              // Корректно собираем языки без бага с приоритетом операторов
              const rawLanguages = teacherData.languages;
              const languages: string[] = Array.isArray(rawLanguages) && rawLanguages.length > 0
                ? rawLanguages
                : teacherData.language
                ? [teacherData.language]
                : ['English'];

              // Подзаголовок специализации (как в макете: "English • Conversational & Business")
              const specialization =
                teacherData.specialization ||
                teacherData.lesson_info ||
                teacherData.specializationLevel ||
                (Array.isArray(teacherData.levels) && teacherData.levels.length > 0
                  ? teacherData.levels.slice(0, 2).join(' & ')
                  : 'General & Conversational');

              const firstName = teacherData.firstName || teacherData.name || '';
              const lastName = teacherData.lastName || teacherData.surname || '';
              const avatarUrl =
                teacherData.photoURL ||
                (teacherData.avatar_url && !teacherData.avatar_url.includes('ui-avatars.com')
                  ? teacherData.avatar_url
                  : '');

              return {
                id: teacherId,
                name: firstName || teacherData.displayName || 'Teacher',
                surname: lastName,
                languages,
                specialization,
                avatar_url: avatarUrl,
                lessonsTogether,
                upcomingLessonsCount,
              };
            })
            .filter(Boolean) as ActiveTutor[];

          // Сначала показываем тех, с кем уже были или запланированы уроки
          activeTutors.sort((a, b) => b.lessonsTogether - a.lessonsTogether);

          setTutors(activeTutors);
          setIsLoading(false);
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
  }, [user?.uid, userData?.favorites]);

  return { tutors, isLoading, error };
};