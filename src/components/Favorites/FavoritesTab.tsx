import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../firebase/getFirestore";
import { useAuthStore } from "../../store/authStore";
import { TeacherCard, type TeacherProps } from "../TeacherCard/TeacherCard";
import css from "./FavoritesTab.module.css";

const ITEMS_PER_PAGE = 5;

export const FavoritesTab = () => {
  const { userData } = useAuthStore();
  const favoriteIds = useMemo(
    () => userData?.favorites || [],
    [userData?.favorites]
  );

  const [teachers, setTeachers] = useState<TeacherProps[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(ITEMS_PER_PAGE);

  useEffect(() => {
    let isMounted = true;

    const fetchFavoriteTeachers = async () => {
      if (favoriteIds.length === 0) {
        setTeachers([]);
        return;
      }

      setIsLoading(true);
      try {
        const snapshots = await Promise.all(
          favoriteIds.map((teacherId) => getDoc(doc(db, "users", teacherId)))
        );

        if (!isMounted) return;

        const loadedTeachers: TeacherProps[] = [];

        snapshots.forEach((snap) => {
          if (!snap.exists()) return;
          const data = snap.data();

          const firstName = data.firstName || data.name || "Unknown";
          const lastName = data.lastName || data.surname || "";
          const fullName = `${firstName} ${lastName}`.trim();

          loadedTeachers.push({
            ...data,
            id: snap.id,
            name: firstName,
            surname: lastName,
            languages: data.language
              ? [data.language]
              : data.languages || ["English"],
            spokenLanguages: data.spokenLanguages || [],
            levels: data.specializationLevel
              ? [data.specializationLevel]
              : data.levels || [],
            price_per_hour: Number(data.hourlyRate || data.price_per_hour || 0),
            avatar_url:
              data.photoURL ||
              data.avatar_url ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(
                fullName
              )}&background=FBE9BA&color=121417&size=128&bold=true`,
            rating: Number(data.rating || 0),
            lessons_done: Number(data.lessons_done || 0),
            reviews: data.reviews || [],
            lesson_info:
              data.lesson_info || "Ready to help you achieve your goals!",
            conditions: data.conditions || [],
            experience:
              data.experience || data.shortBio || "Experienced teacher.",
          });
        });

        setTeachers(loadedTeachers);
      } catch (error) {
        console.error("Error loading favorite teachers:", error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchFavoriteTeachers();

    return () => {
      isMounted = false;
    };
  }, [favoriteIds]);

  const displayedTeachers = useMemo(
    () => teachers.filter((teacher) => favoriteIds.includes(teacher.id)),
    [teachers, favoriteIds]
  );

  const paginatedTeachers = useMemo(
    () => displayedTeachers.slice(0, visibleCount),
    [displayedTeachers, visibleCount]
  );

  if (isLoading && displayedTeachers.length === 0) {
    return (
      <div className={css.favoritesContainer}>
        <div className={css.cardsList}>
          {[1, 2, 3].map((i) => (
            <div key={i} className={`${css.skeleton} ${css.cardSkeleton}`} />
          ))}
        </div>
      </div>
    );
  }

  if (favoriteIds.length === 0 || displayedTeachers.length === 0) {
    return (
      <div className={css.stateBox}>
        <h3 className={css.emptyTitle}>No favorite teachers yet</h3>
        <p className={css.stateText}>
          Click the heart icon on any teacher card to save them here for quick
          access.
        </p>
        <Link to="/teachers" className={css.browseBtn}>
          Find a teacher
        </Link>
      </div>
    );
  }

  return (
    <div className={css.favoritesContainer}>
      <div className={css.cardsList}>
        {paginatedTeachers.map((teacher) => (
          <TeacherCard key={teacher.id} {...teacher} />
        ))}
      </div>

      {visibleCount < displayedTeachers.length && (
        <div className={css.loadMoreWrapper}>
          <button
            type="button"
            className={css.loadMoreBtn}
            onClick={() => setVisibleCount((prev) => prev + ITEMS_PER_PAGE)}
          >
            Load more
          </button>
        </div>
      )}
    </div>
  );
};