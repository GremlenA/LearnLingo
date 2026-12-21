const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export function calendarSlot(month: Date, day: number, time: string) {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date(month.getFullYear(), month.getMonth(), day, hours, minutes);
  if (date.getMonth() !== month.getMonth() || date.getDate() !== day ||
      date.getHours() !== hours || date.getMinutes() !== minutes) {
    throw new Error('Invalid lesson date or time');
  }
  return date;
}

export function nextSlot(day: string, time: string, now = new Date()) {
  const weekday = weekdays.indexOf(day.toLowerCase());
  if (weekday < 0) throw new Error('Unknown weekday');
  const target = new Date(now);
  target.setDate(now.getDate() + (weekday - now.getDay() + 7) % 7);
  let date = calendarSlot(target, target.getDate(), time);
  if (date <= now) {
    target.setDate(target.getDate() + 7);
    date = calendarSlot(target, target.getDate(), time);
  }
  return date;
}

export function lessonSchedule(date: Date) {
  const label = date.toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  });
  const time = date.toTimeString().slice(0, 5);
  return {
    startTime: date.toISOString(),
    dateStr: `${label} • ${time}`,
  };
}

type Booking = {
  teacherId: string;
  teacherName: string;
  studentId: string;
  studentName: string;
  language: string;
  topic: string;
  goal: string;
  meetingUrl: string;
} & (
  | { bookedBy: 'teacher'; date: Date }
  | { bookedBy: 'student'; date: Date | null; teacherAvatarUrl: string;
      studentEmail: string; studentPhone: string }
);

export function buildLesson({ date, ...details }: Booking) {
  const requested = details.bookedBy === 'student';
  return {
    ...details,
    courseType: [details.language, details.topic || details.goal].filter(Boolean).join(' \u2022 ') || 'Language lesson',
    ...(date ? lessonSchedule(date) : { startTime: null, dateStr: 'Date not set' }),
    meetingUrl: details.meetingUrl.trim(),
    status: requested ? 'pending' : 'scheduled',
    lessonType: requested ? 'Trial Lesson' : 'Regular Lesson',
    durationMinutes: 60,
    createdAt: new Date().toISOString(),
  } as const;
}

// Older bookings only stored a weekday. Preserve the label without guessing a date.
export function readLesson(data: Record<string, unknown>) {
  const legacySlot = data.day && data.time && data.day !== 'Not specified'
    ? `${data.day} • ${data.time}` : 'Date not set';
  const url = data.meetingUrl ?? data.meetingLink;
  return {
    ...data,
    meetingUrl: typeof url === 'string' ? url : '',
    dateStr: typeof data.dateStr === 'string' ? data.dateStr : legacySlot,
  };
}

export function nextStudentLesson(lessons: Record<string, unknown>[], now: number) {
  let nearest;
  for (const lesson of lessons) {
    const { status, startTime, teacherId, durationMinutes } = lesson;
    if (status !== 'confirmed' && status !== 'scheduled' && status !== 'pending') continue;
    if (typeof teacherId !== 'string' || !teacherId) continue;
    const start = typeof startTime === 'string' ? Date.parse(startTime)
      : startTime && typeof startTime === 'object' && 'seconds' in startTime &&
        typeof startTime.seconds === 'number' ? startTime.seconds * 1000 : NaN;
    const duration = typeof durationMinutes === 'number' && durationMinutes > 0 ? durationMinutes : 60;
    const end = start + duration * 60000;
    if (!Number.isFinite(start) || end <= now || (nearest && start >= nearest.start)) continue;
    nearest = {
      teacherId, start, end, duration, status,
      name: String(lesson.teacherName || 'Teacher'),
      avatar: String(lesson.teacherAvatarUrl || ''),
      subject: String(lesson.courseType || lesson.subject || 'Language lesson'),
      type: String(lesson.lessonType || 'Regular Lesson'),
      meetingUrl: readLesson(lesson).meetingUrl.trim(),
    };
  }
  return nearest;
}
