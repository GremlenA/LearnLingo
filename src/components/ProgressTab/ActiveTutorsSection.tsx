import css from "./ProgressTab.module.css";
import { useActiveTutors } from "../../hooks/useActiveTutors";

export const ActiveTutorsSection = () => {
  const { tutors, isLoading, error } = useActiveTutors();

  if (isLoading) {
    return (
      <div className={css.activeTutorsContainer}>
        <h2 className={css.sectionTitle}>My Active Tutors</h2>
        <div className={css.tutorsGrid}>
          {[1, 2, 3].map(i => (
            <div key={i} className={`${css.tutorCard} ${css.skeleton}`} />
          ))}
        </div>
      </div>
    );
  }

  if (error || tutors.length === 0) {
    return (
      <div className={css.activeTutorsContainer}>
        <h2 className={css.sectionTitle}>My Active Tutors</h2>
        <p className={css.emptyText}>
          {error ? 'Failed to load tutors' : 'No active tutors yet. Book your first lesson!'}
        </p>
      </div>
    );
  }

  return (
    <div className={css.activeTutorsContainer}>
      <h2 className={css.sectionTitle}>My Active Tutors</h2>
      <div className={css.tutorsGrid}>
        {tutors.slice(0, 3).map(tutor => (
          <div key={tutor.id} className={css.tutorCard}>
            <div className={css.tutorAvatarWrapper}>
              <img
                className={css.tutorAvatar}
                src={tutor.avatar_url}
                alt={`${tutor.name} ${tutor.surname}`}
              />
            </div>
            <div className={css.tutorInfo}>
              <h3 className={css.tutorName}>{tutor.name} {tutor.surname}</h3>
              <p className={css.tutorLanguage}>
                Teaches: {tutor.languages.join(', ')}
              </p>
              {tutor.nextLesson && (
                <p className={css.nextLesson}>
                  Next: {tutor.nextLesson.dateStr} at {tutor.nextLesson.time}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};