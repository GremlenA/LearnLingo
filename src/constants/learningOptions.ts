export const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Ukrainian', 'Polish'];
export const SPOKEN_LANGUAGES = [...LANGUAGES, 'Italian', 'Mandarin'];
export const LANGUAGE_LEVELS = [
  'A1 Beginner', 'A2 Elementary', 'B1 Intermediate',
  'B2 Upper-Intermediate', 'C1 Advanced', 'C2 Proficient',
];
export const LEARNING_GOALS = [
  'Career and business', 'Lesson for kids', 'Living abroad',
  'Exams and coursework', 'Culture, travel or hobby',
];
export const LESSON_TOPICS = [
  'Business English', 'Travel & Tourism', 'Conversation', 'Grammar',
  'IELTS Preparation', 'Kids & Teens', 'Tech & IT', 'Culture',
];

export function profileOptions(data: Record<string, unknown>) {
  const strings = (items: unknown): string[] =>
    Array.isArray(items) ? items.filter(item => typeof item === 'string' && item.trim()) : [];
  const languages = data.language ? [String(data.language)] : strings(data.languages);
  const legacyLevel = data.role === 'student' ? data.currentLevel : data.specializationLevel;
  const level = legacyLevel || data.level;
  return {
    languages,
    levels: level ? [String(level)] : strings(data.levels),
    hourlyRate: Number(data.hourlyRate ?? data.price ?? data.price_per_hour ?? 0),
    teachingTopics: strings(data.teachingTopics),
    mainGoal: String(data.mainGoal || ''),
  };
}

type Student = { language?: string; mainGoal?: string; topicsOfInterest?: string[] };

export function lessonOptions(teacher?: Record<string, unknown> | null, student?: Student | null) {
  const { languages, mainGoal, teachingTopics } = profileOptions(teacher || {});
  const available = languages.length ? languages : LANGUAGES;
  const topics = teachingTopics.length ? teachingTopics : LESSON_TOPICS;
  const defaults = {
    language: available.find(lang => lang === student?.language) || languages[0] || '',
    goal: LEARNING_GOALS.find(goal => goal === student?.mainGoal) || LEARNING_GOALS.find(goal => goal === mainGoal) || '',
    topic: student?.topicsOfInterest?.find(topic => topics.includes(topic)) || '',
  };
  return { available, topics, defaults };
}
