import { PresenceAvatar } from '../PresenceAvatar';
import React, { useState, useEffect, useMemo } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useTeacherStore } from '../../store/teacherStore';
import { useTeacherStudents } from '../../hooks/useTeacherStudents';
import { RescheduleLessonModal } from '../RescheduleLessonModal/RescheduleLessonModal';
import { ScheduleLessonModal } from '../ScheduleLessonModal/ScheduleLessonModal';
import css from './NextLessonCard.module.css';

const getInitials = (name: string) => {
  if (!name) return 'S';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

const formatTimeUntil = (startTimeIso?: string | null, durationMinutes = 60, nowMs = Date.now()) => {
  if (!startTimeIso) return 'Upcoming';
  const startMs = new Date(startTimeIso).getTime();
  if (isNaN(startMs)) return 'Upcoming';

  const endMs = startMs + durationMinutes * 60 * 1000;
  if (nowMs >= startMs && nowMs <= endMs) {
    return 'In progress';
  }

  const diffMs = startMs - nowMs;
  if (diffMs <= 0) return 'Starting soon';

  const totalMinutes = Math.floor(diffMs / 60000);
  if (totalMinutes < 60) {
    return `Starts in ${Math.max(1, totalMinutes)} min`;
  }

  const totalHours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;
  if (totalHours < 24) {
    return remainingMinutes > 0
      ? `Starts in ${totalHours}h ${remainingMinutes}m`
      : `Starts in ${totalHours} hr`;
  }

  const days = Math.floor(totalHours / 24);
  return days === 1 ? 'Starts tomorrow' : `Starts in ${days} days`;
};

const formatLessonSchedule = (startTimeIso?: string | null, durationMinutes = 60, fallbackDateStr?: string) => {
  if (!startTimeIso) return fallbackDateStr || 'Date not set';
  const start = new Date(startTimeIso);
  if (isNaN(start.getTime())) return fallbackDateStr || 'Date not set';

  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
  const now = new Date();

  const isToday =
    start.getDate() === now.getDate() &&
    start.getMonth() === now.getMonth() &&
    start.getFullYear() === now.getFullYear();

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow =
    start.getDate() === tomorrow.getDate() &&
    start.getMonth() === tomorrow.getMonth() &&
    start.getFullYear() === tomorrow.getFullYear();

  const dateLabel = isToday
    ? 'Today'
    : isTomorrow
    ? 'Tomorrow'
    : start.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const formatHm = (d: Date) =>
    `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

  return `${dateLabel} • ${formatHm(start)}–${formatHm(end)}`;
};

export const NextLessonCard: React.FC = () => {
  const { user } = useAuthStore();
  const { upcomingLessons = [], isLoading, fetchTeacherData } = useTeacherStore();
  const { students } = useTeacherStudents(user?.uid);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);

  useEffect(() => {
    if (user?.uid && upcomingLessons.length === 0) {
      fetchTeacherData(user.uid);
    }
  }, [user?.uid, upcomingLessons.length, fetchTeacherData]);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const nearestLesson = useMemo(() => {
    const active = upcomingLessons.filter(
      (l: any) => l.status === 'confirmed' || l.status === 'pending' || l.status === 'scheduled'
    );
    if (active.length === 0) return null;

    // 1. Ближайший будущий или идущий прямо сейчас урок
    const futureLessons = active
      .filter((l: any) => {
        if (!l.startTime) return false;
        const start = new Date(l.startTime).getTime();
        const duration = (l.durationMinutes || 60) * 60 * 1000;
        return !isNaN(start) && start + duration > nowMs;
      })
      .sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

    if (futureLessons.length > 0) return futureLessons[0];

    // 2. Если будущих нет — самый свежий урок с заполненной датой (игнорируя старые черновики без даты)
    const withAnyDate = [...active]
      .filter((l: any) => Boolean(l.startTime || (l.dateStr && l.dateStr !== 'Date not set')))
      .sort((a: any, b: any) => {
        const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tB - tA;
      });

    return withAnyDate[0] || active[0];
  }, [upcomingLessons, nowMs]);

  const handleJoinLesson = () => {
    const rawUrl = nearestLesson?.meetingUrl?.trim();
    if (!rawUrl) {
      alert('No meeting link is attached to this lesson yet.');
      return;
    }
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    window.open(normalizedUrl, '_blank', 'noopener,noreferrer');
  };

  // 1. Пока данные загружаются из Firestore
  if (isLoading && upcomingLessons.length === 0) {
    return (
      <div className={css.card}>
        <div className={css.badgesRow}>
          <span className={css.badge}>Loading schedule...</span>
        </div>
        <p className={css.emptyText}>Checking your upcoming lessons...</p>
      </div>
    );
  }

  // 2. Если активных уроков нет совсем
  if (!nearestLesson) {
    return (
      <>
        <div className={css.card}>
          <div className={css.badgesRow}>
            <span className={css.badge}>
              <span className={css.dotNeutral}>●</span> No upcoming lessons
            </span>
          </div>

          <div className={css.emptyContent}>
            <h3 className={css.emptyTitle}>Your schedule is clear</h3>
            <p className={css.emptyText}>
              You don’t have any upcoming sessions right now. Schedule a lesson with your student or wait for new booking requests.
            </p>
          </div>

          <div className={css.actions}>
            <button
              type="button"
              className={css.joinBtn}
              onClick={() => setIsScheduleOpen(true)}
            >
              + Schedule Lesson
            </button>
          </div>
        </div>

        {isScheduleOpen && (
          <ScheduleLessonModal
            onClose={() => setIsScheduleOpen(false)}
            students={students}
          />
        )}
      </>
    );
  }

  // 3. Обычное состояние, когда ближайший урок есть
  const duration = nearestLesson.durationMinutes || 60;
  const studentName = nearestLesson.studentName || 'Student';
  const timeUntilText = formatTimeUntil(nearestLesson.startTime, duration, nowMs);
  const scheduleText = formatLessonSchedule(nearestLesson.startTime, duration, nearestLesson.dateStr);
  const subtitle = nearestLesson.courseType || nearestLesson.subject || 'Language Lesson';

  return (
    <>
      <div className={css.card}>
        <div className={css.badgesRow}>
          <span className={css.badge}>
            <span className={css.dot}>●</span> {timeUntilText}
          </span>
          <span className={css.badge}>
            {nearestLesson.lessonType || 'Regular Lesson'} ({duration} min)
          </span>
        </div>

        <div className={css.studentRow}>
          <PresenceAvatar uid={nearestLesson.studentId}>
            <div className={css.initials}>{getInitials(studentName)}</div>
          </PresenceAvatar>
          <div className={css.info}>
            <h3 className={css.studentName}>{studentName}</h3>
            <p className={css.courseSubtitle}>{subtitle}</p>
            <p className={css.timeRange}>{scheduleText}</p>
          </div>
        </div>

        <div className={css.actions}>
          <button type="button" className={css.joinBtn} onClick={handleJoinLesson}>
            🎥 Join Lesson
          </button>
          <button
            type="button"
            className={css.rescheduleBtn}
            onClick={() => setIsRescheduleOpen(true)}
          >
            Reschedule
          </button>
        </div>
      </div>

      {isRescheduleOpen && (
        <RescheduleLessonModal
          lesson={nearestLesson}
          onClose={() => setIsRescheduleOpen(false)}
        />
      )}
    </>
  );
};