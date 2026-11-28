import React, { useEffect, useState } from "react";
import {
  Archive,
  ChevronDown,
  ChevronUp,
  Heart,
  List,
  LogIn,
  LogOut,
  MapPin,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Sofa,
} from "lucide-react";
import { Button } from "../components/ui/Button";
import { ImageCarousel } from "../components/ui/ImageCarousel";
import { SortSelect } from "../components/ui/SortSelect";
import { OfferList, SORT_OPTIONS } from "../components/offers/OfferList";
import {
  defaultPreferences,
  PreferencesForm,
} from "../components/ranking/PreferencesForm";
import { cash, fold, formatDate, formatShortDate } from "../utils/format";

const NAV_ITEMS = [
  { id: "offers", label: "Ogłoszenia", icon: List },
  { id: "favorites", label: "Polubione", icon: Heart },
  { id: "preferences", label: "Preferencje", icon: SlidersHorizontal },
  { id: "settings", label: "Ustawienia", icon: Settings },
];

function sortMyOffers(list, sortBy) {
  const [field, dir] = (sortBy || "date_desc").split("_");
  return [...list].sort((a, b) => {
    const pick = (o) => {
      if (field === "date") return o.created_at ? Date.parse(o.created_at) : null;
      if (field === "price") return Number(o.price);
      if (field === "area") return o.area_m2 != null ? Number(o.area_m2) : null;
      if (field === "rooms") return o.rooms != null ? Number(o.rooms) : null;
      return null;
    };
    const va = pick(a);
    const vb = pick(b);
    if (va == null && vb == null) return a.id - b.id;
    if (va == null) return 1;
    if (vb == null) return -1;
    const diff = dir === "asc" ? va - vb : vb - va;
    return diff !== 0 ? diff : a.id - b.id;
  });
}

/**
 * Logged-in user profile dashboard inspired by modern real-estate portals.
 * Includes: Ogłoszenia (Aktywne / Zakończone), Polubione, Preferencje, Ustawienia.
 */
