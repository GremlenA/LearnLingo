import React from "react";
import { FaStar } from "react-icons/fa";
import css from "../ScheduleTab/ScheduleTab.module.css";

interface DashboardStatsProps {
  lessonsThisMonth: number;
  lessonsGoal: number;
  averageRating: number;
  totalReviews: number;
  activeStudents: number;
  studentsGrowth: number;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({
  lessonsThisMonth,
  lessonsGoal,
  averageRating,
  totalReviews,
  activeStudents,
  studentsGrowth,
}) => {
  return (
    <div className={css.statsGrid}>
      {/* 1. Lessons This Month */}
      <div className={css.statCard}>
        <span className={css.statTitle}>Lessons This Month</span>
        <span className={css.statValue}>{lessonsThisMonth}</span>
        <span className={css.statSubtitle}>
          {lessonsThisMonth >= lessonsGoal
            ? `Goal reached (${lessonsGoal}/month)`
            : `Goal: ${lessonsGoal} lessons/month`}
        </span>
      </div>

      {/* 2. Average Rating */}
      <div className={css.statCard}>
        <span className={css.statTitle}>Average Rating</span>
        <div className={css.statValueWithIcon}>
          {averageRating} <FaStar color="#F4C550" size={28} />
        </div>
        <span className={css.statSubtitle}>
          From {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
        </span>
      </div>

      {/* 3. Active Students */}
      <div className={css.statCard}>
        <span className={css.statTitle}>Active Students</span>
        <span className={css.statValue}>{activeStudents}</span>
        <span
          className={`${css.statSubtitle} ${
            studentsGrowth > 0 ? css.growthPositive : ""
          }`.trim()}
        >
          {studentsGrowth > 0
            ? `+${studentsGrowth} this week`
            : "No new students this week"}
        </span>
      </div>
    </div>
  );
};