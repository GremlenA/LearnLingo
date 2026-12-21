import { useState } from 'react';
import { saveLesson } from '../api/saveLesson';
import { lessonOptions } from '../constants/learningOptions';
import { useAuthStore } from '../store/authStore';
import { useTeacherStore } from '../store/teacherStore';
import type { StudentCardData } from '../types';

export function useTeacherBooking(student?: StudentCardData) {
  const { user, userData } = useAuthStore();
  const options = lessonOptions(userData, student);
  type Selection = typeof options.defaults;
  const [edit, setEdit] = useState<{ id?: string; value: Selection }>();
  const [meetingUrl, setMeetingUrl] = useState(userData?.defaultMeetingLink || '');
  const value = edit && edit.id === student?.id ? edit.value : options.defaults;
  const onChange = (value: Selection) => setEdit({ id: student?.id, value });
  const ready = !!(student && user && value.language);

  async function book(date: Date) {
    if (!student || !user || !value.language) throw new Error('Incomplete booking');
    const name = [userData?.firstName, userData?.lastName].filter(Boolean).join(' ');
    const lesson = await saveLesson({
      bookedBy: 'teacher',
      teacherId: user.uid,
      teacherName: name || userData?.displayName || user.displayName || 'Teacher',
      studentId: student.id,
      studentName: student.fullName,
      ...value,
      date,
      meetingUrl,
    });
    useTeacherStore.getState().addNewLesson(lesson);
  }

  return { fields: { options, value, onChange }, meetingUrl, setMeetingUrl, ready, book };
}
