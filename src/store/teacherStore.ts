import { create } from 'zustand';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/getFirestore';

interface TeacherState {
  upcomingLessons: any[];
  myStudents: any[];
  reviews: any[];
  isLoading: boolean;
  fetchTeacherData: (teacherId: string) => Promise<void>;
  updateLessonStatus: (lessonId: string, newStatus: string) => Promise<void>;
  addNewLesson: (lesson: any) => void;
  rescheduleLesson: (lessonId: string, newStartTime: string, newDateStr: string) => Promise<void>;
}

export const useTeacherStore = create<TeacherState>((set) => ({
  upcomingLessons: [],
  myStudents: [],
  reviews: [],
  isLoading: false,

  fetchTeacherData: async (teacherId: string) => {
    set({ isLoading: true });
    try {
      const lessonsQuery = query(collection(db, 'lessons'), where('teacherId', '==', teacherId));
      const lessonsSnapshot = await getDocs(lessonsQuery);
      const lessons = lessonsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

      const studentsQuery = query(collection(db, 'users'), where('assignedTeacherId', '==', teacherId));
      const studentsSnapshot = await getDocs(studentsQuery);
      const students = studentsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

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

  updateLessonStatus: async (lessonId: string, newStatus: string) => {
    try {
      const lessonRef = doc(db, 'lessons', lessonId);
      const extraFields =
        newStatus === 'completed' ? { completedAt: new Date().toISOString() } : {};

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

  addNewLesson: (lesson: any) => {
    set((state) => ({
      upcomingLessons: [lesson, ...state.upcomingLessons],
    }));
  },

  rescheduleLesson: async (lessonId: string, newStartTime: string, newDateStr: string) => {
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
            ? { ...lesson, startTime: newStartTime, dateStr: newDateStr, status: 'confirmed' }
            : lesson
        ),
      }));
    } catch (error) {
      console.error('Error rescheduling lesson:', error);
      throw error;
    }
  },
}));