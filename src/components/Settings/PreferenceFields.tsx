import { useFormContext } from 'react-hook-form';
import { LANGUAGES, LANGUAGE_LEVELS, LEARNING_GOALS, LESSON_TOPICS } from '../../constants/learningOptions';
import css from './LearningPreferencesFields/LearningPreferencesFields.module.css';

export function PreferenceFields({ teacher = false }: { teacher?: boolean }) {
  const { register, formState: { errors } } = useFormContext();
  const fields = [
    ['language', teacher ? 'Language I teach' : 'Language I want to learn', LANGUAGES],
    ['level', teacher ? 'Specialization level' : 'Current level', LANGUAGE_LEVELS],
    ['mainGoal', 'Main goal', LEARNING_GOALS],
  ] as const;
  return <>
    {fields.map(([name, label, options]) => (
      <div key={name} className={css.inputGroup}>
        <label htmlFor={name}>{label}</label>
        <select id={name} className={css.select} {...register(name)}>
          <option value="">Select {name === 'mainGoal' ? 'goal' : name}</option>
          {options.map(option => <option key={option}>{option}</option>)}
        </select>
        {errors[name] && <span className={css.error}>{String(errors[name]?.message)}</span>}
      </div>
    ))}
    <div className={css.fullWidthBlock} style={{ gridColumn: '1 / -1' }}>
      <span className={css.blockLabel}>{teacher ? 'Topics I teach' : 'Topics of Interest'}</span>
      <div className={css.pillsContainer}>
        {LESSON_TOPICS.map(topic => (
          <label className={css.pill} key={topic}>
            <input type="checkbox" value={topic} {...register(teacher ? 'teachingTopics' : 'topicsOfInterest')} />
            {topic}
          </label>
        ))}
      </div>
    </div>
  </>;
}
