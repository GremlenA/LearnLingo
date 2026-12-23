import { PresenceAvatar } from '../../PresenceAvatar';
﻿import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../../firebase/getFirestore';
import { nextStudentLesson } from '../../../lesson';
import VideoIcon from '../../../assets/images/video.svg';
import css from './NextLessonBanner.module.css';

interface Props {
  studentId: string;
  onViewLessons: () => void;
}

function TeacherInfo({ lesson }: { lesson: NonNullable<ReturnType<typeof nextStudentLesson>> }) {
  const [profile, setProfile] = useState<{ name: string; avatar: string }>();
  useEffect(() => onSnapshot(doc(db, 'users', lesson.teacherId), (snapshot) => {
    const data = snapshot.data();
    if (!data) return setProfile(undefined);
    const name = [data.firstName || data.name, data.lastName || data.surname]
      .filter(Boolean).join(' ').trim();
    setProfile({
      name: name || data.displayName || '',
      avatar: data.photoURL || data.avatar_url || '',
    });
  }, (error) => console.error('Could not load teacher profile', error)), [lesson.teacherId]);

  const name = profile?.name || lesson.name;
  const avatar = profile?.avatar || lesson.avatar;
  const time = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const day = new Date(lesson.start).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  });

  return (
    <div className={css.teacherInfo}>
      <PresenceAvatar uid={lesson.teacherId}>
        {avatar ? <img src={avatar} alt="" className={css.avatar} /> : (
          <span className={css.initials} aria-hidden="true">
            {name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}
          </span>
        )}
      </PresenceAvatar>
      <div className={css.textBlock}>
        <h3>{name}</h3>
        <p className={css.subject}>{lesson.subject}</p>
        <p className={css.time}>{day} &bull; {time(lesson.start)}&ndash;{time(lesson.end)}</p>
      </div>
    </div>
  );
}

export function NextLessonBanner({ studentId, onViewLessons }: Props) {
  const [lessons, setLessons] = useState<Record<string, unknown>[]>();
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const schedule = query(collection(db, 'lessons'), where('studentId', '==', studentId));
    return onSnapshot(schedule, snapshot => {
      setLessons(snapshot.docs.map(item => item.data()));
      setNow(Date.now());
    }, error => {
      console.error('Could not load schedule', error);
      setFailed(true);
    });
  }, [studentId]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const lesson = lessons && nextStudentLesson(lessons, now);
  const viewLessons = <button type="button" className={css.rescheduleBtn} onClick={onViewLessons}>My Lessons</button>;
  if (!lesson || failed) {
    return (
      <div className={css.bannerWrapper}>
        <div className={css.statusRow}>
          <span className={css.statusBadge}>
            {failed ? 'Unable to load your schedule' : lessons ? 'No upcoming lessons with a set date' : 'Loading schedule...'}
          </span>
        </div>
        {(lessons || failed) && <div className={css.actionButtons}>{viewLessons}</div>}
      </div>
    );
  }

  const minutes = Math.ceil((lesson.start - now) / 60000);
  const pending = lesson.status === 'pending';
  const label = pending ? 'Awaiting confirmation' : minutes <= 0 ? 'In progress'
    : minutes < 60 ? `Starts in ${minutes} min`
    : minutes < 1440 ? `Starts in ${Math.floor(minutes / 60)}h ${minutes % 60}m` : 'Next lesson';
  const url = lesson.meetingUrl;
  return (
    <div className={css.bannerWrapper}>
      <div className={css.statusRow}>
        <span className={css.statusBadge}>
          {!pending && <span className={css.greenDot} />}{label}
        </span>
        <span className={css.typeBadge}>{lesson.type} ({lesson.duration} min)</span>
      </div>
      <div className={css.infoRow}>
        <TeacherInfo key={lesson.teacherId} lesson={lesson} />
        <div className={css.actionButtons}>
          {!pending && url && (
            <a className={css.joinBtn} href={/^https?:\/\//i.test(url) ? url : 'https://' + url}
              target="_blank" rel="noopener noreferrer">
              <img src={VideoIcon} alt="" width={20} height={20} />
              Join Lesson
            </a>
          )}
          {viewLessons}
        </div>
      </div>
    </div>
  );
}
