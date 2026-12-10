import { useState } from 'react';
import css from './Profile.module.css';
import { UserInfoCard } from '../../components/Profile/UserInfoCard/UserInfoCard';
import { NextLessonBanner } from '../../components/Profile/NextLessonBanner/NextLessonBanner';
import { useAuthStore } from '../../store/authStore';
import { ProfileTabs } from '../../components/ProfileTabs/ProfileTabs';
import { NextLessonCard } from '../../components/NextLessonCard/NextLessonCard';

export const ProfilePage = () => {
  const { user, userData, userRole } = useAuthStore();

  const [activeTab, setActiveTab] = useState(userRole === 'teacher' ? 'schedule' : 'progress');

  const fullName =
    userData?.firstName || userData?.lastName
      ? `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim()
      : userData?.displayName || user?.displayName || 'User';

  const userPhoto =
    user?.photoURL ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=FBE9BA&color=121417&size=128&bold=true`;

  const mockLessonDate = new Date();
  mockLessonDate.setMinutes(mockLessonDate.getMinutes() + 41);

  return (
    <div className={css.pageWrapper}>
      <div className={css.container}>
        <section className={css.topRow}>
          <UserInfoCard onEditClick={() => setActiveTab('settings')} />

          {userRole === 'teacher' ? (
            <NextLessonCard />
          ) : (
            <NextLessonBanner
              participantName={fullName}
              participantAvatarUrl={userPhoto}
              subject="English — Conversational & Business"
              lessonType="Regular Lesson"
              startTime={mockLessonDate}
              durationMinutes={60}
            />
          )}
        </section>

        <ProfileTabs activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>
    </div>
  );
};