export function ProfilePage({
  user,
  state,
  favoriteIds,
  busy,
  onLogin,
  onLogout,
  onAddOffer,
  onSelectOffer,
  onEditOffer,
  onDeleteOffer,
  onToggleOfferStatus,
  onToggleFavorite,
  onSavePreferences,
  onUpdateProfile,
  onChangePassword,
}) {
  const [section, setSection] = useState("offers");
  const [statusTab, setStatusTab] = useState("active");
  const [showFilters, setShowFilters] = useState(false);
  const [filterText, setFilterText] = useState("");
  const [filterMaxPrice, setFilterMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("date_desc");

  // Inline preferences state
  const [pref, setPref] = useState(defaultPreferences);
  const [prefSaved, setPrefSaved] = useState("");

  // Settings: profile & password state
  const [displayName, setDisplayName] = useState(user?.display_name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [profileNotice, setProfileNotice] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordNotice, setPasswordNotice] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.display_name || "");
    setPhone(user.phone || "");
  }, [user]);

  useEffect(() => {
    if (!state) return;
    setPref({
      budget: state.budget,
      min_area: state.min_area ?? "",
      min_rooms: state.min_rooms ?? "",
      preferred_location: state.preferred_location || "",
      exclude_ground: Boolean(state.exclude_ground),
      price_weight: state.price_weight ?? 40,
      area_weight: state.area_weight ?? 30,
      rooms_weight: state.rooms_weight ?? 20,
      floor_weight: state.floor_weight ?? 10,
      floor_pref: state.floor_pref || "low",
    });
  }, [state]);

  if (!user) {
    return (
      <section className="profilepage">
        <div className="offerpage-empty">
          <div className="eyebrow">PROFIL UŻYTKOWNIKA</div>
          <h1>Zaloguj się, aby otworzyć swój profil.</h1>
          <p>
            Zarządzaj swoimi ogłoszeniami, przeglądaj polubione oferty i
            dostosuj ustawienia konta w jednym miejscu.
          </p>
          <Button type="button" variant="primary" onClick={onLogin}>
            <LogIn size={16} />
            Zaloguj się
          </Button>
        </div>
      </section>
    );
  }

  const allOffers = state?.offers || [];
  const myOffers = allOffers.filter((o) => o.user_id === user.id);
  const activeOffers = myOffers.filter((o) => (o.status || "active") === "active");
  const closedOffers = myOffers.filter((o) => o.status === "closed");

  const currentList = statusTab === "active" ? activeOffers : closedOffers;
  const filteredMyOffers = sortMyOffers(
    currentList.filter((o) => {
      if (filterText.trim()) {
        const needle = fold(filterText.trim());
        const hay = fold(`${o.name} ${o.location || ""}`);
        if (!hay.includes(needle)) return false;
      }
      if (filterMaxPrice && o.price > Number(filterMaxPrice)) return false;
      return true;
    }),
    sortBy,
  );

  const favoriteOffers = allOffers.filter(
    (o) => favoriteIds.includes(o.id) && (o.status || "active") === "active",
  );

  async function handleProfileSubmit(e) {
    e.preventDefault();
    setProfileNotice("");
    const ok = await onUpdateProfile({
      display_name: displayName.trim(),
      phone: phone.trim(),
    });
    if (ok) setProfileNotice("Zapisano dane profilu.");
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPasswordNotice("");
    setPasswordError("");
    if (newPassword !== confirmPassword) {
      setPasswordError("Nowe hasła muszą być takie same.");
      return;
    }
    const err = await onChangePassword({
      current_password: currentPassword,
      new_password: newPassword,
    });
    if (err) {
      setPasswordError(err);
    } else {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordNotice("Hasło zostało zmienione.");
    }
  }

  async function handlePrefsSubmit(e) {
    e.preventDefault();
    setPrefSaved("");
    const ok = await onSavePreferences(pref);
    if (ok) setPrefSaved("Zapisano preferencje rankingu SAW.");
  }

  return (
    <section className="profilepage">
      <nav className="profile-nav" aria-label="Sekcje profilu">
        {NAV_ITEMS.map(({ id, label, icon: NavIcon }) => {
          const isActive = section === id;
          return (
            <button
              key={id}
              type="button"
              className={isActive ? "profile-nav-item active" : "profile-nav-item"}
              aria-current={isActive ? "page" : undefined}
              onClick={() => setSection(id)}
            >
              <span className="profile-nav-circle">
                <NavIcon size={20} />
              </span>
              <span className="profile-nav-label">{label}</span>
            </button>
          );
        })}
      </nav>

      {section === "offers" && (
        <div className="profile-offers">
          <div className="profile-subtabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={statusTab === "active"}
              className={
                statusTab === "active"
                  ? "profile-subtab active"
                  : "profile-subtab"
              }
              onClick={() => setStatusTab("active")}
            >
              Aktywne ({activeOffers.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={statusTab === "closed"}
              className={
                statusTab === "closed"
                  ? "profile-subtab active"
                  : "profile-subtab"
              }
              onClick={() => setStatusTab("closed")}
            >
              Zakończone ({closedOffers.length})
            </button>
          </div>

          <div className="profile-panel">
            <div className="profile-controls">
              <button
                type="button"
                className="profile-filter-toggle"
                aria-expanded={showFilters}
                onClick={() => setShowFilters((v) => !v)}
              >
                {showFilters ? "Ukryj filtry" : "Pokaż filtry"}
                {showFilters ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>

              {showFilters && (
                <div className="profile-inline-filters">
                  <label>
                    Szukaj po tytule lub lokalizacji
                    <input
                      type="text"
                      placeholder="np. Warszawa"
                      value={filterText}
                      onChange={(e) => setFilterText(e.target.value)}
                    />
                  </label>
                  <label>
                    Cena do (zł)
                    <input
                      type="number"
                      min="1"
                      placeholder="np. 800000"
                      value={filterMaxPrice}
                      onChange={(e) => setFilterMaxPrice(e.target.value)}
                    />
                  </label>
                  {(filterText || filterMaxPrice) && (
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        setFilterText("");
                        setFilterMaxPrice("");
                      }}
                    >
                      Wyczyść
                    </button>
                  )}
                </div>
              )}

              <div className="profile-sortrow">
                <span className="profile-sortlabel">Sortowanie</span>
                <SortSelect
                  options={SORT_OPTIONS}
                  value={sortBy}
                  onChange={setSortBy}
                />
              </div>
            </div>

            {filteredMyOffers.length > 0 ? (
              <div className="cards">
                {filteredMyOffers.map((o) => {
                  const isClosed = o.status === "closed";
                  const details = [
                    o.area_m2 != null && `${o.area_m2} m²`,
                    o.floor != null &&
                      (o.floor === 0 ? "Parter" : `${o.floor}. piętro`),
                    o.rooms != null && `${o.rooms} pok.`,
                  ]
                    .filter(Boolean)
                    .join(" · ");

                  return (
                    <article
                      key={o.id}
                      className={isClosed ? "offercard offercard-closed" : "offercard"}
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelectOffer(o)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectOffer(o);
                        }
                      }}
                    >
                      <ImageCarousel
                        images={o.images}
                        alt={o.name}
                        fallbackSeed={o.id - 1}
                        size="card"
                        stopPropagation
                        badge={
                          isClosed ? (
                            <span className="closedbadge">Zakończone</span>
                          ) : (
                            <span className="ownerbadge">Aktywne</span>
                          )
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
                              onEditOffer(o);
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
                              onToggleOfferStatus(
                                o.id,
                                isClosed ? "active" : "closed",
                              );
                            }}
                          >
                            {isClosed ? (
                              <>
                                <RotateCcw size={13} /> Wznów
                              </>
                            ) : (
                              <>
                                <Archive size={13} /> Zakończ
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            className="link"
                            disabled={busy}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm("Usunąć ofertę „" + o.name + "”?"))
                                onDeleteOffer(o);
                            }}
                          >
                            Usuń
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="profile-empty">
                <p className="profile-empty-title">
                  {currentList.length
                    ? "Brak ogłoszeń pasujących do filtrów"
                    : statusTab === "active"
                      ? "Brak aktywnych ogłoszeń"
                      : "Brak zakończonych ogłoszeń"}
                </p>
                <div className="profile-empty-art" aria-hidden="true">
                  <Sofa size={84} strokeWidth={1.5} />
                </div>
                {statusTab === "active" && (
                  <Button
                    type="button"
                    variant="primary"
                    onClick={onAddOffer}
                  >
                    Dodaj ogłoszenie
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {section === "favorites" && (
        <div className="profile-panel profile-panel-rounded">
          <OfferList
            offers={favoriteOffers}
            currentUser={user}
            favoriteIds={favoriteIds}
            onToggleFavorite={onToggleFavorite}
            query={{ location: "", max: "", minArea: "", floor: "", minRooms: "" }}
            sortBy={sortBy}
            onSortChange={setSortBy}
            emptyMessage="Nie masz jeszcze polubionych ofert. Kliknij serduszko na wybranym mieszkaniu."
            busy={busy}
            onSelect={onSelectOffer}
            onEdit={onEditOffer}
            onDelete={onDeleteOffer}
            onClearQuery={() => {}}
          />
        </div>
      )}

      {section === "preferences" && (
        <div className="profile-panel profile-panel-rounded">
          <div className="profile-narrow">
            {prefSaved && <p className="profile-success">{prefSaved}</p>}
            <PreferencesForm
              value={pref}
              onChange={(next) => {
                setPrefSaved("");
                setPref(next);
              }}
              onSubmit={handlePrefsSubmit}
              busy={busy}
            />
          </div>
        </div>
      )}

      {section === "settings" && (
        <div className="profile-panel profile-panel-rounded">
          <div className="profile-settings-grid">
            <form
              onSubmit={handleProfileSubmit}
              className="offerpage-card profile-settings-card"
            >
              <div className="eyebrow prefsection-title">DANE KONTA</div>
              <p className="prefshint">
                Dane kontaktowe zostaną automatycznie podpowiadane podczas
                dodawania nowych ogłoszeń.
              </p>

              <label>
                Adres email
                <input type="email" value={user.email} disabled />
              </label>

              {user.created_at && (
                <p className="profile-since">
                  Konto utworzone: <strong>{formatDate(user.created_at)}</strong>
                </p>
              )}

              <label>
                Imię i nazwisko lub nazwa biura
                <input
                  type="text"
                  maxLength={120}
                  placeholder="np. Anna Kowalska"
                  value={displayName}
                  onChange={(e) => {
                    setProfileNotice("");
                    setDisplayName(e.target.value);
                  }}
                />
              </label>

              <label>
                Domyślny numer telefonu
                <input
                  type="tel"
                  maxLength={32}
                  placeholder="np. +48 501 234 567"
                  value={phone}
                  onChange={(e) => {
                    setProfileNotice("");
                    setPhone(e.target.value);
                  }}
                />
              </label>

              {profileNotice && (
                <p className="profile-success">{profileNotice}</p>
              )}

              <Button variant="primary" disabled={busy}>
                Zapisz dane profilu
              </Button>
            </form>

            <div className="profile-settings-side">
              <form
                onSubmit={handlePasswordSubmit}
                className="offerpage-card profile-settings-card"
              >
                <div className="eyebrow prefsection-title">ZMIANA HASŁA</div>

                {passwordError && <p role="alert">{passwordError}</p>}
                {passwordNotice && (
                  <p className="profile-success">{passwordNotice}</p>
                )}

                <label>
                  Obecne hasło
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </label>

                <label>
                  Nowe hasło
                  <input
                    type="password"
                    required
                    minLength={6}
                    maxLength={128}
                    autoComplete="new-password"
                    placeholder="Min. 6 znaków"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </label>

                <label>
                  Powtórz nowe hasło
                  <input
                    type="password"
                    required
                    minLength={6}
                    maxLength={128}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </label>

                <Button variant="outline" disabled={busy}>
                  Zmień hasło
                </Button>
              </form>

              <div className="offerpage-card profile-logout-card">
                <div>
                  <strong>Wylogowanie z konta</strong>
                  <p className="prefshint">
                    Zakończ bieżącą sesję na tym urządzeniu.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="danger-btn"
                  disabled={busy}
                  onClick={onLogout}
                >
                  <LogOut size={15} />
                  Wyloguj się
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
