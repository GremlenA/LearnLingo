import React from 'react';
import { FaStar } from 'react-icons/fa';
import dayjs from 'dayjs';
import css from './ReviewCard.module.css';

export interface ReviewProps {
  id?: string;
  authorName: string;
  rating: number;
  text: string;
  createdAt: string | number | Date; // Firebase обычно отдает timestamp
}

export const ReviewCard: React.FC<ReviewProps> = ({ authorName, rating, text, createdAt }) => {
  
  // Функция генерации инициалов (Alex Kovalenko -> AK)
  const getInitials = (name: string) => {
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Красивое форматирование даты (Oct 9, 2026)
  const formattedDate = dayjs(createdAt).format('MMM D, YYYY');

  // Массив из 5 элементов, чтобы отрисовать 5 звездочек
  const stars = Array.from({ length: 5 }, (_, index) => index + 1);

  return (
    <div className={css.card}>
      <div className={css.header}>
        
        {/* Левая часть: Аватарка и Имя с рейтингом */}
        <div className={css.authorInfo}>
          <div className={css.avatar}>
            {getInitials(authorName)}
          </div>
          
          <div className={css.nameAndRating}>
            <span className={css.authorName}>{authorName}</span>
            <div className={css.starsContainer}>
              {stars.map((star) => (
                <FaStar 
                  key={star} 
                  // Если номер звезды меньше или равен рейтингу (например 4), красим в желтый, иначе в серый
                  color={star <= rating ? "#F4C550" : "rgba(18, 20, 23, 0.15)"} 
                  size={16}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Правая часть: Дата */}
        <span className={css.date}>{formattedDate}</span>
      </div>

      {/* Текст отзыва */}
      <p className={css.text}>{text}</p>
    </div>
  );
};