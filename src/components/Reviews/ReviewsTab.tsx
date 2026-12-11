import React from 'react';
import { RatingStats } from './RatingStats';
import { ReviewCard, type ReviewProps } from './ReviewCard';

interface ReviewsTabProps {
  reviews: (ReviewProps & { id: string })[];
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <RatingStats
        totalReviews={totalReviews}
        averageRating={averageRating}
        ratingCounts={ratingCounts}
      />

      {reviews.length > 0 ? (
        <div>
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
        <div
          style={{
            textAlign: 'center',
            padding: '48px',
            color: 'rgba(18, 20, 23, 0.5)',
            background: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid rgba(18, 20, 23, 0.1)',
          }}
        >
          No reviews yet.
        </div>
      )}
    </div>
  );
};