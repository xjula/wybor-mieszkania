import React from "react";
import { Heart } from "lucide-react";

/**
 * Reusable favorite (like) toggle button.
 * Supports compact icon overlay (`variant="icon"`) and labeled pill (`variant="pill"`).
 *
 * @param {{
 *   active: boolean,
 *   onToggle: () => void,
 *   variant?: "icon" | "pill",
 *   stopPropagation?: boolean,
 *   disabled?: boolean,
 * }} props
 */
export function FavoriteButton({
  active,
  onToggle,
  variant = "icon",
  stopPropagation = false,
  disabled = false,
}) {
  const label = active ? "Usuń z polubionych" : "Dodaj do polubionych";

  function handleClick(e) {
    if (stopPropagation) e.stopPropagation();
    onToggle();
  }

  return (
    <button
      type="button"
      className={[
        variant === "pill" ? "fav-pill" : "fav-icon",
        active && "active",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-pressed={active}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={handleClick}
    >
      <Heart
        size={variant === "pill" ? 16 : 17}
        fill={active ? "currentColor" : "none"}
      />
      {variant === "pill" && (
        <span>{active ? "W polubionych" : "Polub ofertę"}</span>
      )}
    </button>
  );
}
