// pages/TeacherDashboard/TeacherDashboard.tsx
import { useEffect, useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useTeacherStore } from '../../store/teacherStore';
import { UserInfoCard } from '../../components/Profile/UserInfoCard/UserInfoCard';
import { ProfileTabs } from '../../components/ProfileTabs/ProfileTabs';
import { NextLessonCard } from '../../components/NextLessonCard/NextLessonCard';

export const TeacherDashboard = () => {
  const { user } = useAuthStore();
  const { fetchTeacherData, isLoading, upcomingLessons } = useTeacherStore();
  const [activeTab, setActiveTab] = useState('schedule');

  useEffect(() => {
    if (user?.uid) {
      fetchTeacherData(user.uid);
    }
  }, [user?.uid, fetchTeacherData]);

  if (isLoading && upcomingLessons.length === 0) {
    return <div>Загрузка кабинета...</div>;
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', gap: '20px', marginBottom: '20px' }}>
        <UserInfoCard />
        <div style={{ flex: 1 }}>
          <NextLessonCard />
        </div>
      </div>

      <ProfileTabs activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  );
};