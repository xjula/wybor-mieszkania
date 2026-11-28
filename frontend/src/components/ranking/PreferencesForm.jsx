import React from "react";
import { Button } from "../ui/Button";

export const defaultPreferences = {
  budget: 500000,
  min_area: "",
  min_rooms: "",
  preferred_location: "",
  exclude_ground: false,
  price_weight: 40,
  area_weight: 30,
  rooms_weight: 20,
  floor_weight: 10,
  floor_pref: "low",
};

const WEIGHT_FIELDS = [
  { key: "price_weight", label: "Cena", hint: "niższa = lepiej" },
  { key: "area_weight", label: "Powierzchnia", hint: "większa = lepiej" },
  { key: "rooms_weight", label: "Liczba pokoi", hint: "więcej = lepiej" },
  { key: "floor_weight", label: "Piętro", hint: null },
];

/**
 * Reusable preferences form split into hard constraints and soft SAW weights.
 *
 * @param {{ value: object, onChange: (v: object) => void, onSubmit: (e) => void, busy: boolean }} props
 */
export function PreferencesForm({ value = defaultPreferences, onChange, onSubmit, busy }) {
  const totalWeight =
    Number(value.price_weight || 0) +
    Number(value.area_weight || 0) +
    Number(value.rooms_weight || 0) +
    Number(value.floor_weight || 0);

  const share = (w) => (totalWeight > 0 ? Math.round((Number(w || 0) * 100) / totalWeight) : 0);

  function normalizeWeights() {
    if (totalWeight <= 0) {
      onChange({
        ...value,
        price_weight: 40,
        area_weight: 30,
        rooms_weight: 20,
        floor_weight: 10,
      });
      return;
    }
    const keys = WEIGHT_FIELDS.map((f) => f.key);
    const scaled = keys.map((k) => Math.round((Number(value[k] || 0) * 100) / totalWeight));
    const diff = 100 - scaled.reduce((a, b) => a + b, 0);
    const maxIdx = scaled.indexOf(Math.max(...scaled));
    scaled[maxIdx] += diff;
    const patch = {};
    keys.forEach((k, i) => {
      patch[k] = scaled[i];
    });
    onChange({ ...value, ...patch });
  }

  return (
    <form onSubmit={onSubmit} className="prefsform">
      <p className="prefshint">
        Ustaw wymagania konieczne (wykluczają oferty) oraz ważność kryteriów w rankingu SAW.
      </p>

      <section className="prefsection" aria-labelledby="prefs-hard-heading">
        <div id="prefs-hard-heading" className="eyebrow prefsection-title">
          WYMAGANIA KONIECZNE
        </div>

        <label>
          Budżet maksymalny (zł)
          <input
            type="number"
            min="1"
            max="9999999999"
            required
            value={value.budget}
            onChange={(e) => onChange({ ...value, budget: e.target.value })}
          />
        </label>

        <div className="prefgrid">
          <label>
            Min. powierzchnia (m²)
            <input
              type="number"
              min="1"
              max="9999"
              step="0.01"
              placeholder="Dowolna"
              value={value.min_area}
              onChange={(e) => onChange({ ...value, min_area: e.target.value })}
            />
          </label>
          <label>
            Min. liczba pokoi
            <input
              type="number"
              min="1"
              max="20"
              placeholder="Dowolna"
              value={value.min_rooms}
              onChange={(e) => onChange({ ...value, min_rooms: e.target.value })}
            />
          </label>
        </div>

        <label>
          Wymagana lokalizacja
          <input
            type="text"
            maxLength={120}
            placeholder="Dowolna (np. Mokotów lub Kraków)"
            value={value.preferred_location}
            onChange={(e) => onChange({ ...value, preferred_location: e.target.value })}
          />
        </label>

        <label className="checkboxrow">
          <input
            type="checkbox"
            checked={Boolean(value.exclude_ground)}
            onChange={(e) => onChange({ ...value, exclude_ground: e.target.checked })}
          />
          <span>Wyklucz parter i niższe piętra</span>
        </label>
      </section>

      <section className="prefsection" aria-labelledby="prefs-weights-heading">
        <div id="prefs-weights-heading" className="eyebrow prefsection-title">
          WAGI KRYTERIÓW (RANKING SAW)
        </div>

        {WEIGHT_FIELDS.map(({ key, label, hint }) => (
          <label key={key} className="weightrow">
            <span className="weighthead">
              <span className="weightlabel">
                {label}
                {hint && <span className="weightsub"> · {hint}</span>}
              </span>
              <span className="weightbadge">{share(value[key])}%</span>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={value[key]}
              onChange={(e) => onChange({ ...value, [key]: Number(e.target.value) })}
            />
          </label>
        ))}

        <div className="floorpref">
          <span>Preferencja piętra</span>
          <div className="switch">
            {[
              ["low", "Niższe lepiej"],
              ["high", "Wyższe lepiej"],
            ].map(([mode, text]) => (
              <button
                key={mode}
                type="button"
                aria-pressed={value.floor_pref === mode}
                onClick={() => onChange({ ...value, floor_pref: mode })}
              >
                {text}
              </button>
            ))}
          </div>
        </div>

        <div className="weightsummary">
          {totalWeight <= 0 ? (
            <span role="alert">Ustaw przynajmniej jedną wagę większą od 0.</span>
          ) : (
            <span>
              Suma suwaków: <strong>{totalWeight} pkt</strong> (skalowane do 100%)
            </span>
          )}
          {totalWeight !== 100 && (
            <button type="button" className="link" onClick={normalizeWeights}>
              Wyrównaj do 100%
            </button>
          )}
        </div>
      </section>

      <Button variant="primary" className="prefsubmit" disabled={busy || totalWeight <= 0}>
        Zastosuj preferencje
      </Button>
    </form>
  );
}
