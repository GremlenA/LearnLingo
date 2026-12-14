/**
 * Seed script to add test lessons for student R9qwtf1rZRRE1rEoDRLwxW8MvJB2
 * Run: npx ts-node scripts/seed-lessons.ts
 * Or compile first: npx tsc scripts/seed-lessons.ts && node scripts/seed-lessons.js
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

// ⚠️ Замени на путь к твоему serviceAccountKey.json
// Скачай в Firebase Console → Project Settings → Service Accounts → Generate new private key
const serviceAccount = require('../serviceAccountKey.json');

const STUDENT_ID = 'R9qwtf1rZRRE1rEoDRLwxW8MvJB2';
const TEACHER_ID = 'to3lR60nfAVJ7n9CFAdc61b1yh43';

const lessons = [
  {
    studentId: STUDENT_ID,
    teacherId: TEACHER_ID,
    status: 'completed',
    createdAt: Timestamp.fromDate(new Date('2026-11-15T10:00:00.000Z')),
    completedAt: Timestamp.fromDate(new Date('2026-11-15T11:00:00.000Z')),
    durationMinutes: 60,
    dateStr: 'Friday • 10:00',
    courseType: 'French • Living abroad',
    goal: 'Living abroad',
    day: 'friday',
    time: '10:00',
    meetingUrl: 'https://meet.google.com/test-1',
  },
  {
    studentId: STUDENT_ID,
    teacherId: TEACHER_ID,
    status: 'completed',
    createdAt: Timestamp.fromDate(new Date('2026-12-10T14:00:00.000Z')),
    completedAt: Timestamp.fromDate(new Date('2026-12-10T15:30:00.000Z')),
    durationMinutes: 90,
    dateStr: 'Thursday • 14:00',
    courseType: 'French • Living abroad',
    goal: 'Living abroad',
    day: 'thursday',
    time: '14:00',
    meetingUrl: 'https://meet.google.com/test-2',
  },
  {
    studentId: STUDENT_ID,
    teacherId: TEACHER_ID,
    status: 'confirmed',
    createdAt: Timestamp.fromDate(new Date('2026-12-12T09:00:00.000Z')),
    durationMinutes: 60,
    dateStr: 'Monday • 18:00',
    courseType: 'French • Living abroad',
    goal: 'Living abroad',
    day: 'monday',
    time: '18:00',
    meetingUrl: 'https://meet.google.com/test-3',
  },
  {
    studentId: STUDENT_ID,
    teacherId: TEACHER_ID,
    status: 'pending',
    createdAt: Timestamp.fromDate(new Date('2026-12-13T12:00:00.000Z')),
    durationMinutes: 60,
    dateStr: 'Wednesday • 16:00',
    courseType: 'French • Living abroad',
    goal: 'Living abroad',
    day: 'wednesday',
    time: '16:00',
    meetingUrl: '',
  },
];

async function seedLessons() {
  // Initialize Firebase Admin
  if (getApps().length === 0) {
    initializeApp({
      credential: cert(serviceAccount),
    });
  }

  const db = getFirestore();
  const lessonsRef = db.collection('lessons');

  console.log('🌱 Seeding lessons for student:', STUDENT_ID);
  console.log('📚 Adding', lessons.length, 'lessons...\n');

  for (const lesson of lessons) {
    try {
      const docRef = await lessonsRef.add(lesson);
      console.log('✅ Added lesson:', docRef.id, '|', lesson.status, '|', lesson.dateStr);
    } catch (error) {
      console.error('❌ Error adding lesson:', error);
    }
  }

  console.log('\n🎉 Done! Refresh your app to see ProgressTab with real data.');
  process.exit(0);
}

seedLessons().catch(console.error);