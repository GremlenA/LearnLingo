import React from 'react';
import { RatingStats } from './RatingStats';
import { ReviewCard, type ReviewProps } from './ReviewCard';

// 1. ЭКСПОРТИРУЕМ мок-данные, чтобы ProfileTabs мог их импортировать
export const mockReviews: (ReviewProps & { id: string })[] = [
  {
    id: '1',
    authorName: 'Alex Kovalenko',
    rating: 5,
    text: 'Jane explains grammar very clearly and builds every lesson around my work goals. After two months I feel much more confident in meetings.',
    createdAt: '2026-10-09T10:00:00Z',
  },
  {
    id: '2',
    authorName: 'Oleg Petrenko',
    rating: 4,
    text: 'Great IELTS preparation: realistic practice tests and honest feedback after each speaking part.',
    createdAt: '2026-10-02T14:30:00Z',
  }
];

// 2. Указываем, что компонент ТРЕБУЕТ пропс reviews
interface ReviewsTabProps {
  reviews: (ReviewProps & { id: string })[];
}

export const ReviewsTab: React.FC<ReviewsTabProps> = ({ reviews }) => {
  // Теперь используем пропс reviews вместо внутренних данных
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
      
    </div>
  );
};