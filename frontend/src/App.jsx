import React, { useEffect, useRef, useState } from "react";
import { Header } from "./components/layout/Header";
import { Footer } from "./components/layout/Footer";
import { SearchBar } from "./components/search/SearchBar";
import { OfferList } from "./components/offers/OfferList";
import { blankOffer, OfferForm } from "./components/offers/OfferForm";
import { RankingList } from "./components/ranking/RankingList";
import {
  defaultPreferences,
  PreferencesForm,
} from "./components/ranking/PreferencesForm";
import { AuthForm } from "./components/auth/AuthForm";
import { Modal } from "./components/ui/Modal";
import { TabSwitch } from "./components/ui/TabSwitch";
import { OfferPage } from "./pages/OfferPage";
import { ProfilePage } from "./pages/ProfilePage";
import { api } from "./utils/format";
import "./style.css";

const GUEST_FAVS_KEY = "tm_favorites";
const emptyQuery = { location: "", max: "", minArea: "", floor: "", minRooms: "" };

function loadGuestFavorites() {
  try {
    const raw = window.localStorage.getItem(GUEST_FAVS_KEY);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.filter((id) => Number.isInteger(id)) : [];
  } catch {
    return [];
  }
}

function parseRoute(pathname) {
  if (/^\/profile\/?$/.test(pathname || "")) {
    return { type: "profile", id: null };
  }
  const match = /^\/offers\/(\d+)\/?$/.exec(pathname || "");
  if (match) {
    return { type: "offer", id: Number(match[1]) };
  }
  return { type: "home", id: null };
}

