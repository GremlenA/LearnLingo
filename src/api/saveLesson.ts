import { collection, doc, increment, writeBatch } from 'firebase/firestore';
import { db } from '../firebase/getFirestore';
import { buildLesson } from '../lesson';

export async function saveLesson(booking: Parameters<typeof buildLesson>[0]) {
  const lesson = buildLesson(booking);
  const { teacherId, studentId, studentName, language, goal, topic } = lesson;
  const ref = doc(collection(db, 'lessons'));
  const relationship = doc(db, 'teacher_students', teacherId + '_' + studentId);
  const batch = writeBatch(db);
  batch.set(ref, lesson);
  batch.set(relationship, {
    teacherId, studentId,
    cachedName: studentName,
    cachedLanguage: language,
    cachedReason: goal,
    cachedTopic: topic,
    lessonsTogether: increment(1),
    lastLessonDate: lesson.createdAt,
  }, { merge: true });
  await batch.commit();
  return { ...lesson, id: ref.id };
}
