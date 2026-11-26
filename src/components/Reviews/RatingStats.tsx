import React from 'react';
import { FaStar } from 'react-icons/fa';
import css from './RatingStats.module.css';

// Интерфейс для данных блока статистики
export interface RatingStatsProps {
  totalReviews: number;
  averageRating: number;
  // Объект, показывающий, сколько отзывов у каждой оценки (например: { 5: 36, 4: 4, 3: 1, 2: 1, 1: 0 })
  ratingCounts: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

export const RatingStats: React.FC<RatingStatsProps> = ({ totalReviews, averageRating, ratingCounts }) => {
  // Массив для отрисовки 5 звезд под крупной цифрой "4.8"
  const stars = Array.from({ length: 5 }, (_, index) => index + 1);

  // Массив от 5 до 1 для отрисовки строк с прогресс-барами (сверху вниз)
  const ratingLevels = [5, 4, 3, 2, 1] as const;

  return (
    <div className={css.statsContainer}>
      
      {/* Левая часть: Крупная цифра и звезды */}
      <div className={css.overallRating}>
        <span className={css.bigNumber}>{averageRating.toFixed(1)}</span>
        
        <div className={css.starsContainer}>
          {stars.map((star) => (
            <FaStar 
              key={star} 
              // Если звезда меньше или равна округленному среднему рейтингу - красим в желтый
              color={star <= Math.round(averageRating) ? "#F4C550" : "rgba(18, 20, 23, 0.15)"} 
              size={20}
            />
          ))}
        </div>
        
        <span className={css.reviewsCount}>{totalReviews} reviews</span>
      </div>

      {/* Правая часть: Список прогресс-баров */}
      <div className={css.progressBarsWrapper}>
        {ratingLevels.map((level) => {
          const count = ratingCounts[level];
          // Вычисляем процент для ширины полоски (защита от деления на 0)
          const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0;

          return (
            <div key={level} className={css.progressRow}>
              
              {/* Цифра (5, 4, 3...) и иконка звездочки */}
              <div className={css.rowLabel}>
                <span>{level}</span>
                <FaStar color="#F4C550" size={14} />
              </div>

              {/* Сама полоска (Progress Bar) */}
              <div className={css.barTrack}>
                <div 
                  className={css.barFill} 
                  style={{ width: `${percentage}%` }} 
                />
              </div>

              {/* Количество отзывов с такой оценкой справа (36, 4, 1...) */}
              <span className={css.rowCount}>{count}</span>
            </div>
          );
        })}
      </div>
      
    </div>
  );
};