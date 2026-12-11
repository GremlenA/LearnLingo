import { useState, useEffect, useMemo } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useTeacherStudents } from '../../hooks/useTeacherStudents';
import { useTeacherStore } from '../../store/teacherStore';

import { ScheduleLessonModal } from '../ScheduleLessonModal/ScheduleLessonModal';
import { DashboardStats } from './DashboardStats';
import { LessonCard } from './LessonCard';
import css from './ScheduleTab.module.css';

const parseLessonDate = (rawDate: any): Date | null => {
  if (!rawDate) return null;
  if (typeof rawDate?.toDate === 'function') return rawDate.toDate();
  if (typeof rawDate?.seconds === 'number') return new Date(rawDate.seconds * 1000);
  const parsed = new Date(rawDate);
  return isNaN(parsed.getTime()) ? null : parsed;
};

export const ScheduleTab = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState('upcoming');

  const { user, userData } = useAuthStore();
  const { students } = useTeacherStudents(user?.uid);
  const { upcomingLessons = [], fetchTeacherData } = useTeacherStore();

  useEffect(() => {
    if (user?.uid) {
      fetchTeacherData(user.uid);
    }
  }, [user?.uid, fetchTeacherData]);

  const isUpcoming = (status: string) =>
    status === 'confirmed' || status === 'pending' || status === 'scheduled';

  const upcomingCount = upcomingLessons.filter((l: any) => isUpcoming(l.status)).length;
  const completedCount = upcomingLessons.filter((l: any) => l.status === 'completed').length;
  const canceledCount = upcomingLessons.filter((l: any) => l.status === 'canceled').length;

  const lessonsThisMonth = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const completedInCurrentMonth = upcomingLessons.filter((lesson: any) => {
      if (lesson.status !== 'completed') return false;

      const parsed =
        parseLessonDate(lesson.completedAt) ||
        parseLessonDate(lesson.startTime) ||
        parseLessonDate(lesson.createdAt);

      if (!parsed) return true;

      return parsed.getMonth() === currentMonth && parsed.getFullYear() === currentYear;
    }).length;

    return completedInCurrentMonth || userData?.stats?.completed_lessons_this_month || 0;
  }, [upcomingLessons, userData?.stats?.completed_lessons_this_month]);

  const lessonsGoal = userData?.stats?.monthly_hours_goal || 20;

  const activeStudents = students?.length || 0;

  const studentsGrowth = useMemo(() => {
    if (!students || students.length === 0) return 0;

    const startOfWeek = new Date();
    const day = startOfWeek.getDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    startOfWeek.setDate(startOfWeek.getDate() - diffToMonday);
    startOfWeek.setHours(0, 0, 0, 0);
    const weekStartMs = startOfWeek.getTime();

    return students.filter((student: any) => {
      const studentId = student.uid || student.id;

      const directDate = student.createdAt || student.joinedAt || student.firstLessonDate;
      const parsedDirect = parseLessonDate(directDate);
      if (parsedDirect) {
        return parsedDirect.getTime() >= weekStartMs;
      }

      const studentLessons = upcomingLessons.filter(
        (l: any) => l.studentId === studentId && l.status !== 'canceled'
      );
      if (studentLessons.length === 0) return false;

      const timestamps = studentLessons
        .map((l: any) => {
          const d = parseLessonDate(l.createdAt) || parseLessonDate(l.startTime);
          return d ? d.getTime() : 0;
        })
        .filter((ts: number) => ts > 0);

      if (timestamps.length === 0) return false;

      const firstLessonMs = Math.min(...timestamps);
      return firstLessonMs >= weekStartMs;
    }).length;
  }, [students, upcomingLessons]);

  const reviews = userData?.reviews || [];
  const totalReviews = reviews.length;
  const averageRatingRaw =
    totalReviews > 0
      ? reviews.reduce((sum: number, review: any) => sum + review.rating, 0) / totalReviews
      : 0;
  const averageRating = Number(averageRatingRaw.toFixed(1));

  const displayedLessons = upcomingLessons
    .filter((lesson: any) => {
      if (activeFilter === 'upcoming') return isUpcoming(lesson.status);
      if (activeFilter === 'completed') return lesson.status === 'completed';
      if (activeFilter === 'canceled') return lesson.status === 'canceled';
      return false;
    })
    .sort((a: any, b: any) => {
      const dA = parseLessonDate(a.createdAt) || parseLessonDate(a.startTime);
      const dB = parseLessonDate(b.createdAt) || parseLessonDate(b.startTime);
      return (dB ? dB.getTime() : 0) - (dA ? dA.getTime() : 0);
    });

  return (
    <div className={css.tabContainer}>
      <DashboardStats
        lessonsThisMonth={lessonsThisMonth}
        lessonsGoal={lessonsGoal}
        averageRating={averageRating}
        totalReviews={totalReviews}
        activeStudents={activeStudents}
        studentsGrowth={studentsGrowth}
      />

      <div className={css.controlsRow}>
        <div className={css.filters}>
          <button
            type="button"
            className={`${css.filterBtn} ${activeFilter === 'upcoming' ? css.active : ''}`}
            onClick={() => setActiveFilter('upcoming')}
          >
            Upcoming ({upcomingCount})
          </button>

          <button
            type="button"
            className={`${css.filterBtn} ${activeFilter === 'completed' ? css.active : ''}`}
            onClick={() => setActiveFilter('completed')}
          >
            Completed ({completedCount})
          </button>

          <button
            type="button"
            className={`${css.filterBtn} ${activeFilter === 'canceled' ? css.active : ''}`}
            onClick={() => setActiveFilter('canceled')}
          >
            Canceled ({canceledCount})
          </button>
        </div>

        <button type="button" className={css.createBtn} onClick={() => setIsModalOpen(true)}>
          + Schedule Lesson
        </button>
      </div>

      <div className={css.lessonsList}>
        {displayedLessons.length > 0 ? (
          displayedLessons.map((lesson: any) => (
            <LessonCard key={lesson.id} lesson={lesson} />
          ))
        ) : (
          <div className={css.emptyState}>
            No lessons in this category yet.
          </div>
        )}
      </div>

      {isModalOpen && (
        <ScheduleLessonModal
          onClose={() => setIsModalOpen(false)}
          students={students}
        />
      )}
    </div>
  );
};