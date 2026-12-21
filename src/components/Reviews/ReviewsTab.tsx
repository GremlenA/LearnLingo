import React from 'react';
import { RatingStats } from './RatingStats';
import type { Review } from '../../types';
import { ReviewCard } from './ReviewCard';
import css from './ReviewsTab.module.css';

interface ReviewsTabProps {
  reviews: Review[];
}

export const ReviewsTab: React.FC<ReviewsTabProps> = ({ reviews }) => {
  const totalReviews = reviews.length;

  const ratingCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sumRatings = 0;

  reviews.forEach((review) => {
    if (review.rating >= 1 && review.rating <= 5) {
      ratingCounts[review.rating as keyof typeof ratingCounts] += 1;
    }
    sumRatings += review.rating;
  });

  const averageRating = totalReviews > 0 ? sumRatings / totalReviews : 0;

  return (
    <div className={css.tabContainer}>
      <RatingStats
        totalReviews={totalReviews}
        averageRating={averageRating}
        ratingCounts={ratingCounts}
      />

      {reviews.length > 0 ? (
        <div className={css.reviewsList}>
          {reviews.map((review) => (
            <ReviewCard
              key={review.id}
              authorName={review.authorName}
              rating={review.rating}
              text={review.text}
              createdAt={review.createdAt}
            />
          ))}
        </div>
      ) : (
        <div className={css.emptyState}>
          No reviews yet.
        </div>
      )}
    </div>
  );
};