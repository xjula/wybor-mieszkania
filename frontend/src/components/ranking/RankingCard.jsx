import React from "react";
import { DoorOpen, Layers, MapPin, Maximize2, Trophy } from "lucide-react";
import { ImageCarousel } from "../ui/ImageCarousel";
import { FavoriteButton } from "../ui/FavoriteButton";
import { cash, points } from "../../utils/format";

function formatFloor(floor) {
  if (floor == null) return "—";
  if (floor === 0) return "Parter";
  if (floor < 0) return `Poziom ${floor}`;
  return `${floor}. piętro`;
}

/**
 * Single ranked offer card displaying scrollable photos, place, title,
 * price, area, rooms, and floor. Clicking the card opens the offer page.
 *
 * @param {{
 *   offer: object,
 *   onSelect?: (o: object) => void,
 * }} props
 */
export function RankingCard({
  offer: o,
  isFavorite = false,
  onToggleFavorite,
  onSelect,
}) {
  const isFirst = o.place === 1;

  function handleKeyDown(e) {
    if (onSelect && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onSelect(o);
    }
  }

  const cardClass = [
    "rank-card",
    isFirst && "rank-card-winner",
    onSelect && "offercard",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article
      className={cardClass}
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      aria-label={onSelect ? `Otwórz ofertę ${o.name}` : undefined}
      onClick={onSelect ? () => onSelect(o) : undefined}
      onKeyDown={onSelect ? handleKeyDown : undefined}
    >
      <ImageCarousel
        images={o.images}
        alt={o.name}
        fallbackSeed={o.id - 1}
        size="card"
        stopPropagation
        topLeft={
          onToggleFavorite ? (
            <FavoriteButton
              active={isFavorite}
              onToggle={() => onToggleFavorite(o.id)}
              stopPropagation
            />
          ) : null
        }
        badge={!o.images?.length ? <span>Ilustracja</span> : null}
      />

      <div className="rank-card-body">
        <div className="rank-card-top">
          <span className={isFirst ? "rank-place rank-place-top" : "rank-place"}>
            {isFirst && <Trophy size={14} />}
            #{o.place}
            {isFirst && " · Najlepszy wybór"}
          </span>
          <span className={isFirst ? "rank-score rank-score-top" : "rank-score"}>
            {points(o.score)} pkt
          </span>
        </div>

        <div className="rank-card-head">
          {o.location && (
            <small className="rank-loc">
              <MapPin size={13} />
              {o.location}
            </small>
          )}
          <h3>{o.name}</h3>
          <strong className="rank-price">{cash(o.price)}</strong>
        </div>

        <div className="rank-specs">
          <div className="rank-spec">
            <Maximize2 size={14} />
            <div>
              <small>Metraż</small>
              <strong>{o.area_m2 != null ? `${o.area_m2} m²` : "—"}</strong>
            </div>
          </div>
          <div className="rank-spec">
            <DoorOpen size={14} />
            <div>
              <small>Pokoje</small>
              <strong>{o.rooms != null ? `${o.rooms} pok.` : "—"}</strong>
            </div>
          </div>
          <div className="rank-spec">
            <Layers size={14} />
            <div>
              <small>Piętro</small>
              <strong>{formatFloor(o.floor)}</strong>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
