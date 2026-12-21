import { useTeacherBooking } from '../../hooks/useTeacherBooking';
import { LessonFields } from '../LessonFields';
import type { StudentCardData } from '../../types';
import { calendarSlot } from '../../lesson';
import React, { useState, useEffect } from 'react';
import closeImg from '../../assets/images/close.svg';
import css from './ScheduleLessonModal.module.css';

interface ScheduleLessonModalProps {
  onClose: () => void;
  students: StudentCardData[];
}

export const ScheduleLessonModal: React.FC<ScheduleLessonModalProps> = ({
  onClose,
  students = [],
}) => {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState<number>(today.getDate());
  const [selectedTime, setSelectedTime] = useState<string>('18:00');
  const [studentId, setStudentId] = useState('');
  const selectedStudent = students.find(student => student.id === studentId) || students[0];
  const { fields, meetingUrl, setMeetingUrl, ready, book } = useTeacherBooking(selectedStudent);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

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

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || !selectedDate || !selectedTime) return;

    setIsSubmitting(true);
    try {
      await book(calendarSlot(currentMonth, selectedDate, selectedTime));
      onClose();
    } catch (error) {
      console.error('Error scheduling lesson:', error);
      alert('Failed to schedule the lesson. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={css.modalOverlay} onClick={handleOverlayClick}>
      <form className={css.modalContainer} onSubmit={handleConfirm}>
        <div className={css.header}>
          <h2 className={css.title}>Schedule lesson</h2>
          <button
            type="button"
            className={css.closeButton}
            onClick={onClose}
            aria-label="Close"
          >
            <img src={closeImg} alt="Close" />
          </button>
        </div>

        <div className={css.fieldGroup}>
          <select
            className={css.selectInput}
            value={selectedStudent?.id || ''}
            onChange={e => setStudentId(e.target.value)}
            required
          >
            {students.length === 0 ? (
              <option value="">No students assigned</option>
            ) : (
              students.map(student => (
                <option key={student.id} value={student.id}>{student.fullName}</option>
              ))
            )}
          </select>
        </div>

        <LessonFields {...fields} />
        <div className={css.fieldGroup}>
          <input
            type="url"
            className={css.urlInput}
            placeholder="https://meet.google.com/..."
            value={meetingUrl}
            onChange={(e) => setMeetingUrl(e.target.value)}
          />
          <p className={css.helperText}>
            Add meeting URL manually, since you are not logged in with Google.
          </p>
        </div>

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
          <label htmlFor="lessonStartTime" className={css.timeInputLabel}>
            Start time:
          </label>
          <input
            type="time"
            id="lessonStartTime"
            className={css.timeInput}
            value={selectedTime}
            onChange={(e) => setSelectedTime(e.target.value)}
            required
          />
        </div>

        <div className={css.actionButtons}>
          <button
            type="submit"
            className={css.confirmBtn}
            disabled={isSubmitting || !ready}
          >
            {isSubmitting ? 'Saving...' : 'Confirm'}
          </button>
          <button type="button" className={css.cancelBtn} onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};