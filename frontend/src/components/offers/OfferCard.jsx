import React from "react";
import { MapPin } from "lucide-react";
import { ImageCarousel } from "../ui/ImageCarousel";
import { FavoriteButton } from "../ui/FavoriteButton";
import { cash, formatShortDate } from "../../utils/format";

/**
 * Single offer card with scrollable image carousel.
 * Clicking the card opens the dedicated offer page.
 * Shows edit/delete actions only to the offer owner.
 *
 * @param {{
 *   offer: object,
 *   canManage: boolean,
 *   busy: boolean,
 *   onSelect: (o: object) => void,
 *   onEdit: (o: object) => void,
 *   onDelete: (o: object) => void,
 * }} props
 */
export function OfferCard({
  offer: o,
  canManage,
  isFavorite = false,
  onToggleFavorite,
  busy,
  onSelect,
  onEdit,
  onDelete,
}) {
  const details = [
    o.area_m2 != null && `${o.area_m2} m²`,
    o.floor != null && (o.floor === 0 ? "Parter" : `${o.floor}. piętro`),
    o.rooms != null && `${o.rooms} pok.`,
  ]
    .filter(Boolean)
    .join(" · ");

  function handleKeyDown(e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(o);
    }
  }

  return (
    <article
      className="offercard"
      role="button"
      tabIndex={0}
      aria-label={`Pokaż szczegóły oferty ${o.name}`}
      onClick={() => onSelect(o)}
      onKeyDown={handleKeyDown}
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
        badge={
          canManage ? (
            <span className="ownerbadge">Twoje</span>
          ) : !o.images?.length ? (
            <span>Ilustracja</span>
          ) : null
        }
      />
      <div className="pad">
        <small>
          <MapPin size={14} />
          {o.location || "Brak lokalizacji"}
        </small>
        <h3>{o.name}</h3>
        <strong className="price">{cash(o.price)}</strong>
        {details && <p className="offer-details">{details}</p>}
        {o.created_at && (
          <small className="offer-date">
            Dodano: {formatShortDate(o.created_at)}
          </small>
        )}
        <div className="cardactions">
          <button
            type="button"
            className="link"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(o);
            }}
          >
            Zobacz ofertę
          </button>
          {canManage && (
            <>
              <button
                type="button"
                className="link"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(o);
                }}
              >
                Edytuj
              </button>
              <button
                type="button"
                className="link"
                disabled={busy}
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm("Usunąć ofertę „" + o.name + "”?")) onDelete(o);
                }}
              >
                Usuń
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
