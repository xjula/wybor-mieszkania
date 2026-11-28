import React from "react";
import { Home, User } from "lucide-react";

/**
 * Top navigation bar with branding and action buttons.
 *
 * @param {{ onAddOffer: () => void, onPreferences: () => void, canPreferences: boolean }} props
 */
export function Header({ onAddOffer, onPreferences, canPreferences }) {
  return (
    <header>
      <div className="bar">
        <a className="brand" href="#" aria-label="Twoje Mieszkanie — początek">
          <span className="logo">
            <Home size={18} color="white" />
          </span>
          Twoje<span>Mieszkanie</span>
        </a>
        <div className="actions">
          <button className="outline" onClick={onAddOffer}>
            ＋ Dodaj ogłoszenie
          </button>
          <button
            className="circle"
            title="Profil preferencji"
            aria-label="Otwórz profil preferencji"
            disabled={!canPreferences}
            onClick={onPreferences}
          >
            <User size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}
