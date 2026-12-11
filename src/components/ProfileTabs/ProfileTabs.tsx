import React from "react";
import { useAuthStore } from "../../store/authStore";
import { useTeacherStore } from "../../store/teacherStore";
import { useTeacherStudents } from "../../hooks/useTeacherStudents";
import css from "./ProfileTabs.module.css";
import { ProgressTab } from "../ProgressTab/ProgressTab";
import { ScheduleTab } from "../ScheduleTab/ScheduleTab";
import { SettingsTab } from "../Settings/SettingsTab";
import { MyStudentsTab } from "../MyStudents/MyStudentsTab";
import { ReviewsTab } from "../Reviews/ReviewsTab";
import { FavoritesTab } from "../Favorites/FavoritesTab";

interface ProfileTabsProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const ProfileTabs: React.FC<ProfileTabsProps> = ({
  activeTab,
  setActiveTab,
}) => {
  const { userData, userRole, user } = useAuthStore();
  const { upcomingLessons } = useTeacherStore();
  const { students } = useTeacherStudents(user?.uid);

  const reviews = userData?.reviews || [];

  const studentsCount = students.length;
  const favoritesCount = userData?.favorites?.length || 0;
  const scheduleCount = upcomingLessons?.length || 0;
  const reviewsCount = reviews.length;

  const studentTabs = [
    { id: "progress", label: "📊 Learning Progress" },
    { id: "lessons", label: "📆 My Lessons" },
    { id: "favorites", label: `❤️ Favorites (${favoritesCount})` },
    { id: "settings", label: "⚙️ Settings & Billing" },
  ];

  const teacherTabs = [
    { id: "schedule", label: `📚 My Schedule (${scheduleCount})` },
    { id: "students", label: `👥 My Students (${studentsCount})` },
    { id: "reviews", label: `⭐ Reviews (${reviewsCount})` },
    { id: "settings", label: "⚙️ Settings" },
  ];

  const currentTabs = userRole === "teacher" ? teacherTabs : studentTabs;

  const renderContent = () => {
    if (userRole === "teacher") {
      switch (activeTab) {
        case "schedule":
          return <ScheduleTab />;
        case "students":
          return <MyStudentsTab />;
        case "reviews":
          return <ReviewsTab reviews={reviews} />;
        case "earnings":
          return (
            <div className={css.tabPanel}>
              Здесь будет статистика доходов (Earnings)
            </div>
          );
        case "settings":
          return <SettingsTab />;
        default:
          return <ScheduleTab />;
      }
    } else {
      switch (activeTab) {
        case "progress":
          return <ProgressTab />;
        case "lessons":
          return (
            <div className={css.tabPanel}>Здесь будут уроки студента</div>
          );
        case "favorites":
          return <FavoritesTab />;
        case "settings":
          return <SettingsTab />;
        default:
          return <ProgressTab />;
      }
    }
  };

  return (
    <div className={css.tabsWrapper}>
      <div className={css.tabsNavigation}>
        {currentTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`${css.tabButton} ${
              activeTab === tab.id ? css.activeTab : ""
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className={css.tabContentArea}>{renderContent()}</div>
    </div>
  );
};