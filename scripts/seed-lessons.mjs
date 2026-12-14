/**
 * Seed script to add test lessons for student R9qwtf1rZRRE1rEoDRLwxW8MvJB2
 * Run: node scripts/seed-lessons.mjs
 *
 * Prerequisites:
 * 1. Download serviceAccountKey.json from Firebase Console
 * 2. Place it in project root: E:\ClaudeData\Work\LearnLingo\learnlingo\serviceAccountKey.json
 * 3. npm install firebase-admin --save-dev
 */

import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

// Load service account key
let serviceAccount;
try {
  const keyPath = join(projectRoot, 'serviceAccountKey.json');
  serviceAccount = JSON.parse(readFileSync(keyPath, 'utf8'));
  console.log('✅ Service account loaded:', serviceAccount.project_id);
} catch (error) {
  console.error('❌ Failed to load serviceAccountKey.json');
  console.error('   Expected at:', join(projectRoot, 'serviceAccountKey.json'));
  console.error('   Download from: Firebase Console → Project Settings → Service Accounts → Generate new private key');
  process.exit(1);
}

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

seedLessons().catch((error) => {
  console.error('💥 Fatal error:', error);
  process.exit(1);
});