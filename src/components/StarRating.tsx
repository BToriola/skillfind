"use client";
import { useState } from "react";

import { PiStar, PiStarFill } from "react-icons/pi";

interface StarRatingProps {
  rating: number;
  onRate?: (r: number) => void;
  readonly?: boolean;
  size?: number;
}

// Filled stars use the marigold accent (sun) so ratings read as part of the
// brand rather than a stock yellow. Empty stars are an outline, not a pale
// fill, so "no reviews yet" doesn't look like a broken image.
export default function StarRating({ rating, onRate, readonly = false, size }: StarRatingProps) {
  const [hovered, setHovered] = useState(0);
  const iconSize = size || (readonly ? 14 : 20);
  const shown = hovered || rating;

  return (
    <div
      className="flex gap-0.5"
      // Read-only stars are one image to a screen reader ("4 out of 5"), not
      // five disabled buttons announced one by one.
      {...(readonly ? { role: "img", "aria-label": `${rating} out of 5 stars` } : { role: "group", "aria-label": "Your rating" })}
    >
      {[1, 2, 3, 4, 5].map(star => {
        const filled = star <= shown;
        const Icon = filled ? PiStarFill : PiStar;
        return (
          <button
            key={star}
            type="button"
            disabled={readonly}
            onClick={() => onRate?.(star)}
            onMouseEnter={() => !readonly && setHovered(star)}
            onMouseLeave={() => !readonly && setHovered(0)}
            aria-label={readonly ? undefined : `${star} star${star === 1 ? "" : "s"}`}
            aria-pressed={readonly ? undefined : star === rating}
            aria-hidden={readonly ? true : undefined}
            className={`transition-colors ${readonly ? "cursor-default" : "cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-brand"} bg-transparent border-none p-0`}
          >
            <Icon size={iconSize} className={filled ? "text-sun" : "text-slate-300"} />
          </button>
        );
      })}
    </div>
  );
}
