export interface StudentStats {
  studentId: string;
  lessonsTogether: number;
  lastLessonDate: string | null;
}

export interface StudentCardData {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  language: string;
  mainGoal: string;
  topicsOfInterest: string[];
  level: string;
  lessonsTogether: number;
}

export interface Review {
  id: string;
  authorName: string;
  rating: number;
  text: string;
  createdAt: string | number | Date;
}
