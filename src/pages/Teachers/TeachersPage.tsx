import { useState, useEffect } from 'react';
import { LANGUAGES, LANGUAGE_LEVELS, LEARNING_GOALS, LESSON_TOPICS } from '../../constants/learningOptions';
import { matchesLevel, toTeacher, type Teacher } from '../../teacher';
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../../firebase/getFirestore";
import css from "./Teachers.module.css";
import { TeacherCard } from "../../components/TeacherCard/TeacherCard";

const filters = [
  ['language', 'Language', LANGUAGES],
  ['level', 'Level of knowledge', LANGUAGE_LEVELS],
  ['price', 'Max price', ['10 $', '20 $', '30 $', '40 $']],
  ['goal', 'Learning goal', LEARNING_GOALS],
  ['topic', 'Lesson topic', LESSON_TOPICS],
] as const;

const initial = { language: '', level: '', price: '', goal: '', topic: '' };

export const TeachersPage = () => {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [visibleCount, setVisibleCount] = useState(10);
  const [values, setValues] = useState(initial);
  const { language, level, price, goal, topic } = values;

  function updateFilters(next: typeof initial) {
    setVisibleCount(10);
    setValues(next);
  }

  useEffect(() => {
    const q = query(collection(db, 'users'), where('role', '==', 'teacher'));
    return onSnapshot(q, snapshot => {
      setTeachers(snapshot.docs.map(doc => toTeacher(doc.id, doc.data())));
    }, error => console.error('Error loading teachers', error));
  }, []);

  const filteredTeachers = teachers.filter(teacher =>
    (!language || teacher.languages.includes(language)) &&
    (!level || teacher.levels.some(value => matchesLevel(value, level))) &&
    (!price || teacher.price_per_hour <= parseInt(price, 10)) &&
    (!goal || teacher.mainGoal === goal) &&
    (!topic || teacher.teachingTopics.includes(topic))
  );

  const paginatedTeachers = filteredTeachers.slice(0, visibleCount);

  return (
    <div className={css.pageContainer}>

      <div className={css.filterGroup}>
        {filters.map(([key, label, options]) => (
          <label className={css.filterItem} key={key}>
            <span className={css.label}>{label}</span>
            <select className={css.selectButton} value={values[key]}
              onChange={event => updateFilters({ ...values, [key]: event.target.value })}>
              <option value="">All</option>
              {options.map(option => <option key={option}>{option}</option>)}
            </select>
          </label>
        ))}
        <button className={css.resetButton} onClick={() => updateFilters(initial)}>
          Reset filters
        </button>
      </div>

      <div className={css.cardsList}>

        {paginatedTeachers.length === 0 && (
          <p className={css.noResults}>
            No teachers found for your filters. Try changing the criteria.
          </p>
        )}

        {paginatedTeachers.map((teacher) => (
          <TeacherCard
            key={teacher.id}
            {...teacher}
            selectedLevel={level}
          />
        ))}

        {visibleCount < filteredTeachers.length && (
          <button
            className={css.loadMoreBtn}
            onClick={() => setVisibleCount((prev) => prev + 10)}
          >
            Load more
          </button>
        )}
      </div>

    </div>
  );
};