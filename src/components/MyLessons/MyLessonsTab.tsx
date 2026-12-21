import { readLesson } from '../../lesson';
import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  getDoc,
} from "firebase/firestore";
import { db } from "../../firebase/getFirestore";
import { useAuthStore } from "../../store/authStore";
import { StudentLessonCard } from "./StudentLessonCard";
import css from "./MyLessonsTab.module.css";

const parseLessonDate = (rawDate: any): Date | null => {
  if (!rawDate) return null;
  if (typeof rawDate?.toDate === "function") return rawDate.toDate();
  if (typeof rawDate?.seconds === "number")
    return new Date(rawDate.seconds * 1000);
  const parsed = new Date(rawDate);
  return isNaN(parsed.getTime()) ? null : parsed;
};

export const MyLessonsTab = () => {
  const { user } = useAuthStore();
  const [lessons, setLessons] = useState<any[]>([]);
  const [teachersMap, setTeachersMap] = useState<
    Record<string, { name: string; avatarUrl: string }>
  >({});
  const [activeFilter, setActiveFilter] = useState<
    "upcoming" | "completed" | "canceled"
  >("upcoming");
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!user?.uid) {
      setLessons([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const q = query(
      collection(db, "lessons"),
      where("studentId", "==", user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        const loadedLessons = snapshot.docs.map((lessonDoc) => ({
          id: lessonDoc.id,
          ...readLesson(lessonDoc.data()),
        }));

        setLessons(loadedLessons);
        setIsLoading(false);

        const missingTeacherIds = Array.from(
          new Set(
            loadedLessons
              .map((l: any) => l.teacherId)
              .filter((id: string) => id && !teachersMap[id])
          )
        );

        if (missingTeacherIds.length > 0) {
          const teacherEntries: Record<
            string,
            { name: string; avatarUrl: string }
          > = {};

          await Promise.all(
            missingTeacherIds.map(async (tId) => {
              try {
                const tSnap = await getDoc(doc(db, "users", tId));
                if (tSnap.exists()) {
                  const tData = tSnap.data();
                  const fullName =
                    `${tData.firstName || tData.name || ""} ${
                      tData.lastName || tData.surname || ""
                    }`.trim() ||
                    tData.displayName ||
                    "Teacher";

                  teacherEntries[tId] = {
                    name: fullName,
                    avatarUrl: tData.photoURL || tData.avatar_url || "",
                  };
                }
              } catch (err) {
                console.error("Error fetching teacher profile:", err);
              }
            })
          );

          if (Object.keys(teacherEntries).length > 0) {
            setTeachersMap((prev) => ({ ...prev, ...teacherEntries }));
          }
        }
      },
      (error) => {
        console.error("Error loading student lessons:", error);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  const enrichedLessons = useMemo(() => {
    return lessons.map((lesson) => {
      const teacherInfo = teachersMap[lesson.teacherId];
      return {
        ...lesson,
        teacherName: lesson.teacherName || teacherInfo?.name || "Teacher",
        teacherAvatarUrl:
          lesson.teacherAvatarUrl || teacherInfo?.avatarUrl || "",
      };
    });
  }, [lessons, teachersMap]);

  const isUpcoming = (status: string) =>
    status === "confirmed" || status === "pending" || status === "scheduled";

  const upcomingCount = enrichedLessons.filter((l) =>
    isUpcoming(l.status)
  ).length;
  const completedCount = enrichedLessons.filter(
    (l) => l.status === "completed"
  ).length;
  const canceledCount = enrichedLessons.filter(
    (l) => l.status === "canceled"
  ).length;

  const displayedLessons = useMemo(() => {
    return enrichedLessons
      .filter((lesson) => {
        if (activeFilter === "upcoming") return isUpcoming(lesson.status);
        if (activeFilter === "completed") return lesson.status === "completed";
        if (activeFilter === "canceled") return lesson.status === "canceled";
        return false;
      })
      .sort((a, b) => {
        const dA = parseLessonDate(a.startTime) || parseLessonDate(a.createdAt);
        const dB = parseLessonDate(b.startTime) || parseLessonDate(b.createdAt);
        return (dB ? dB.getTime() : 0) - (dA ? dA.getTime() : 0);
      });
  }, [enrichedLessons, activeFilter]);

  if (isLoading) {
    return (
      <div className={css.tabContainer}>
        <div className={css.topSummary}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`${css.summaryCard} ${css.skeleton}`} />
          ))}
        </div>
        <div className={css.controlsRow}>
          <div className={css.filterPills}>
            <button type="button" className={`${css.filterPill} ${css.active}`} disabled>
              Upcoming (–)
            </button>
            <button type="button" className={css.filterPill} disabled>
              Completed (–)
            </button>
            <button type="button" className={css.filterPill} disabled>
              Canceled (–)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={css.tabContainer}>
      {/* Top Summary - 4 метрики */}
      <div className={css.topSummary}>
        <div className={css.summaryCard}>
          <p className={css.summaryTitle}>Upcoming</p>
          <h3 className={css.summaryValue}>{upcomingCount}</h3>
          <p className={css.summarySubtext}>Scheduled lessons</p>
        </div>
        <div className={css.summaryCard}>
          <p className={css.summaryTitle}>Completed</p>
          <h3 className={css.summaryValue}>{completedCount}</h3>
          <p className={css.summarySubtext}>All time</p>
        </div>
        <div className={css.summaryCard}>
          <p className={css.summaryTitle}>Canceled</p>
          <h3 className={css.summaryValue}>{canceledCount}</h3>
          <p className={css.summarySubtext}>All time</p>
        </div>
        <div className={css.summaryCard}>
          <p className={css.summaryTitle}>Total Booked</p>
          <h3 className={css.summaryValue}>{enrichedLessons.length}</h3>
          <p className={css.summarySubtext}>All time</p>
        </div>
      </div>

      {/* Filter Pills + Book Button */}
      <div className={css.controlsRow}>
        <div className={css.filterPills}>
          <button
            type="button"
            className={`${css.filterPill} ${activeFilter === "upcoming" ? css.active : ""}`}
            onClick={() => setActiveFilter("upcoming")}
          >
            Upcoming ({upcomingCount})
          </button>

          <button
            type="button"
            className={`${css.filterPill} ${activeFilter === "completed" ? css.active : ""}`}
            onClick={() => setActiveFilter("completed")}
          >
            Completed ({completedCount})
          </button>

          <button
            type="button"
            className={`${css.filterPill} ${activeFilter === "canceled" ? css.active : ""}`}
            onClick={() => setActiveFilter("canceled")}
          >
            Canceled ({canceledCount})
          </button>
        </div>

        <Link to="/teachers" className={css.bookBtn}>
          + Book a Lesson
        </Link>
      </div>

      {/* Lessons List */}
      <div className={css.lessonsList}>
        {displayedLessons.length > 0 ? (
          displayedLessons.map((lesson) => (
            <StudentLessonCard key={lesson.id} lesson={lesson} />
          ))
        ) : (
          <div className={css.emptyState}>
            <p className={css.emptyText}>No lessons in this category yet.</p>
            {activeFilter === "upcoming" && (
              <Link to="/teachers" className={css.findTeacherLink}>
                Browse teachers to book a lesson
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
};