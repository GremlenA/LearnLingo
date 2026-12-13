import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../firebase/getFirestore';
import { useAuthStore } from '../store/authStore';

export interface ActiveTutor {
  id: string;
  name: string;
  surname: string;
  languages: string[];
  spokenLanguages?: string[];
  levels: string[];
  price_per_hour: number;
  avatar_url: string;
  rating: number;
  lessons_done: number;
  nextLesson?: {
    dateStr: string;
    time: string;
    status: string;
  };
}

export const useActiveTutors = (): { tutors: ActiveTutor[]; isLoading: boolean; error: string | null } => {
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

    // Сначала получаем уроки студента один раз (getDocs), чтобы найти ID преподавателей
    const fetchData = async () => {
      try {
        const lessonsRef = collection(db, 'lessons');
        const lessonsQuery = query(
          lessonsRef,
          where('studentId', '==', user.uid),
          where('status', 'in', ['confirmed', 'completed', 'pending']),
          orderBy('createdAt', 'desc'),
          limit(20)
        );

        const lessonsSnapshot = await getDocs(lessonsQuery);
        const lessons = lessonsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];

        // Уникальные ID преподавателей из уроков
        const teacherIdsFromLessons = [...new Set(lessons.map(l => l.teacherId).filter(Boolean))];

        // Также добавляем из избранного
        const favoriteIds = userData?.favorites || [];
        const allTeacherIds = [...new Set([...teacherIdsFromLessons, ...favoriteIds])];

        if (!isMounted) return;

        if (allTeacherIds.length === 0) {
          setTutors([]);
          setIsLoading(false);
          return;
        }

        // Получаем профили преподавателей из users коллекции
        const usersRef = collection(db, 'users');
        const teachersMap = new Map<string, any>();

        // Firestore 'in' query ограничен 10 элементами, разбиваем на чанки
        const chunkArray = (arr: string[], size: number) =>
          Array.from({ length: Math.ceil(arr.length / size) }, (_, i) => arr.slice(i * size, i * size + size));

        const idChunks = chunkArray(allTeacherIds, 10);

        for (const chunk of idChunks) {
          const teachersQuery = query(usersRef, where('__name__', 'in', chunk), where('role', '==', 'teacher'));
          const teachersSnapshot = await getDocs(teachersQuery);

          teachersSnapshot.forEach(doc => {
            teachersMap.set(doc.id, doc.data());
          });
        }

        if (!isMounted) return;

        // Формируем список активных тьюторов
        const activeTutors: ActiveTutor[] = allTeacherIds.map(teacherId => {
          const teacherData = teachersMap.get(teacherId);
          const teacherLessons = lessons.filter(l => l.teacherId === teacherId);

          // Находим ближайший урок
          const upcomingLesson = teacherLessons
            .filter(l => l.status === 'confirmed' || l.status === 'pending')
            .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())[0];

          return {
            id: teacherId,
            name: teacherData?.firstName || teacherData?.name || 'Unknown',
            surname: teacherData?.lastName || teacherData?.surname || '',
            languages: teacherData?.languages || teacherData?.language ? [teacherData.language] : ['English'],
            spokenLanguages: teacherData?.spokenLanguages || [],
            levels: teacherData?.levels || teacherData?.specializationLevel ? [teacherData.specializationLevel] : ['B2'],
            price_per_hour: teacherData?.hourlyRate || teacherData?.price_per_hour || 0,
            avatar_url: teacherData?.photoURL || teacherData?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(teacherData?.firstName + ' ' + teacherData?.lastName || 'Teacher')}&background=FBE9BA&color=121417&size=128&bold=true`,
            rating: teacherData?.rating || 0,
            lessons_done: teacherData?.lessons_done || 0,
            nextLesson: upcomingLesson ? {
              dateStr: upcomingLesson.dateStr || upcomingLesson.day || '',
              time: upcomingLesson.time || upcomingLesson.startTime || '',
              status: upcomingLesson.status
            } : undefined
          };
        }).filter(t => t.name !== 'Unknown'); // Фильтруем не найденных

        setTutors(activeTutors);
        setIsLoading(false);
      } catch (err) {
        console.error('Error fetching active tutors:', err);
        if (isMounted) {
          setError('Failed to load tutors');
          setIsLoading(false);
        }
      }
    };

    fetchData();

    // Также подписываемся на изменения уроков для обновления в реальном времени
    const lessonsRef = collection(db, 'lessons');
    const lessonsQuery = query(
      lessonsRef,
      where('studentId', '==', user.uid),
      where('status', 'in', ['confirmed', 'completed', 'pending']),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    const unsubscribeLessons = onSnapshot(lessonsQuery, () => {
      // При изменении уроков просто перезагружаем данные
      fetchData();
    }, (err) => {
      console.error('Lessons snapshot error:', err);
      if (isMounted) {
        setError('Failed to listen for lessons');
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribeLessons();
    };
  }, [user?.uid, userData?.favorites]);

  return { tutors, isLoading, error };
};