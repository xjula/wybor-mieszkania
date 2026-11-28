import React from "react";
import { cash } from "../../utils/format";
import { RankingCard } from "./RankingCard";

const CRITERIA = [
  ["price", "Cena"],
  ["area", "Pow."],
  ["rooms", "Pokoje"],
  ["floor", "Piętro"],
];

/**
 * SAW ranking panel showing scored offer cards and excluded offers.
 *
 * @param {{
 *   state: object,
 *   onChangePreferences: () => void,
 *   onSelect?: (o: object) => void,
 * }} props
 */
export function RankingList({
  state: s,
  favoriteIds = [],
  onToggleFavorite,
  onChangePreferences,
  onSelect,
}) {
  const favoriteSet = new Set(favoriteIds);
  const weights = s.weights_pct || {
    price: s.price_weight ?? 40,
    area: s.area_weight ?? 30,
    rooms: s.rooms_weight ?? 20,
    floor: s.floor_weight ?? 10,
  };

  const hardSummary = [
    `Budżet ≤ ${cash(s.budget)}`,
    s.min_area != null && `min. ${s.min_area} m²`,
    s.min_rooms != null && `min. ${s.min_rooms} pok.`,
    s.preferred_location && `lokalizacja: ${s.preferred_location}`,
    s.exclude_ground && "bez parteru",
  ].filter(Boolean);

  const activeWeights = CRITERIA.filter(([key]) => (weights[key] || 0) > 0);

  return (
    <div className="rank-wrap">
      <div className="rank-summary">
        <p>
          <strong>Wymagania:</strong> {hardSummary.join(" · ")}
        </p>
        <p>
          <strong>Preferencje:</strong>{" "}
          {activeWeights
            .map(([key, label]) => `${label} ${weights[key]}%`)
            .join(" · ")}{" "}
          ({s.floor_pref === "high" ? "wyższe piętro lepiej" : "niższe piętro lepiej"}){" "}
          <button
            type="button"
            className="link"
            onClick={onChangePreferences}
          >
            Zmień preferencje
          </button>
        </p>
      </div>

      {s.ranked.length > 0 ? (
        <div className="rank-cards">
          {s.ranked.map((o) => (
            <RankingCard
              key={o.id}
              offer={o}
              isFavorite={favoriteSet.has(o.id)}
              onToggleFavorite={onToggleFavorite}
              onSelect={onSelect}
            />
          ))}
        </div>
      ) : (
        <p className="rank-empty">Brak ofert spełniających twarde wymagania.</p>
      )}

      <div className="rank-excluded">
        <h3>Pominięte oferty</h3>
        {s.excluded.length ? (
          s.excluded.map((o) => (
            <p key={o.id}>
              <strong>{o.name}:</strong>{" "}
              {o.reasons?.length
                ? o.reasons.join(", ")
                : `ponad budżet o ${cash(o.excess)}`}
              .
            </p>
          ))
        ) : (
          <p>Brak.</p>
        )}
      </div>
    </div>
  );
}
