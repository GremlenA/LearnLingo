import { create } from 'zustand';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase/getFirestore';

export type LessonStatus =
  | 'pending'
  | 'confirmed'
  | 'scheduled'
  | 'completed'
  | 'canceled'
  | 'cancelled';

export interface Lesson {
  id: string;
  teacherId?: string;
  studentId?: string;
  teacherName?: string;
  studentName?: string;
  teacherAvatarUrl?: string;
  courseType?: string;
  subject?: string;
  lessonType?: string;
  startTime?: string;
  dateStr?: string;
  time?: string;
  durationMinutes?: number;
  status: LessonStatus | string;
  meetingUrl?: string;
  createdAt?: string;
  completedAt?: string;
  [key: string]: unknown;
}

export interface TeacherStudent {
  id: string;
  displayName?: string | null;
  firstName?: string;
  lastName?: string;
  photoURL?: string | null;
  email?: string | null;
  assignedTeacherId?: string;
  [key: string]: unknown;
}

interface TeacherState {
  upcomingLessons: Lesson[];
  myStudents: TeacherStudent[];
  reviews: Record<string, unknown>[];
  isLoading: boolean;
  fetchTeacherData: (teacherId: string) => Promise<void>;
  updateLessonStatus: (
    lessonId: string,
    newStatus: LessonStatus | string
  ) => Promise<void>;
  addNewLesson: (lesson: Lesson) => void;
  rescheduleLesson: (
    lessonId: string,
    newStartTime: string,
    newDateStr: string
  ) => Promise<void>;
}

export const useTeacherStore = create<TeacherState>((set) => ({
  upcomingLessons: [],
  myStudents: [],
  reviews: [],
  isLoading: false,

  fetchTeacherData: async (teacherId: string) => {
    set({ isLoading: true });
    try {
      const lessonsQuery = query(
        collection(db, 'lessons'),
        where('teacherId', '==', teacherId)
      );
      const lessonsSnapshot = await getDocs(lessonsQuery);
      const lessons: Lesson[] = lessonsSnapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          ...data,
          id: docSnap.id,
          status: (data.status as LessonStatus | string) || 'pending',
        } as Lesson;
      });

      const studentsQuery = query(
        collection(db, 'users'),
        where('assignedTeacherId', '==', teacherId)
      );
      const studentsSnapshot = await getDocs(studentsQuery);
      const students: TeacherStudent[] = studentsSnapshot.docs.map(
        (docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<TeacherStudent, 'id'>),
        })
      );

      set({
        upcomingLessons: lessons,
        myStudents: students,
        isLoading: false,
      });
    } catch (error) {
      console.error('Ошибка при загрузке данных преподавателя:', error);
      set({ isLoading: false });
    }
  },

  updateLessonStatus: async (lessonId: string, newStatus: LessonStatus | string) => {
    try {
      const lessonRef = doc(db, 'lessons', lessonId);
      const extraFields =
        newStatus === 'completed'
          ? { completedAt: new Date().toISOString() }
          : {};

      await updateDoc(lessonRef, {
        status: newStatus,
        ...extraFields,
      });

      set((state) => ({
        upcomingLessons: state.upcomingLessons.map((lesson) =>
          lesson.id === lessonId
            ? { ...lesson, status: newStatus, ...extraFields }
            : lesson
        ),
      }));
    } catch (error) {
      console.error('Ошибка при обновлении статуса урока:', error);
    }
  },

  addNewLesson: (lesson: Lesson) => {
    set((state) => ({
      upcomingLessons: [lesson, ...state.upcomingLessons],
    }));
  },

  rescheduleLesson: async (
    lessonId: string,
    newStartTime: string,
    newDateStr: string
  ) => {
    try {
      const lessonRef = doc(db, 'lessons', lessonId);
      await updateDoc(lessonRef, {
        startTime: newStartTime,
        dateStr: newDateStr,
        status: 'confirmed',
      });

      set((state) => ({
        upcomingLessons: state.upcomingLessons.map((lesson) =>
          lesson.id === lessonId
            ? {
                ...lesson,
                startTime: newStartTime,
                dateStr: newDateStr,
                status: 'confirmed',
              }
            : lesson
        ),
      }));
    } catch (error) {
      console.error('Error rescheduling lesson:', error);
      throw error;
    }
  },
}));