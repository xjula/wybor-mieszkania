import React from "react";
import { Home, LogIn, LogOut, User } from "lucide-react";

/**
 * Top navigation bar with branding, add offer, and account controls.
 *
 * @param {{
 *   user: { id: number, email: string } | null,
 *   onHome: () => void,
 *   onAddOffer: () => void,
 *   onLogin: () => void,
 *   onLogout: () => void,
 *   busy: boolean,
 * }} props
 */
export function Header({
  user,
  onHome,
  onAddOffer,
  onLogin,
  onLogout,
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
          <button className="outline" onClick={onAddOffer}>
            ＋ Dodaj ogłoszenie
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
