import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { City } from "../City";

/**
 * Reusable image carousel supporting real photos, fallback illustrations,
 * arrow buttons, pagination dots, optional thumbnail strip, touch swipe,
 * and optional keyboard navigation.
 *
 * @param {{
 *   images?: string[],
 *   alt: string,
 *   fallbackSeed?: number,
 *   badge?: React.ReactNode,
 *   size?: "card" | "hero",
 *   showThumbnails?: boolean,
 *   enableKeyboard?: boolean,
 *   stopPropagation?: boolean,
 * }} props
 */
export function ImageCarousel({
  images = [],
  alt,
  fallbackSeed = 0,
  badge,
  topLeft,
  size = "card",
  showThumbnails = false,
  enableKeyboard = false,
  stopPropagation = false,
}) {
  const hasRealImages = Array.isArray(images) && images.length > 0;
  const total = hasRealImages ? images.length : 3;

  const [index, setIndex] = useState(0);
  const touchStartX = useRef(null);

  useEffect(() => {
    setIndex(0);
  }, [images, fallbackSeed]);

  const safeIndex = index < total ? index : 0;

  function step(delta, e) {
    if (e && stopPropagation) e.stopPropagation();
    setIndex((prev) => (prev + delta + total) % total);
  }

  function goTo(i, e) {
    if (e && stopPropagation) e.stopPropagation();
    setIndex(i);
  }

  useEffect(() => {
    if (!enableKeyboard || total <= 1) return;
    function onKeyDown(e) {
      if (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) {
        return;
      }
      if (e.key === "ArrowLeft") setIndex((prev) => (prev - 1 + total) % total);
      if (e.key === "ArrowRight") setIndex((prev) => (prev + 1) % total);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enableKeyboard, total]);

  function handleTouchStart(e) {
    touchStartX.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e) {
    if (touchStartX.current == null || total <= 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 35) {
      if (stopPropagation) e.stopPropagation();
      step(dx < 0 ? 1 : -1);
    }
  }

  return (
    <div className={`carousel carousel-${size}`}>
      <div
        className="carousel-stage"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {hasRealImages ? (
          <img
            src={images[safeIndex]}
            alt={`${alt} — zdjęcie ${safeIndex + 1} z ${total}`}
            className="carousel-img"
            loading="lazy"
          />
        ) : (
          <City variant={Math.abs(fallbackSeed) + safeIndex} />
        )}

        {total > 1 && (
          <>
            <button
              type="button"
              className="carousel-nav carousel-prev"
              aria-label="Poprzednie zdjęcie"
              onClick={(e) => step(-1, e)}
            >
              <ChevronLeft size={size === "hero" ? 22 : 16} />
            </button>
            <button
              type="button"
              className="carousel-nav carousel-next"
              aria-label="Następne zdjęcie"
              onClick={(e) => step(1, e)}
            >
              <ChevronRight size={size === "hero" ? 22 : 16} />
            </button>
          </>
        )}

        {topLeft && <div className="carousel-topleft">{topLeft}</div>}

        {badge && <div className="carousel-badge">{badge}</div>}

        {total > 1 && size === "hero" && (
          <div className="carousel-counter">
            {safeIndex + 1} / {total}
          </div>
        )}

        {total > 1 && (
          <div
            className="carousel-dots"
            role="tablist"
            aria-label="Wybierz zdjęcie"
            onClick={(e) => stopPropagation && e.stopPropagation()}
          >
            {Array.from({ length: total }, (_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === safeIndex}
                aria-label={`Zdjęcie ${i + 1}`}
                className={i === safeIndex ? "carousel-dot active" : "carousel-dot"}
                onClick={(e) => goTo(i, e)}
              />
            ))}
          </div>
        )}
      </div>

      {showThumbnails && total > 1 && (
        <div className="carousel-thumbs">
          {Array.from({ length: total }, (_, i) => (
            <button
              key={i}
              type="button"
              className={i === safeIndex ? "carousel-thumb active" : "carousel-thumb"}
              aria-label={`Pokaż zdjęcie ${i + 1}`}
              onClick={() => goTo(i)}
            >
              {hasRealImages ? (
                <img src={images[i]} alt={`${alt} miniatura ${i + 1}`} />
              ) : (
                <City variant={Math.abs(fallbackSeed) + i} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
