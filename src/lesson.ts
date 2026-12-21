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
  courseType: string;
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
