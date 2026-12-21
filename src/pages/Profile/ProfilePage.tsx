import { useState } from 'react';
import css from './Profile.module.css';
import { UserInfoCard } from '../../components/Profile/UserInfoCard/UserInfoCard';
import { NextLessonBanner } from '../../components/Profile/NextLessonBanner/NextLessonBanner';
import { useAuthStore } from '../../store/authStore';
import { ProfileTabs } from '../../components/ProfileTabs/ProfileTabs';
import { NextLessonCard } from '../../components/NextLessonCard/NextLessonCard';

export const ProfilePage = () => {
  const { user, userRole } = useAuthStore();

  const [activeTab, setActiveTab] = useState(userRole === 'teacher' ? 'schedule' : 'progress');

  return (
    <div className={css.pageWrapper}>
      <div className={css.container}>
        <section className={css.topRow}>
          <UserInfoCard onEditClick={() => setActiveTab('settings')} />

          {userRole === 'teacher' ? (
            <NextLessonCard />
          ) : userRole === 'student' && user ? (
            <NextLessonBanner
              key={user.uid}
              studentId={user.uid}
              onViewLessons={() => setActiveTab('lessons')}
            />
          ) : null}
        </section>

        <ProfileTabs activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>
    </div>
  );
};