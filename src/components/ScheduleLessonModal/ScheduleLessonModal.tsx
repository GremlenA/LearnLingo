import React, { useState, useEffect } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../../firebase/getFirestore';
import { useAuthStore } from '../../store/authStore';
import { useTeacherStore } from '../../store/teacherStore';
import closeImg from '../../assets/images/close.svg';
import css from './ScheduleLessonModal.module.css';

interface ScheduleLessonModalProps {
  onClose: () => void;
  students: any[];
}

const getStudentDisplayName = (student: any): string => {
  if (!student) return 'Student';
  if (student.fullName?.trim()) return student.fullName.trim();
  const combined = `${student.firstName || ''} ${student.lastName || ''}`.trim();
  if (combined) return combined;
  return student.displayName || student.name || student.email || 'Student';
};

export const ScheduleLessonModal: React.FC<ScheduleLessonModalProps> = ({
  onClose,
  students = [],
}) => {
  const { user, userData } = useAuthStore();
  const { addNewLesson } = useTeacherStore();

  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState<number>(today.getDate());
  const [selectedTime, setSelectedTime] = useState<string>('18:00');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [meetingUrl, setMeetingUrl] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (students.length > 0 && !selectedStudentId) {
      setSelectedStudentId(students[0].uid || students[0].id || '');
    }
  }, [students, selectedStudentId]);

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

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !selectedStudentId || !selectedDate || !selectedTime) return;

    setIsSubmitting(true);
    try {
      const selectedStudent = students.find(
        (s) => (s.uid || s.id) === selectedStudentId
      );
      const studentName = getStudentDisplayName(selectedStudent);
      const studentLanguage =
        selectedStudent?.language || selectedStudent?.learningLanguage || 'English';

      const teacherName =
        userData?.firstName || userData?.lastName
          ? `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim()
          : userData?.displayName || user?.displayName || 'Teacher';

      const [hours, minutes] = selectedTime.split(':').map(Number);
      const lessonDate = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth(),
        selectedDate,
        hours,
        minutes,
        0,
        0
      );

      const dayOfWeek = weekDaysShort[lessonDate.getDay()];
      const monthStr = lessonDate.toLocaleDateString('en-US', { month: 'short' });
      const formattedDateStr = `${dayOfWeek}, ${monthStr} ${selectedDate} • ${selectedTime}`;

      const newLessonData = {
        teacherId: user.uid,
        teacherName,
        studentId: selectedStudentId,
        studentName,
        courseType: `${studentLanguage} Lesson`,
        lessonType: 'Regular Lesson',
        durationMinutes: 60,
        goal: selectedStudent?.goal || studentLanguage || 'General',
        meetingUrl: meetingUrl.trim(),
        startTime: lessonDate.toISOString(),
        dateStr: formattedDateStr,
        status: 'scheduled',
        createdAt: new Date().toISOString(),
      };

      const docRef = await addDoc(collection(db, 'lessons'), newLessonData);
      addNewLesson({ id: docRef.id, ...newLessonData });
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
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            required
          >
            {students.length === 0 ? (
              <option value="">No students assigned</option>
            ) : (
              students.map((student) => {
                const id = student.uid || student.id;
                return (
                  <option key={id} value={id}>
                    {getStudentDisplayName(student)}
                  </option>
                );
              })
            )}
          </select>
        </div>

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
            disabled={isSubmitting || students.length === 0}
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