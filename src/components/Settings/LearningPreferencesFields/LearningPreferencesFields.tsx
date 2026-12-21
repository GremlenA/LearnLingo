import { PreferenceFields } from '../PreferenceFields';
import { useFormContext } from "react-hook-form";
import css from "./LearningPreferencesFields.module.css";

export const LearningPreferencesFields = () => {
  const { register } = useFormContext();

  return (
    <div className={css.preferencesCard}>
      <h2 className={css.title}>Learning Preferences</h2>

      <div className={css.fieldsGrid}>
        <PreferenceFields />
      </div>

      <div className={css.fullWidthBlock}>
        <label className={css.blockLabel}>Learning Goal Details</label>
        <textarea
          className={css.textarea}
          rows={3}
          placeholder="I want to improve my conversational skills..."
          {...register("learningGoal")}
        />
      </div>
    </div>
  );
};