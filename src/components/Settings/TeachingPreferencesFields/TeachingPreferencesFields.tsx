import { PreferenceFields } from '../PreferenceFields';
import { SPOKEN_LANGUAGES } from '../../../constants/learningOptions';
import { useFormContext } from "react-hook-form";
import css from "./TeachingPreferencesFields.module.css";
import { ScheduleGrid } from './ScheduleGrid/ScheduleGrid';

export const TeachingPreferencesFields = () => {
  const { register, formState: { errors } } = useFormContext();

  return (
    <>
      <div className={css.preferencesCard}>
        <h2 className={css.title}>Teaching Preferences</h2>

        <div className={css.fieldsGrid}>
          <PreferenceFields teacher />
          <div className={css.fullWidthGroup}>
            <label className={css.checkboxLabelTitle}>Also speaks (Secondary languages)</label>
            <div className={css.checkboxGrid}>
              {SPOKEN_LANGUAGES.map((lang) => (
                <label key={lang} className={css.checkboxLabel}>
                  <input
                    type="checkbox"
                    value={lang}
                    {...register("spokenLanguages")}
                    className={css.checkboxInput}
                  />
                  {lang}
                </label>
              ))}
            </div>
          </div>

          <div className={css.inputGroup}>
            <label>Hourly rate ($)</label>
            <input
              type="number"
              className={css.input}
              placeholder="30"
              {...register("hourlyRate")}
            />
            {errors.hourlyRate && <span className={css.error}>{errors.hourlyRate.message as string}</span>}
          </div>

          {/* --- НОВОЕ ПОЛЕ ВВОДА: Short bio --- */}

          <div className={`${css.inputGroup} ${css.fullWidthGroup}`}>
            <label>Short bio (Introduce yourself to students)</label>
            <textarea
              className={`${css.input} ${css.textarea}`}
              placeholder="Hi! I am a passionate language teacher..."
              {...register("shortBio")}
            />

            {errors.shortBio && <span className={css.error}>{errors.shortBio.message as string}</span>}
          </div>

        </div>
      </div>

      {/* Интерактивная сетка расписания */}
      <ScheduleGrid />
    </>
  );
};