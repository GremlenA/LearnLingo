import css from "./ProgressTab.module.css";
import { useStudentProgress } from "../../hooks/useStudentProgress";
import { ActiveTutorsSection } from "./ActiveTutorsSection";

export const ProgressTab = () => {
  const {
    completed_lessons_total,
    completed_lessons_this_month,
    hours_learned_total,
    monthly_hours_goal,
    weekly_streak,
    lessons_balance,
    isLoading,
    error
  } = useStudentProgress();

  if (isLoading) {
    return (
      <div className={css.fullContainer}>
        <div className={css.gridContainer}>
          {[1, 2, 3, 4].map(i => (
            <div key={i} className={`${css.statCard} ${css.skeleton}`} />
          ))}
        </div>
        <ActiveTutorsSection />
      </div>
    );
  }

  if (error) {
    return (
      <div className={css.errorContainer}>
        <p>Failed to load progress: {error}</p>
      </div>
    );
  }

  return (
    <div className={css.fullContainer}>
      <div className={css.gridContainer}>
        {/* 1. Completed Lessons */}
        <div className={css.statCard}>
          <p className={css.cardTitle}>Completed Lessons</p>
          <h3 className={css.cardValue}>{completed_lessons_total}</h3>
          <p className={css.cardSubtextSuccess}>
            +{completed_lessons_this_month} this month
          </p>
        </div>

        {/* 2. Hours Learned */}
        <div className={css.statCard}>
          <p className={css.cardTitle}>Hours Learned</p>
          <h3 className={css.cardValue}>{hours_learned_total} h</h3>
          <p className={css.cardSubtext}>
            Goal: {monthly_hours_goal}h / month
          </p>
        </div>

        {/* 3. Weekly Streak */}
        <div className={css.statCard}>
          <p className={css.cardTitle}>Weekly Streak</p>
          <h3 className={css.cardValue}>{weekly_streak} weeks 🔥</h3>
          <p className={css.cardSubtext}>Without missing a scheduled class</p>
        </div>

        {/* 4. Prepaid Balance */}
        <div className={`${css.statCard} ${css.balanceCard}`}>
          <div>
            <p className={css.cardTitle}>Prepaid Balance</p>
            <h3 className={css.cardValue}>{lessons_balance} lessons</h3>
            <p className={css.cardSubtext}>Available to book</p>
          </div>
          <button className={css.topUpBtn}>+ Top up</button>
        </div>
      </div>

      {/* My Active Tutors Section */}
      <ActiveTutorsSection />
    </div>
  );
};