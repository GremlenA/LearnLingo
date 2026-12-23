import { PresenceAvatar } from '../PresenceAvatar';
import { useState } from 'react';
import css from './ProgressTab.module.css';
import { useActiveTutors, type ActiveTutor } from '../../hooks/useActiveTutors';
import { BookLessonModal } from '../BookLessonModal/BookLessonModal';
import toast from 'react-hot-toast';

const getInitials = (name: string, surname: string) => {
  const full = `${name} ${surname}`.trim();
  if (!full) return 'T';
  const parts = full.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return full.substring(0, 2).toUpperCase();
};

const AVATAR_COLORS = ['#F4C8BA', '#C6D8EE', '#FBE9BA', '#D4EDDA'];

export const ActiveTutorsSection = () => {
  const { tutors, isLoading, error } = useActiveTutors();
  const [selectedTutor, setSelectedTutor] = useState<ActiveTutor | null>(null);

  if (isLoading) {
    return (
      <div className={css.activeTutorsContainer}>
        <h2 className={css.sectionTitle}>My Active Tutors</h2>
        <div className={css.tutorsGrid}>
          {[1, 2].map((i) => (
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
          {error
            ? 'Failed to load tutors'
            : 'No active tutors yet. Book your first lesson!'}
        </p>
      </div>
    );
  }

  const displayedTutors = tutors.slice(0, 4);

  return (
    <div className={css.activeTutorsContainer}>
      <h2 className={css.sectionTitle}>My Active Tutors</h2>

      <div className={css.tutorsGrid}>
        {displayedTutors.map((tutor, index) => {
          const fullName = `${tutor.name} ${tutor.surname}`.trim();
          const initials = getInitials(tutor.name, tutor.surname);
          const bgColor = AVATAR_COLORS[index % AVATAR_COLORS.length];

          return (
            <div key={tutor.id} className={css.tutorCard}>
              <div className={css.tutorHeader}>
                <PresenceAvatar uid={tutor.id} className={css.tutorAvatarWrapper}>
                  {tutor.avatar_url ? (
                    <img
                      className={css.tutorAvatar}
                      src={tutor.avatar_url}
                      alt={fullName}
                    />
                  ) : (
                    <div
                      className={css.tutorInitials}
                      style={{ backgroundColor: bgColor }}
                    >
                      {initials}
                    </div>
                  )}
                </PresenceAvatar>

                <div className={css.tutorInfo}>
                  <h3 className={css.tutorName}>{fullName}</h3>
                  <p className={css.tutorLanguage}>
                    {tutor.languages.join(', ')} • {tutor.specialization}
                  </p>

                  <div className={css.badgesRow}>
                    <span className={css.badgeLight}>
                      {tutor.lessonsTogether}{' '}
                      {tutor.lessonsTogether === 1 ? 'lesson' : 'lessons'} together
                    </span>
                    <span className={css.badgeYellow}>
                      {tutor.upcomingLessonsCount}{' '}
                      {tutor.upcomingLessonsCount === 1
                        ? 'upcoming lesson'
                        : 'upcoming lessons'}
                    </span>
                  </div>
                </div>
              </div>

              <div className={css.tutorActions}>
                <button
                  type="button"
                  className={css.bookSlotBtn}
                  onClick={() => setSelectedTutor(tutor)}
                >
                  Book next slot
                </button>
                <button
                  type="button"
                  className={css.messageTutorBtn}
                  onClick={() =>
                    toast('Chat with tutor will be available soon!', {
                      icon: '💬',
                    })
                  }
                >
                  Message tutor
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {selectedTutor && (
        <BookLessonModal
          closeModal={() => setSelectedTutor(null)}
          teacherId={selectedTutor.id}
          teacherName={`${selectedTutor.name} ${selectedTutor.surname}`.trim()}
          teacherAvatarUrl={
            selectedTutor.avatar_url ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(
              `${selectedTutor.name} ${selectedTutor.surname}`
            )}&background=FBE9BA&color=121417&size=128&bold=true`
          }
        />
      )}
    </div>
  );
};