import React, { useState, useEffect } from 'react';
import { useTeacherStore } from '../../store/teacherStore';
import closeImg from '../../assets/images/close.svg';
import css from './RescheduleLessonModal.module.css';

interface RescheduleLessonModalProps {
  lesson: any;
  onClose: () => void;
  roleView?: 'teacher' | 'student';
}

export const RescheduleLessonModal: React.FC<RescheduleLessonModalProps> = ({
  lesson,
  onClose,
  roleView = 'teacher',
}) => {
  const { rescheduleLesson } = useTeacherStore();

  const initialDate =
    lesson?.startTime && !isNaN(new Date(lesson.startTime).getTime())
      ? new Date(lesson.startTime)
      : new Date();

  const [currentMonth, setCurrentMonth] = useState(
    new Date(initialDate.getFullYear(), initialDate.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState<number>(initialDate.getDate());
  const [selectedTime, setSelectedTime] = useState<string>(() => {
    const hrs = String(initialDate.getHours()).padStart(2, '0');
    const mins = String(initialDate.getMinutes()).padStart(2, '0');
    return lesson?.startTime ? `${hrs}:${mins}` : '18:00';
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weekDaysShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const daysInMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0
  ).getDate();
  const firstDayOfMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1
  ).getDay();
  const emptyDaysOffset = (firstDayOfMonth + 6) % 7;

  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const emptyDaysArray = Array.from({ length: emptyDaysOffset }, (_, i) => i);
  const monthName = currentMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handlePrevMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)
    );
  };

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  const handleSave = async () => {
    if (!selectedDate || !selectedTime) return;

    setIsSubmitting(true);
    try {
      const [hours, minutes] = selectedTime.split(':').map(Number);
      const updatedDate = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth(),
        selectedDate,
        hours,
        minutes,
        0,
        0
      );

      const dayOfWeek = weekDaysShort[updatedDate.getDay()];
      const monthStr = updatedDate.toLocaleDateString('en-US', { month: 'short' });
      const formattedDateStr = `${dayOfWeek}, ${monthStr} ${selectedDate} • ${selectedTime}`;

      await rescheduleLesson(lesson.id, updatedDate.toISOString(), formattedDateStr);
      onClose();
    } catch {
      alert('Failed to reschedule the lesson. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={css.modalOverlay} onClick={handleOverlayClick}>
      <div className={css.modalContainer}>
        <div className={css.header}>
          <h2 className={css.title}>Reschedule lesson</h2>
          <button
            type="button"
            className={css.closeButton}
            onClick={onClose}
            aria-label="Close"
          >
            <img src={closeImg} alt="Close" />
          </button>
        </div>

        <p className={css.subtitle}>
          {roleView === 'student' ? (
            <>
              Teacher: <strong>{lesson.teacherName || 'Teacher'}</strong>
            </>
          ) : (
            <>
              Student: <strong>{lesson.studentName || 'Student'}</strong>
            </>
          )}
        </p>

        <div className={css.monthNav}>
          <span className={css.monthHeader}>{monthName}</span>
          <div className={css.navButtons}>
            <button type="button" className={css.navBtn} onClick={handlePrevMonth}>
              ‹
            </button>
            <button type="button" className={css.navBtn} onClick={handleNextMonth}>
              ›
            </button>
          </div>
        </div>

        <div className={css.calendarGrid}>
          {weekDays.map((day) => (
            <div key={day} className={css.weekDay}>
              {day}
            </div>
          ))}
          {emptyDaysArray.map((step) => (
            <div key={`empty-${step}`} className={css.dayCell}></div>
          ))}
          {daysArray.map((day) => (
            <button
              type="button"
              key={day}
              className={`${css.dayCell} ${selectedDate === day ? css.activeDay : ''}`}
              onClick={() => setSelectedDate(day)}
            >
              {day}
            </button>
          ))}
        </div>

        <div className={css.timeInputWrapper}>
          <label htmlFor="rescheduleTime" className={css.timeInputLabel}>
            New start time:
          </label>
          <input
            type="time"
            id="rescheduleTime"
            className={css.timeInput}
            value={selectedTime}
            onChange={(e) => setSelectedTime(e.target.value)}
            required
          />
        </div>

        <div className={css.actionButtons}>
          <button
            type="button"
            className={css.confirmBtn}
            onClick={handleSave}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Saving...' : 'Save changes'}
          </button>
          <button type="button" className={css.cancelBtn} onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};