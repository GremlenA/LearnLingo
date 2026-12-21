import type { DocumentData } from 'firebase/firestore';
import { profileOptions } from './constants/learningOptions';

export function toTeacher(id: string, data: DocumentData) {
  const { languages, levels, hourlyRate, teachingTopics, mainGoal } = profileOptions(data);
  const name = data.firstName || data.name || data.displayName || 'Teacher';
  const surname = data.lastName || data.surname || '';
  return {
    id, name, surname, languages, levels, teachingTopics, mainGoal,
    spokenLanguages: data.spokenLanguages || [],
    price_per_hour: hourlyRate,
    avatar_url: data.photoURL || data.avatar_url ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(name + ' ' + surname)}&background=FBE9BA&color=121417&size=128&bold=true`,
    rating: Number(data.rating || 0),
    lessons_done: Number(data.lessons_done || 0),
    lesson_info: data.lesson_info || 'Ready to help you achieve your goals!',
    conditions: data.conditions || [],
    experience: data.experience || data.shortBio || 'Experienced teacher.',
  };
}

export type Teacher = ReturnType<typeof toTeacher>;

export function matchesLevel(value: string, level: string) {
  return value.replace('#', '').trim().split(' ')[0].toUpperCase() === level.split(' ')[0];
}
