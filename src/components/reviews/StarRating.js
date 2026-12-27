import React from "react";
import { FiStar } from "react-icons/fi";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import LinearProgress from "@mui/material/LinearProgress";

const GOLD = "#0c7a70";
const GOLD_EMPTY = "#e4dfd6";

export const StarRating = ({ rating, size = "1rem", showValue = false }) => {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
      <Box sx={{ display: "flex", gap: "2px" }}>
        {[...Array(fullStars)].map((_, i) => (
          <FiStar key={`full-${i}`} style={{ fontSize: size, color: GOLD, fill: GOLD }} />
        ))}
        {hasHalfStar && (
          <FiStar style={{ fontSize: size, color: GOLD, fill: GOLD, opacity: 0.5 }} />
        )}
        {[...Array(emptyStars)].map((_, i) => (
          <FiStar key={`empty-${i}`} style={{ fontSize: size, color: GOLD_EMPTY }} />
        ))}
      </Box>
      {showValue && (
        <Typography variant="body2" sx={{ fontWeight: 600, color: "text.primary", ml: 0.5 }}>
          {rating.toFixed(1)}
        </Typography>
      )}
    </Box>
  );
};

export const StarRatingInput = ({ rating, onRatingChange, size = "2rem", label = "Your rating" }) => {
  const [hoverRating, setHoverRating] = React.useState(0);
  const starRefs = React.useRef([]);
  // Roving tabindex: the selected star (or the first) is the tab stop.
  const tabStop = rating >= 1 && rating <= 5 ? rating : 1;

  const selectAndFocus = (star) => {
    const next = Math.min(5, Math.max(1, star));
    onRatingChange(next);
    starRefs.current[next - 1]?.focus();
  };

  const onKeyDown = (e, star) => {
    switch (e.key) {
      case "ArrowRight":
      case "ArrowUp":
        e.preventDefault();
        selectAndFocus(star + 1);
        break;
      case "ArrowLeft":
      case "ArrowDown":
        e.preventDefault();
        selectAndFocus(star - 1);
        break;
      case "Home":
        e.preventDefault();
        selectAndFocus(1);
        break;
      case "End":
        e.preventDefault();
        selectAndFocus(5);
        break;
      case " ":
      case "Enter":
        e.preventDefault();
        onRatingChange(star);
        break;
      default:
        break;
    }
  };

  return (
    <Box
      className="star-rating-input"
      role="radiogroup"
      aria-label={label}
      sx={{ display: "flex", gap: { xs: 0, md: "4px" } }}
      onMouseLeave={() => setHoverRating(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const active = (hoverRating || rating) >= star;
        return (
          <Box
            component="button"
            type="button"
            role="radio"
            aria-checked={rating === star}
            aria-label={`${star} star${star === 1 ? "" : "s"}`}
            tabIndex={star === tabStop ? 0 : -1}
            ref={(el) => { starRefs.current[star - 1] = el; }}
            key={star}
            onMouseEnter={() => setHoverRating(star)}
            onFocus={() => setHoverRating(star)}
            onBlur={() => setHoverRating(0)}
            onClick={() => onRatingChange(star)}
            onKeyDown={(e) => onKeyDown(e, star)}
            sx={{
              border: 0, background: "transparent", cursor: "pointer",
              padding: { xs: "6px", md: "2px" }, lineHeight: 0, borderRadius: "8px",
              "&:focus-visible": { outline: `2px solid ${GOLD}`, outlineOffset: 2 },
            }}
          >
            <FiStar
              aria-hidden="true"
              style={{
                fontSize: size,
                color: active ? GOLD : GOLD_EMPTY,
                fill: active ? GOLD : "none",
                transition: "all 0.15s ease",
              }}
            />
          </Box>
        );
      })}
    </Box>
  );
};

export const RatingBreakdown = ({ ratingBreakdown, totalReviews }) => {
  if (!ratingBreakdown || totalReviews === 0) return null;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
      {[5, 4, 3, 2, 1].map((stars) => {
        const count = ratingBreakdown[stars] || 0;
        const pct = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
        return (
          <Box key={stars} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography variant="caption" sx={{ width: 38, flexShrink: 0, color: "text.secondary" }}>
              {stars} star
            </Typography>
            <LinearProgress
              variant="determinate"
              value={pct}
              sx={{
                flex: 1, height: 7, borderRadius: 9999,
                bgcolor: GOLD_EMPTY,
                "& .MuiLinearProgress-bar": { bgcolor: GOLD },
              }}
            />
            <Typography variant="caption" sx={{ width: 24, flexShrink: 0, textAlign: "right", color: "text.secondary" }}>
              {count}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
};

export const RatingSummary = ({ averageRating, reviewCount, ratingBreakdown }) => (
  <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: { xs: 2.5, md: 4 }, mb: { xs: 2.5, md: 0 } }}>
    <Box sx={{ textAlign: "center" }}>
      <Typography variant="h2" sx={{ fontWeight: 800, color: "text.primary", lineHeight: 1, fontSize: { xs: "2.5rem", md: "3.75rem" } }}>
        {averageRating?.toFixed(1) || "0.0"}
      </Typography>
      <Box sx={{ mt: 1 }}>
        <StarRating rating={averageRating || 0} size="1.25rem" />
      </Box>
      <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mt: 0.5 }}>
        {reviewCount || 0} {reviewCount === 1 ? "review" : "reviews"}
      </Typography>
    </Box>
    <Box sx={{ flex: 1, minWidth: { xs: 180, md: 200 } }}>
      <RatingBreakdown ratingBreakdown={ratingBreakdown} totalReviews={reviewCount} />
    </Box>
  </Box>
);

export default StarRating;
