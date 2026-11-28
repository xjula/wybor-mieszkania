import React from "react";
import { cash, points } from "../../utils/format";

const CRITERIA = [
  ["price", "Cena"],
  ["area", "Pow."],
  ["rooms", "Pokoje"],
  ["floor", "Piętro"],
];

/**
 * SAW ranking panel showing scored offers and excluded ones.
 *
 * @param {{ state: object, onChangePreferences: () => void }} props
 */
export function RankingList({ state: s, onChangePreferences }) {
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
    <div className="rank">
      <p>
        <strong>Wymagania:</strong> {hardSummary.join(" · ")}
      </p>
      <p>
        <strong>Wagi SAW:</strong>{" "}
        {activeWeights
          .map(([key, label]) => `${label} ${weights[key]}%`)
          .join(" · ")}{" "}
        ({s.floor_pref === "high" ? "wyższe piętro lepiej" : "niższe piętro lepiej"}){" "}
        <button className="link" onClick={onChangePreferences}>
          Zmień preferencje
        </button>
      </p>

      {s.ranked.map((o) => {
        const specs = [
          cash(o.price),
          o.area_m2 != null && `${o.area_m2} m²`,
          o.rooms != null && `${o.rooms} pok.`,
          o.floor != null && `${o.floor}. piętro`,
        ].filter(Boolean);

        const formula = activeWeights
          .map(([key, label]) => `${label} ${points(o.scores[key])} × ${weights[key]}%`)
          .join(" + ");

        return (
          <details key={o.id}>
            <summary>
              {o.place}. {o.name} <b>{points(o.score)} pkt</b>
            </summary>
            <p>
              {specs.join(" · ")}. Po normalizacji: {formula} ≈ {points(o.score)}.
            </p>
          </details>
        );
      })}

      {!s.ranked.length && <p>Brak ofert spełniających twarde wymagania.</p>}

      <h3>Pominięte oferty</h3>
      {s.excluded.length
        ? s.excluded.map((o) => (
            <p key={o.id}>
              <strong>{o.name}:</strong>{" "}
              {o.reasons?.length
                ? o.reasons.join(", ")
                : `ponad budżet o ${cash(o.excess)}`}.
            </p>
          ))
        : <p>Brak.</p>}
    </div>
  );
}
