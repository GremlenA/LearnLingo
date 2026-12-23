import { PresenceAvatar } from '../PresenceAvatar';
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase/getFirestore";
import { RescheduleLessonModal } from "../RescheduleLessonModal/RescheduleLessonModal";
import css from "./StudentLessonCard.module.css";

interface StudentLessonCardProps {
  lesson: any;
}

const getInitials = (name: string) => {
  if (!name) return "T";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

export const StudentLessonCard: React.FC<StudentLessonCardProps> = ({
  lesson,
}) => {
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const {
    id,
    teacherName = "Teacher",
    teacherAvatarUrl = "",
    courseType = "Language Lesson",
    dateStr = "Date not set",
    status = "pending",
    goal = "General",
    meetingUrl = "",
  } = lesson;

  const initials = getInitials(teacherName);

  const getStatusBadgeClass = () => {
    switch (status) {
      case "confirmed":
      case "scheduled":
        return css.badgeConfirmed;
      case "pending":
        return css.badgePending;
      case "completed":
        return css.badgeCompleted;
      case "canceled":
        return css.badgeCanceled;
      default:
        return css.badgePending;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case "confirmed":
        return "● Confirmed";
      case "scheduled":
        return "● Scheduled";
      case "pending":
        return "● Pending confirmation";
      case "completed":
        return "● Completed";
      case "canceled":
        return "● Canceled";
      default:
        return status;
    }
  };

  const handleJoin = () => {
    const rawUrl = meetingUrl?.trim();
    if (!rawUrl) {
      alert("The teacher hasn't added a meeting link yet.");
      return;
    }
    const normalizedUrl = /^https?:\/\//i.test(rawUrl)
      ? rawUrl
      : `https://${rawUrl}`;
    window.open(normalizedUrl, "_blank", "noopener,noreferrer");
  };

  const handleCancel = async () => {
    if (!window.confirm(`Cancel the lesson with ${teacherName}?`)) return;

    setIsUpdating(true);
    try {
      await updateDoc(doc(db, "lessons", id), {
        status: "canceled",
      });
    } catch (error) {
      console.error("Error canceling lesson:", error);
      alert("Failed to cancel the lesson. Please try again.");
    } finally {
      setIsUpdating(false);
    }
  };

  const isUpcoming =
    status === "confirmed" || status === "scheduled" || status === "pending";
  const canJoin = status === "confirmed" || status === "scheduled";

  return (
    <>
      <div className={css.cardWrapper}>
        <div className={css.infoSection}>
          <PresenceAvatar uid={lesson.teacherId}>
            {teacherAvatarUrl ? (
              <img
                src={teacherAvatarUrl}
                alt={teacherName}
                className={css.avatarImg}
              />
            ) : (
              <div className={css.avatar}>{initials}</div>
            )}
          </PresenceAvatar>

          <div className={css.textDetails}>
            <h4 className={css.teacherName}>{teacherName}</h4>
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
          {canJoin && (
            <button
              type="button"
              className={css.btnPrimary}
              onClick={handleJoin}
            >
              🎥 Join
            </button>
          )}

          {isUpcoming && (
            <>
              <button
                type="button"
                className={css.btnOutline}
                onClick={() => setIsRescheduleOpen(true)}
                disabled={isUpdating}
              >
                Reschedule
              </button>
              <button
                type="button"
                className={css.btnDanger}
                onClick={handleCancel}
                disabled={isUpdating}
              >
                Cancel
              </button>
            </>
          )}

          {(status === "completed" || status === "canceled") && (
            <Link to="/teachers" className={css.btnOutlineLink}>
              Book again
            </Link>
          )}
        </div>
      </div>

      {isRescheduleOpen && (
        <RescheduleLessonModal
          lesson={lesson}
          roleView="student"
          onClose={() => setIsRescheduleOpen(false)}
        />
      )}
    </>
  );
};