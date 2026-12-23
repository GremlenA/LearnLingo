import { PresenceAvatar } from '../PresenceAvatar';
import { saveLesson } from '../../api/saveLesson';
import { lessonOptions } from '../../constants/learningOptions';
import { LessonFields } from '../LessonFields';
import { nextSlot } from '../../lesson';
import React, { useEffect, useState } from 'react';
import { useForm, type SubmitHandler } from "react-hook-form";
import toast from 'react-hot-toast';
import css from './BookLessonModal.module.css';
import closeImg from "../../assets/images/close.svg";
import { useAuthStore } from '../../store/authStore';
import { doc, getDoc, type DocumentData } from 'firebase/firestore';
import { db } from '../../firebase/getFirestore';

interface BookLessonProps {
  closeModal: () => void;
  teacherId: string;
  teacherName: string;
  teacherAvatarUrl: string;
}

interface IForm {
  fullName: string;
  email: string;
  phone: string;
}

export const BookLessonModal: React.FC<BookLessonProps> = ({
  closeModal,
  teacherId,
  teacherName,
  teacherAvatarUrl
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Состояния для расписания
  const [teacher, setTeacher] = useState<DocumentData>();
  const availability = teacher?.availability;
  const [selectedDay, setSelectedDay] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');

  const { user, userRole, userData } = useAuthStore();
  const options = lessonOptions(teacher, userData);
  const [override, setSelection] = useState<typeof options.defaults>();
  const selection = override || options.defaults;

  // Проверка роли и загрузка расписания преподавателя
  useEffect(() => {
    if (userRole === 'teacher') {
      toast.error('Teachers cannot book lessons');
      closeModal();
      return;
    }

    if (user?.uid === teacherId) {
      toast.error("You can't book a lesson with yourself!");
      closeModal();
      return;
    }

    // Загружаем расписание учителя из базы
    const fetchTeacherAvailability = async () => {
      try {
        const teacherRef = doc(db, 'users', teacherId);
        const teacherSnap = await getDoc(teacherRef);
        if (!teacherSnap.exists()) throw new Error('Teacher not found');
        setTeacher(teacherSnap.data());
      } catch (error) {
        console.error("Error fetching availability:", error);
        toast.error("Could not load teacher details.");
        closeModal();
      }
    };

    fetchTeacherAvailability();
  }, [userRole, user, teacherId, closeModal]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeModal]);

  const { register, handleSubmit, formState: { errors } } = useForm<IForm>();

  // Проверяем, есть ли у преподавателя хотя бы один доступный слот
  const hasAvailableSlots = availability && Object.values(availability).some((times: any) => times.length > 0);

  const onSubmit: SubmitHandler<IForm> = async (data) => {
    // Валидация выбора времени, если расписание существует
    if (!teacher || !selection.language) return;
    if (hasAvailableSlots && (!selectedDay || !selectedTime)) {
      toast.error("Please select a date and time for your lesson.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (!user?.uid) throw new Error("User not found");

      await saveLesson({
        teacherId, teacherName, teacherAvatarUrl,
        studentId: user.uid,
        studentName: data.fullName,
        studentEmail: data.email,
        studentPhone: data.phone,
        ...selection,
        bookedBy: 'student',
        date: hasAvailableSlots ? nextSlot(selectedDay, selectedTime) : null,
        meetingUrl: '',
      });
      toast.success('Lesson booked successfully!');
      closeModal();
    } catch (error) {
      console.error('Error booking lesson:', error);
      toast.error('Failed to book lesson. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={css.backdrop} onClick={closeModal}>
      <div className={css.popUp} onClick={(e) => e.stopPropagation()}>
        <button type="button" className={css.closeButton} onClick={closeModal}>
          <img src={closeImg} alt="Close" />
        </button>

        <h2 className={css.title}>Book trial lesson</h2>
        <p className={css.description}>
          Our experienced tutor will assess your current language level, discuss your learning goals, and tailor the lesson to your specific needs.
        </p>

        <div className={css.teacherInfo}>
          <PresenceAvatar uid={teacherId}>
            <img src={teacherAvatarUrl} alt={teacherName} className={css.teacherAvatar} />
          </PresenceAvatar>
          <div>
            <p className={css.teacherLabel}>Your teacher</p>
            <p className={css.teacherName}>{teacherName}</p>
          </div>
        </div>

        {teacher ? <LessonFields options={options} value={selection} onChange={setSelection} /> : <p>Loading teacher details...</p>}

        {hasAvailableSlots && (
          <>
            <h3 className={css.reasonTitle} style={{ marginTop: '20px' }}>Select date and time</h3>
            <div style={{ display: 'flex', gap: '16px', marginBottom: '20px' }}>

              {/* Селект Дня */}
              <select
                className={css.inputField}
                value={selectedDay}
                onChange={(e) => {
                  setSelectedDay(e.target.value);
                  setSelectedTime(''); // Сбрасываем время при смене дня
                }}
              >
                <option value="">Select day</option>
                {Object.entries(availability).map(([day, times]: any) => (
                  times.length > 0 && (
                    <option key={day} value={day}>
                      {day.charAt(0).toUpperCase() + day.slice(1)}
                    </option>
                  )
                ))}
              </select>

              {/* Селект Времени */}
              <select
                className={css.inputField}
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
                disabled={!selectedDay}
              >
                <option value="">Select time</option>
                {selectedDay && availability[selectedDay]?.map((time: string) => (
                  <option key={time} value={time}>{time}</option>
                ))}
              </select>
            </div>
          </>
        )}

        <form className={css.form} onSubmit={handleSubmit(onSubmit)}>
          <div>
            <input
              className={`${css.inputField} ${errors.fullName ? css.inputError : ''}`}
              type="text"
              placeholder="Full Name"
              {...register('fullName', {
                required: 'Full name is required',
                minLength: { value: 2, message: 'Name must be at least 2 characters' }
              })}
            />
            {errors.fullName && <span className={css.errorMessage}>{errors.fullName.message}</span>}
          </div>

          <div>
            <input
              className={`${css.inputField} ${errors.email ? css.inputError : ''}`}
              type="email"
              placeholder="Email"
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: 'Invalid email format'
                }
              })}
            />
            {errors.email && <span className={css.errorMessage}>{errors.email.message}</span>}
          </div>

          <div>
            <input
              className={`${css.inputField} ${errors.phone ? css.inputError : ''}`}
              type="tel"
              placeholder="Phone number"
              {...register('phone', {
                required: 'Phone number is required',
                pattern: {
                  value: /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/,
                  message: 'Invalid phone format'
                },
                minLength: { value: 10, message: 'Phone number must be at least 10 digits' }
              })}
            />
            {errors.phone && <span className={css.errorMessage}>{errors.phone.message}</span>}
          </div>

          <button
            type="submit"
            className={css.submitBtn}
            disabled={isSubmitting || !teacher || !selection.language}
          >
            {isSubmitting ? 'Booking...' : 'Book'}
          </button>
        </form>
      </div>
    </div>
  );
};