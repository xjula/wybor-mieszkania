import React from "react";
import { MapPin } from "lucide-react";
import { City } from "../City";
import { cash } from "../../utils/format";

/**
 * Single offer card. Clicking the card opens full offer details.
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
      <div className="art">
        <City variant={o.id - 1} />
        {canManage ? <span className="ownerbadge">Twoje</span> : <span>Ilustracja</span>}
      </div>
      <div className="pad">
        <small>
          <MapPin size={14} />
          {o.location || "Brak lokalizacji"}
        </small>
        <h3>{o.name}</h3>
        <strong className="price">{cash(o.price)}</strong>
        {details && <p className="offer-details">{details}</p>}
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
