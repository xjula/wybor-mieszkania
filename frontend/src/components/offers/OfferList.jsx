import React from "react";
import { OfferCard } from "./OfferCard";
import { SortSelect } from "../ui/SortSelect";
import { cash, fold } from "../../utils/format";

export const SORT_OPTIONS = [
  ["date_desc", "Data dodania: najnowsze"],
  ["date_asc", "Data dodania: najstarsze"],
  ["price_asc", "Cena: od najniższej"],
  ["price_desc", "Cena: od najwyższej"],
  ["area_desc", "Powierzchnia: od największej"],
  ["area_asc", "Powierzchnia: od najmniejszej"],
  ["rooms_desc", "Liczba pokoi: najwięcej"],
  ["rooms_asc", "Liczba pokoi: najmniej"],
];

function compareNullable(a, b, dir) {
  const aMissing = a == null || Number.isNaN(a);
  const bMissing = b == null || Number.isNaN(b);
  if (aMissing && bMissing) return 0;
  if (aMissing) return 1;
  if (bMissing) return -1;
  return dir === "asc" ? a - b : b - a;
}

function sortOffers(list, sortBy) {
  const [field, dir] = (sortBy || "date_desc").split("_");
  return [...list].sort((a, b) => {
    let diff = 0;
    if (field === "date") {
      const ta = a.created_at ? Date.parse(a.created_at) : null;
      const tb = b.created_at ? Date.parse(b.created_at) : null;
      diff = compareNullable(ta, tb, dir);
    } else if (field === "price") {
      diff = compareNullable(Number(a.price), Number(b.price), dir);
    } else if (field === "area") {
      diff = compareNullable(
        a.area_m2 != null ? Number(a.area_m2) : null,
        b.area_m2 != null ? Number(b.area_m2) : null,
        dir,
      );
    } else if (field === "rooms") {
      diff = compareNullable(
        a.rooms != null ? Number(a.rooms) : null,
        b.rooms != null ? Number(b.rooms) : null,
        dir,
      );
    }
    return diff !== 0 ? diff : a.id - b.id;
  });
}

/**
 * Filtered and sortable list of offer cards with a summary toolbar.
 *
 * @param {{
 *   offers: object[],
 *   currentUser: { id: number, email: string } | null,
 *   query: object,
 *   sortBy: string,
 *   onSortChange: (v: string) => void,
 *   busy: boolean,
 *   onSelect: (o: object) => void,
 *   onEdit: fn,
 *   onDelete: fn,
 *   onClearQuery: fn,
 * }} props
 */
export function OfferList({
  offers,
  currentUser,
  favoriteIds = [],
  onToggleFavorite,
  query,
  sortBy = "date_desc",
  onSortChange,
  emptyMessage,
  busy,
  onSelect,
  onEdit,
  onDelete,
  onClearQuery,
}) {
  const favoriteSet = new Set(favoriteIds);
  const filtered = (offers || []).filter((o) => {
    if (query.location.trim() && !fold(o.location).includes(fold(query.location.trim())))
      return false;
    if (query.max && o.price > Number(query.max)) return false;
    if (query.minArea && (o.area_m2 == null || o.area_m2 < Number(query.minArea)))
      return false;
    if (query.floor !== "" && query.floor != null && o.floor !== Number(query.floor))
      return false;
    if (query.minRooms && (o.rooms == null || o.rooms < Number(query.minRooms)))
      return false;
    return true;
  });

  const view = sortOffers(filtered, sortBy);

  const hasFilters =
    query.location || query.max || query.minArea || query.floor !== "" || query.minRooms;

  return (
    <>
      <div className="list-toolbar">
        <p className="summary">
          {view.length} z {offers.length} ofert
          {query.location.trim() && " · " + query.location.trim()}
          {query.max && " · do " + cash(+query.max)}
          {query.minArea && " · min. " + query.minArea + " m²"}
          {query.floor !== "" && query.floor != null && " · " + query.floor + ". piętro"}
          {query.minRooms && " · min. " + query.minRooms + " pok."}{" "}
          {hasFilters && (
            <button className="link" onClick={onClearQuery}>
              Wyczyść wyszukiwanie
            </button>
          )}
        </p>

        {onSortChange && (
          <SortSelect
            options={SORT_OPTIONS}
            value={sortBy}
            onChange={onSortChange}
          />
        )}
      </div>

      <div className="cards">
        {view.map((o) => (
          <OfferCard
            key={o.id}
            offer={o}
            canManage={Boolean(currentUser && o.user_id === currentUser.id)}
            isFavorite={favoriteSet.has(o.id)}
            onToggleFavorite={onToggleFavorite}
            busy={busy}
            onSelect={onSelect}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
      {!view.length && (
        <p className="rank-empty">
          {offers.length
            ? "Brak mieszkań pasujących do wyszukiwania."
            : emptyMessage ||
              "Nie masz jeszcze ogłoszeń. Zaloguj się i dodaj pierwsze mieszkanie."}
        </p>
      )}
    </>
  );
}
