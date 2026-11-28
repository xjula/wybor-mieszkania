import React from "react";
import {
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  SlidersHorizontal,
  User,
} from "lucide-react";

/**
 * Top navigation bar with branding, all offers shortcut, preferences, add offer, and account controls.
 *
 * @param {{
 *   user: { id: number, email: string } | null,
 *   onHome: () => void,
 *   onShowAllOffers: () => void,
 *   onAddOffer: () => void,
 *   onPreferences: () => void,
 *   onLogin: () => void,
 *   onLogout: () => void,
 *   canPreferences: boolean,
 *   busy: boolean,
 * }} props
 */
export function Header({
  user,
  onHome,
  onShowAllOffers,
  onAddOffer,
  onPreferences,
  onLogin,
  onLogout,
  canPreferences,
  busy,
}) {
  return (
    <header>
      <div className="bar">
        <a
          className="brand"
          href="/"
          aria-label="Twoje Mieszkanie — początek"
          onClick={(e) => {
            if (onHome) {
              e.preventDefault();
              onHome();
            }
          }}
        >
          <span className="logo">
            <Home size={18} color="white" />
          </span>
          Twoje<span>Mieszkanie</span>
        </a>
        <div className="actions">
          <button
            type="button"
            className="circle"
            title="Wszystkie ogłoszenia"
            aria-label="Pokaż wszystkie ogłoszenia"
            onClick={onShowAllOffers}
          >
            <LayoutGrid size={18} />
          </button>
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
            <SlidersHorizontal size={18} />
          </button>
          {user ? (
            <div className="userchip">
              <User size={15} />
              <span title={user.email}>{user.email}</span>
              <button
                className="circle"
                title="Wyloguj się"
                aria-label="Wyloguj się"
                disabled={busy}
                onClick={onLogout}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button className="primary loginbtn" onClick={onLogin}>
              <LogIn size={16} />
              Zaloguj się
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
