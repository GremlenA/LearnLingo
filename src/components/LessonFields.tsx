import { LEARNING_GOALS, type lessonOptions } from '../constants/learningOptions';
import css from './LessonFields.module.css';

type Selection = { language: string; goal: string; topic: string };
interface Props {
  options: ReturnType<typeof lessonOptions>;
  value: Selection;
  onChange: (value: Selection) => void;
}

export function LessonFields({ options, value, onChange }: Props) {
  const fields = [
    ['language', 'Language', options.available],
    ['goal', 'Learning goal', LEARNING_GOALS],
    ['topic', 'Lesson topic', options.topics],
  ] as const;
  return (
    <div className={css.fields}>
      {fields.map(([key, label, choices]) => (
        <label key={key}>
          {label}
          <select required={key === 'language'} value={value[key]} onChange={e => onChange({ ...value, [key]: e.target.value })}>
            <option value="" disabled={key === 'language'}>{key === 'language' ? 'Select language' : 'Not specified'}</option>
            {choices.map(choice => <option key={choice}>{choice}</option>)}
          </select>
        </label>
      ))}
    </div>
  );
}
