import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../firebase/getFirestore';
import { useAuthStore } from '../store/authStore';

export interface StudentProgressStats {
  completed_lessons_total: number;
  completed_lessons_this_month: number;
  hours_learned_total: number;
  monthly_hours_goal: number;
  weekly_streak: number;
  lessons_balance: number;
  isLoading: boolean;
  error: string | null;
}

export const useStudentProgress = (): StudentProgressStats => {
  const { user, userData } = useAuthStore();
  const [stats, setStats] = useState<StudentProgressStats>({
    completed_lessons_total: 0,
    completed_lessons_this_month: 0,
    hours_learned_total: 0,
    monthly_hours_goal: userData?.stats?.monthly_hours_goal || 20,
    weekly_streak: 0,
    lessons_balance: 0,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    if (!user?.uid) {
      setStats(prev => ({ ...prev, isLoading: false }));
      return;
    }

    // Обновляем цель из профиля, если она изменилась
    const goalFromProfile = userData?.stats?.monthly_hours_goal || 20;
    setStats(prev => ({
      ...prev,
      monthly_hours_goal: goalFromProfile,
      isLoading: true,
      error: null
    }));

    const lessonsRef = collection(db, 'lessons');
    const q = query(
      lessonsRef,
      where('studentId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      try {
        const lessons = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];

        const completedLessons = lessons.filter(l => l.status === 'completed');
        const pendingLessons = lessons.filter(l => l.status === 'pending' || l.status === 'confirmed');

        const completed_lessons_total = completedLessons.length;

        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const completed_lessons_this_month = completedLessons.filter(l => {
          const completedAt = l.completedAt ? new Date(l.completedAt) : null;
          return completedAt && completedAt >= startOfMonth;
        }).length;

        const hours_learned_total = completedLessons.reduce((sum, l) => {
          const duration = l.durationMinutes || l.duration || 60;
          return sum + (duration / 60);
        }, 0);

        const weekly_streak = calculateWeeklyStreak(completedLessons);
        const lessons_balance = pendingLessons.length;

        setStats({
          completed_lessons_total,
          completed_lessons_this_month,
          hours_learned_total: Math.round(hours_learned_total * 10) / 10,
          monthly_hours_goal: goalFromProfile,
          weekly_streak,
          lessons_balance,
          isLoading: false,
          error: null,
        });
      } catch (err) {
        console.error('Error calculating student progress:', err);
        setStats(prev => ({ ...prev, isLoading: false, error: 'Failed to calculate progress' }));
      }
    }, (err) => {
      console.error('Snapshot error:', err);
      setStats(prev => ({ ...prev, isLoading: false, error: 'Failed to listen for lessons' }));
    });

    return () => unsubscribe();
  }, [user?.uid, userData?.stats?.monthly_hours_goal]);

  return stats;
};

function calculateWeeklyStreak(completedLessons: any[]): number {
  if (completedLessons.length === 0) return 0;

  const weeksWithLessons = new Set<string>();

  completedLessons.forEach(lesson => {
    const date = lesson.completedAt ? new Date(lesson.completedAt) : new Date(lesson.createdAt);
    const weekKey = getISOWeekKey(date);
    weeksWithLessons.add(weekKey);
  });

  let streak = 0;
  const today = new Date();
  let currentWeekKey = getISOWeekKey(today);

  if (!weeksWithLessons.has(currentWeekKey)) {
    currentWeekKey = getPreviousWeekKey(currentWeekKey);
  }

  while (weeksWithLessons.has(currentWeekKey)) {
    streak++;
    currentWeekKey = getPreviousWeekKey(currentWeekKey);
  }

  return streak;
}

function getISOWeekKey(date: Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getPreviousWeekKey(weekKey: string): string {
  const [yearStr, weekStr] = weekKey.split('-W');
  let year = parseInt(yearStr, 10);
  let week = parseInt(weekStr, 10);

  week--;
  if (week === 0) {
    year--;
    week = 52;
  }
  return `${year}-W${String(week).padStart(2, '0')}`;
}