export default function App() {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Page route: home | offer | profile
  const [route, setRoute] = useState(() => parseRoute(window.location.pathname));

  // Tabs on home page
  const [tab, setTab] = useState("offers");

  // Search / filter / sort
  const [query, setQuery] = useState(emptyQuery);
  const [sortBy, setSortBy] = useState("date_desc");
  const [guestFavorites, setGuestFavorites] = useState(loadGuestFavorites);

  // Modal state: "" | "offer" | "prefs" | "auth"
  const [modal, setModal] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [authHint, setAuthHint] = useState("");
  const [openOfferAfterAuth, setOpenOfferAfterAuth] = useState(false);

  const [editId, setEditId] = useState(null);
  const [offer, setOffer] = useState(blankOffer);
  const [pref, setPref] = useState(defaultPreferences);

  const resultsRef = useRef(null);
  const currentUser = state?.user ?? null;

  const publicOffers = (state?.offers || []).filter(
    (o) => (o.status || "active") === "active",
  );

  const favoriteIds = currentUser
    ? (state?.favorites || []).filter((id) =>
        publicOffers.some((o) => o.id === id),
      )
    : guestFavorites.filter((id) => publicOffers.some((o) => o.id === id));

  const tabs = [
    ["offers", "Ogłoszenia"],
    ["ranking", "Ranking SAW"],
    [
      "favorites",
      favoriteIds.length ? `Polubione (${favoriteIds.length})` : "Polubione",
    ],
  ];

  const favoriteOffers = publicOffers.filter((o) => favoriteIds.includes(o.id));

  const activeOffer =
    route.type === "offer"
      ? state?.offers?.find((o) => o.id === route.id) ?? null
      : null;

  // ─── Navigation ─────────────────────────────────────────────────────────────

  function navigateToOffer(id) {
    const nextPath = `/offers/${id}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({ offerId: id }, "", nextPath);
    }
    setRoute({ type: "offer", id });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function navigateToProfile() {
    if (window.location.pathname !== "/profile") {
      window.history.pushState({ profile: true }, "", "/profile");
    }
    setRoute({ type: "profile", id: null });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function navigateHome({ scrollToResults = false } = {}) {
    if (window.location.pathname !== "/") {
      window.history.pushState({}, "", "/");
    }
    setRoute({ type: "home", id: null });
    if (scrollToResults) {
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  useEffect(() => {
    function handlePopState() {
      setRoute(parseRoute(window.location.pathname));
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // ─── API helpers ────────────────────────────────────────────────────────────

  async function run(fn) {
    setError("");
    setBusy(true);
    try {
      return await fn();
    } catch (e) {
      setError(e.message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function load() {
    return run(async () => {
      const data = await api("state");
      setState(data);
      return data;
    });
  }

  useEffect(() => {
    load();
  }, []);

  // ─── Handlers ───────────────────────────────────────────────────────────────

  function openAuth(mode = "login", hint = "", afterOffer = false) {
    setError("");
    setAuthMode(mode);
    setAuthHint(hint);
    setOpenOfferAfterAuth(afterOffer);
    setModal("auth");
  }

  function prefilledBlankOffer(user) {
    return {
      ...blankOffer,
      contact_name: user?.display_name || "",
      contact_phone: user?.phone || "",
      contact_email: user?.email || "",
    };
  }

  function openAddOffer() {
    if (!currentUser) {
      openAuth(
        "login",
        "Zaloguj się lub załóż konto, aby dodać ogłoszenie.",
        true,
      );
      return;
    }
    setError("");
    setEditId(null);
    setOffer(prefilledBlankOffer(currentUser));
    setModal("offer");
  }

  function openEditOffer(o) {
    if (!currentUser) {
      openAuth("login", "Zaloguj się, aby edytować ogłoszenie.");
      return;
    }
    setError("");
    setEditId(o.id);
    setOffer({
      name: o.name,
      location: o.location || "",
      price: o.price,
      area_m2: o.area_m2 ?? "",
      floor: o.floor ?? "",
      total_floors: o.total_floors ?? "",
      rooms: o.rooms ?? "",
      heating: o.heating || "",
      rent: o.rent ?? "",
      finish_state: o.finish_state || "",
      market: o.market || "",
      ownership: o.ownership || "",
      available_from: o.available_from || "",
      advertiser_type: o.advertiser_type || "",
      contact_name: o.contact_name || "",
      contact_phone: o.contact_phone || "",
      contact_email: o.contact_email || o.author_email || "",
      extras: Array.isArray(o.extras) ? o.extras : [],
      description: o.description || "",
      images: Array.isArray(o.images) ? o.images : [],
    });
    setModal("offer");
  }

  function openPreferences() {
    if (!state) return;
    setError("");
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
    setModal("prefs");
  }

  function closeModal() {
    if (!busy) {
      setModal("");
      setError("");
      setAuthHint("");
      setOpenOfferAfterAuth(false);
    }
  }

  function handleSearch(q) {
    setQuery(q);
    setTab("offers");
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleAuthSubmit({ mode, email, password }) {
    run(async () => {
      await api(mode === "register" ? "auth/register" : "auth/login", "POST", {
        email,
        password,
      });
      const nextState = await load();
      const shouldOpenOffer = openOfferAfterAuth;
      setAuthHint("");
      setOpenOfferAfterAuth(false);
      if (shouldOpenOffer) {
        setEditId(null);
        setOffer(prefilledBlankOffer(nextState?.user || { email }));
        setModal("offer");
      } else {
        setModal("");
      }
    });
  }

  async function handleLogout() {
    run(async () => {
      await api("auth/logout", "POST");
      await load();
      if (route.type === "profile") {
        navigateHome();
      }
    });
  }

  async function handleUpdateProfile(payload) {
    const res = await run(async () => {
      await api("auth/profile", "PUT", payload);
      await load();
      return true;
    });
    return Boolean(res);
  }

  async function handleChangePassword(payload) {
    setBusy(true);
    try {
      await api("auth/password", "PUT", payload);
      return "";
    } catch (e) {
      return e.message;
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleOfferStatus(offerId, status) {
    run(async () => {
      await api(`offers/${offerId}/status`, "PATCH", { status });
      await load();
    });
  }

  async function handleToggleFavorite(offerId) {
    const isFav = favoriteIds.includes(offerId);
    if (!currentUser) {
      const next = isFav
        ? guestFavorites.filter((id) => id !== offerId)
        : [offerId, ...guestFavorites.filter((id) => id !== offerId)];
      setGuestFavorites(next);
      try {
        window.localStorage.setItem(GUEST_FAVS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return;
    }

    const optimistic = isFav
      ? favoriteIds.filter((id) => id !== offerId)
      : [offerId, ...favoriteIds];
    setState((prev) => (prev ? { ...prev, favorites: optimistic } : prev));

    try {
      const res = await api(
        `offers/${offerId}/favorite`,
        isFav ? "DELETE" : "POST",
      );
      setState((prev) =>
        prev ? { ...prev, favorites: res.favorites || [] } : prev,
      );
    } catch (e) {
      setState((prev) => (prev ? { ...prev, favorites: favoriteIds } : prev));
      setError(e.message);
    }
  }

  async function handleDeleteOffer(o) {
    run(async () => {
      await api("offers/" + o.id, "DELETE");
      await load();
      if (route.type === "offer" && route.id === o.id) {
        navigateHome();
      }
    });
  }

  async function handleSaveOffer(e) {
    e.preventDefault();
    run(async () => {
      const saved = await api(
        editId === null ? "offers" : "offers/" + editId,
        editId === null ? "POST" : "PUT",
        {
          name: offer.name.trim(),
          location: offer.location.trim(),
          price: Number(offer.price),
          area_m2: offer.area_m2 !== "" ? Number(offer.area_m2) : null,
          floor: offer.floor !== "" ? Number(offer.floor) : null,
          total_floors:
            offer.total_floors !== "" ? Number(offer.total_floors) : null,
          rooms: offer.rooms !== "" ? Number(offer.rooms) : null,
          heating: (offer.heating || "").trim(),
          rent: offer.rent !== "" ? Number(offer.rent) : null,
          finish_state: (offer.finish_state || "").trim(),
          market: (offer.market || "").trim(),
          ownership: (offer.ownership || "").trim(),
          available_from: (offer.available_from || "").trim(),
          advertiser_type: (offer.advertiser_type || "").trim(),
          contact_name: (offer.contact_name || "").trim(),
          contact_phone: (offer.contact_phone || "").trim(),
          contact_email: (offer.contact_email || "").trim(),
          extras: Array.isArray(offer.extras) ? offer.extras : [],
          description: (offer.description || "").trim(),
          images: Array.isArray(offer.images) ? offer.images : [],
        },
      );
      await load();
      setModal("");
      if (route.type === "profile") return;
      if (route.type === "offer" && editId === route.id) return;
      setQuery(emptyQuery);
      setTab("offers");
      if (route.type === "offer" && saved?.id) {
        navigateToOffer(saved.id);
      } else {
        resultsRef.current?.scrollIntoView();
      }
    });
  }

  async function persistPreferences(values) {
    const ok = await run(async () => {
      await api("preferences", "PUT", {
        budget: Number(values.budget),
        min_area: values.min_area !== "" ? Number(values.min_area) : null,
        min_rooms: values.min_rooms !== "" ? Number(values.min_rooms) : null,
        preferred_location: (values.preferred_location || "").trim(),
        exclude_ground: Boolean(values.exclude_ground),
        price_weight: Number(values.price_weight),
        area_weight: Number(values.area_weight),
        rooms_weight: Number(values.rooms_weight),
        floor_weight: Number(values.floor_weight),
        floor_pref: values.floor_pref,
      });
      await load();
      return true;
    });
    return Boolean(ok);
  }

  async function handleSavePreferences(e) {
    e.preventDefault();
    const ok = await persistPreferences(pref);
    if (!ok) return;
    setModal("");
    setTab("ranking");
    if (route.type !== "home") {
      navigateHome({ scrollToResults: true });
    } else {
      resultsRef.current?.scrollIntoView();
    }
  }

  function modalTitle() {
    if (modal === "prefs") return "Profil preferencji";
    if (modal === "auth")
      return authMode === "register" ? "Załóż konto" : "Zaloguj się";
    return editId === null ? "Dodaj ogłoszenie" : "Edytuj ogłoszenie";
  }

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      <Header
        user={currentUser}
        onHome={() => navigateHome()}
        onProfile={navigateToProfile}
        onAddOffer={openAddOffer}
        onLogin={() => openAuth("login")}
        onLogout={handleLogout}
        busy={busy}
      />

      <main>
        {route.type === "profile" ? (
          <ProfilePage
            user={currentUser}
            state={state}
            favoriteIds={favoriteIds}
            busy={busy}
            onLogin={() => openAuth("login")}
            onLogout={handleLogout}
            onAddOffer={openAddOffer}
            onSelectOffer={(o) => navigateToOffer(o.id)}
            onEditOffer={openEditOffer}
            onDeleteOffer={handleDeleteOffer}
            onToggleOfferStatus={handleToggleOfferStatus}
            onToggleFavorite={handleToggleFavorite}
            onSavePreferences={persistPreferences}
            onUpdateProfile={handleUpdateProfile}
            onChangePassword={handleChangePassword}
          />
        ) : route.type === "offer" ? (
          <OfferPage
            offer={activeOffer}
            loading={!state && !error}
            canManage={Boolean(
              currentUser && activeOffer && activeOffer.user_id === currentUser.id,
            )}
            isFavorite={Boolean(
              activeOffer && favoriteIds.includes(activeOffer.id),
            )}
            onToggleFavorite={handleToggleFavorite}
            busy={busy}
            onBack={() => navigateHome()}
            onEdit={openEditOffer}
            onDelete={handleDeleteOffer}
          />
        ) : (
          <>
            <SearchBar onSearch={handleSearch} />

            <section className="list" ref={resultsRef}>
              <div className="sectionhead">
                <div>
                  <h2>
                    {tab === "offers"
                      ? "Mieszkania na sprzedaż"
                      : tab === "ranking"
                        ? "Ranking dopasowania"
                        : "Polubione oferty"}
                  </h2>
                </div>
                <TabSwitch tabs={tabs} active={tab} onChange={setTab} />
              </div>

              {!modal && error && (
                <p role="alert">
                  {error}{" "}
                  <button onClick={() => run(load)}>Spróbuj ponownie</button>
                </p>
              )}
              {!state && !error && <p>Wczytywanie ofert…</p>}

              {state && tab === "offers" && (
                <OfferList
                  offers={publicOffers}
                  currentUser={currentUser}
                  favoriteIds={favoriteIds}
                  onToggleFavorite={handleToggleFavorite}
                  query={query}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  busy={busy}
                  onSelect={(o) => navigateToOffer(o.id)}
                  onEdit={openEditOffer}
                  onDelete={handleDeleteOffer}
                  onClearQuery={() => setQuery(emptyQuery)}
                />
              )}

              {state && tab === "ranking" && (
                <RankingList
                  state={state}
                  favoriteIds={favoriteIds}
                  onToggleFavorite={handleToggleFavorite}
                  onChangePreferences={openPreferences}
                  onSelect={(o) => navigateToOffer(o.id)}
                />
              )}

              {state && tab === "favorites" && (
                <OfferList
                  offers={favoriteOffers}
                  currentUser={currentUser}
                  favoriteIds={favoriteIds}
                  onToggleFavorite={handleToggleFavorite}
                  query={query}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  emptyMessage="Nie masz jeszcze polubionych ofert. Kliknij serduszko na dowolnym ogłoszeniu, aby dodać je tutaj."
                  busy={busy}
                  onSelect={(o) => navigateToOffer(o.id)}
                  onEdit={openEditOffer}
                  onDelete={handleDeleteOffer}
                  onClearQuery={() => setQuery(emptyQuery)}
                />
              )}
            </section>
          </>
        )}
      </main>

      <Footer />

      {modal && (
        <Modal close={closeModal} title={modalTitle()}>
          {error && <p role="alert">{error}</p>}

          {modal === "prefs" && (
            <PreferencesForm
              value={pref}
              onChange={setPref}
              onSubmit={handleSavePreferences}
              busy={busy}
            />
          )}

          {modal === "offer" && (
            <OfferForm
              value={offer}
              onChange={setOffer}
              onSubmit={handleSaveOffer}
              busy={busy}
            />
          )}

          {modal === "auth" && (
            <AuthForm
              mode={authMode}
              onModeChange={(next) => {
                setError("");
                setAuthMode(next);
              }}
              hint={authHint}
              busy={busy}
              onSubmit={handleAuthSubmit}
            />
          )}
        </Modal>
      )}
    </>
  );
}
