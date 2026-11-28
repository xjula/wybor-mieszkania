import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Images, X } from "lucide-react";
import { City } from "../City";

/**
 * Reusable photo gallery with mosaic preview grid and full-screen lightbox viewer.
 *
 * @param {{
 *   images?: string[],
 *   alt: string,
 *   fallbackSeed?: number,
 *   badge?: React.ReactNode,
 * }} props
 */
export function OfferGallery({ images = [], alt, fallbackSeed = 0, badge }) {
  const hasRealImages = Array.isArray(images) && images.length > 0;
  const total = hasRealImages ? images.length : 3;

  const [lightboxIndex, setLightboxIndex] = useState(null);
  const touchStartX = useRef(null);
  const isOpen = lightboxIndex !== null;

  function openAt(idx) {
    setLightboxIndex(idx);
  }

  function close() {
    setLightboxIndex(null);
  }

  function step(delta) {
    setLightboxIndex((prev) =>
      prev === null ? null : (prev + delta + total) % total,
    );
  }

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e) {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft" && total > 1) step(-1);
      if (e.key === "ArrowRight" && total > 1) step(1);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, total]);

  function handleTouchStart(e) {
    touchStartX.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e) {
    if (touchStartX.current == null || total <= 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
  }

  function renderSlide(i, className = "") {
    if (hasRealImages) {
      return (
        <img
          src={images[i]}
          alt={`${alt} — zdjęcie ${i + 1} z ${total}`}
          className={className}
        />
      );
    }
    return <City variant={Math.abs(fallbackSeed) + i} />;
  }

  // Determine mosaic preview tiles: up to 5 (1 main + 4 side) or 3 (1 main + 2 side)
  const visibleCount = total >= 5 ? 5 : total >= 3 ? 3 : total;
  const sideIndices = Array.from({ length: visibleCount - 1 }, (_, k) => k + 1);
  const hiddenCount = total - visibleCount;

  const gridModifier =
    visibleCount === 1
      ? "gallery-grid-1"
      : visibleCount === 2
        ? "gallery-grid-2"
        : visibleCount === 5
          ? "gallery-grid-5"
          : "gallery-grid-3";

  return (
    <div className="gallery">
      <div className={`gallery-grid ${gridModifier}`}>
        <button
          type="button"
          className="gallery-tile gallery-main"
          aria-label={`Otwórz zdjęcie 1 z ${total}`}
          onClick={() => openAt(0)}
        >
          {renderSlide(0, "gallery-img")}
          {badge && <span className="carousel-badge">{badge}</span>}
          <span className="gallery-expand-hint">
            <Expand size={14} />
            Powiększ
          </span>
        </button>

        {sideIndices.length > 0 && (
          <div
            className={
              sideIndices.length === 4
                ? "gallery-side gallery-side-4"
                : "gallery-side"
            }
          >
            {sideIndices.map((idx, pos) => {
              const isLastWithMore =
                hiddenCount > 0 && pos === sideIndices.length - 1;
              return (
                <button
                  key={idx}
                  type="button"
                  className="gallery-tile"
                  aria-label={`Otwórz zdjęcie ${idx + 1} z ${total}`}
                  onClick={() => openAt(idx)}
                >
                  {renderSlide(idx, "gallery-img")}
                  {isLastWithMore && (
                    <span className="gallery-more">+{hiddenCount} więcej</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          className="gallery-all-btn"
          onClick={() => openAt(0)}
        >
          <Images size={15} />
          Wszystkie zdjęcia ({total})
        </button>
      </div>

      {isOpen && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Galeria zdjęć — ${alt}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="lightbox-bar">
            <span className="lightbox-counter">
              {lightboxIndex + 1} / {total}
            </span>
            <span className="lightbox-title">{alt}</span>
            <button
              type="button"
              className="lightbox-close"
              aria-label="Zamknij galerię"
              onClick={close}
            >
              <X size={22} />
            </button>
          </div>

          <div
            className="lightbox-stage"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            {total > 1 && (
              <button
                type="button"
                className="lightbox-nav lightbox-prev"
                aria-label="Poprzednie zdjęcie"
                onClick={() => step(-1)}
              >
                <ChevronLeft size={28} />
              </button>
            )}

            <div className="lightbox-frame">
              {renderSlide(lightboxIndex, "lightbox-img")}
            </div>

            {total > 1 && (
              <button
                type="button"
                className="lightbox-nav lightbox-next"
                aria-label="Następne zdjęcie"
                onClick={() => step(1)}
              >
                <ChevronRight size={28} />
              </button>
            )}
          </div>

          {total > 1 && (
            <div className="lightbox-thumbs">
              {Array.from({ length: total }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  className={
                    i === lightboxIndex
                      ? "lightbox-thumb active"
                      : "lightbox-thumb"
                  }
                  aria-label={`Przejdź do zdjęcia ${i + 1}`}
                  onClick={() => openAt(i)}
                >
                  {renderSlide(i)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
