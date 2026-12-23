import { PresenceAvatar } from '../PresenceAvatar';
import React, { useState } from 'react';
import { useTeacherStore } from '../../store/teacherStore';
import { RescheduleLessonModal } from '../RescheduleLessonModal/RescheduleLessonModal';
import css from './LessonCard.module.css';

interface LessonCardProps {
  lesson: any;
}

const getInitials = (name: string) => {
  if (!name) return 'S';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

export const LessonCard: React.FC<LessonCardProps> = ({ lesson }) => {
  const { updateLessonStatus } = useTeacherStore();
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);

  const {
    id,
    studentName = 'Student',
    courseType = 'Language Lesson',
    dateStr = 'Date not set',
    status = 'pending',
    goal = 'General',
    meetingUrl = '',
  } = lesson;

  const initials = getInitials(studentName);

  const getStatusBadgeClass = () => {
    switch (status) {
      case 'confirmed':
      case 'scheduled':
        return css.badgeConfirmed;
      case 'pending':
        return css.badgePending;
      case 'completed':
        return css.badgeCompleted;
      case 'canceled':
        return css.badgeCanceled;
      default:
        return css.badgePending;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'confirmed':
        return '● Confirmed';
      case 'scheduled':
        return '● Scheduled';
      case 'pending':
        return '● Pending confirmation';
      case 'completed':
        return '● Completed';
      case 'canceled':
        return '● Canceled';
      default:
        return status;
    }
  };

  const handleJoin = () => {
    const rawUrl = meetingUrl?.trim();
    if (!rawUrl) {
      alert('No meeting link is attached to this lesson.');
      return;
    }
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    window.open(normalizedUrl, '_blank', 'noopener,noreferrer');
  };

  const handleComplete = () => {
    if (window.confirm(`Mark the lesson with ${studentName} as completed?`)) {
      updateLessonStatus(id, 'completed');
    }
  };

  const handleCancel = () => {
    if (window.confirm(`Cancel the lesson with ${studentName}?`)) {
      updateLessonStatus(id, 'canceled');
    }
  };

  const isActiveLesson = status === 'confirmed' || status === 'scheduled';

  return (
    <>
      <div className={css.cardWrapper}>
        <div className={css.infoSection}>
          <PresenceAvatar uid={lesson.studentId}>
            <div className={css.avatar}>{initials}</div>
          </PresenceAvatar>
          <div className={css.textDetails}>
            <h4 className={css.studentName}>{studentName}</h4>
            <span className={css.courseType}>{courseType}</span>
            <span className={css.dateText}>{dateStr}</span>
          </div>
        </div>

        <div className={css.statusSection}>
          <div className={`${css.statusBadge} ${getStatusBadgeClass()}`}>
            {getStatusText()}
          </div>
          <span className={css.goalText}>Goal: {goal || 'General'}</span>
        </div>

        <div className={css.actionsSection}>
          {status === 'pending' && (
            <>
              <button
                type="button"
                className={css.btnPrimary}
                onClick={() => updateLessonStatus(id, 'confirmed')}
              >
                ✓ Confirm
              </button>
              <button type="button" className={css.btnOutline} onClick={handleCancel}>
                Decline
              </button>
            </>
          )}

          {isActiveLesson && (
            <>
              <button type="button" className={css.btnPrimary} onClick={handleJoin}>
                🎥 Join
              </button>
              <button type="button" className={css.btnSuccess} onClick={handleComplete}>
                ✓ Complete
              </button>
              <button
                type="button"
                className={css.btnOutline}
                onClick={() => setIsRescheduleOpen(true)}
              >
                Reschedule
              </button>
              <button type="button" className={css.btnOutline}>
                Message
              </button>
              <button type="button" className={css.btnDanger} onClick={handleCancel}>
                Cancel
              </button>
            </>
          )}

          {status === 'completed' && (
            <button type="button" className={css.btnOutline}>
              Message
            </button>
          )}

          {status === 'canceled' && (
            <button type="button" className={css.btnOutline}>
              Message
            </button>
          )}
        </div>
      </div>

      {isRescheduleOpen && (
        <RescheduleLessonModal
          lesson={lesson}
          onClose={() => setIsRescheduleOpen(false)}
        />
      )}
    </>
  );
};