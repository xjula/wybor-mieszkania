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
import { api } from "./utils/format";
import "./style.css";

const TABS = [
  ["offers", "Ogłoszenia"],
  ["ranking", "Ranking SAW"],
];

const emptyQuery = { location: "", max: "", minArea: "", floor: "", minRooms: "" };

function parseOfferIdFromPath(pathname) {
  const match = /^\/offers\/(\d+)\/?$/.exec(pathname || "");
  return match ? Number(match[1]) : null;
}

export default function App() {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Page route: null = home list, number = /offers/:id
  const [routeOfferId, setRouteOfferId] = useState(() =>
    parseOfferIdFromPath(window.location.pathname),
  );

  // Tabs
  const [tab, setTab] = useState("offers");

  // Search / filter query
  const [query, setQuery] = useState(emptyQuery);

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

  const activeOffer =
    routeOfferId != null
      ? state?.offers?.find((o) => o.id === routeOfferId) ?? null
      : null;

  // ─── Navigation ─────────────────────────────────────────────────────────────

  function navigateToOffer(id) {
    const nextPath = `/offers/${id}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({ offerId: id }, "", nextPath);
    }
    setRouteOfferId(id);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function navigateHome({ scrollToResults = false } = {}) {
    if (window.location.pathname !== "/") {
      window.history.pushState({}, "", "/");
    }
    setRouteOfferId(null);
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
      setRouteOfferId(parseOfferIdFromPath(window.location.pathname));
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
    setOffer({
      ...blankOffer,
      contact_email: currentUser?.email || "",
    });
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
        setOffer({
          ...blankOffer,
          contact_email: nextState?.user?.email || email,
        });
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
    });
  }

  async function handleDeleteOffer(o) {
    run(async () => {
      await api("offers/" + o.id, "DELETE");
      await load();
      if (routeOfferId === o.id) {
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
      if (routeOfferId != null && editId === routeOfferId) {
        return;
      }
      setQuery(emptyQuery);
      setTab("offers");
      if (routeOfferId != null && saved?.id) {
        navigateToOffer(saved.id);
      } else {
        resultsRef.current?.scrollIntoView();
      }
    });
  }

  async function handleSavePreferences(e) {
    e.preventDefault();
    run(async () => {
      await api("preferences", "PUT", {
        budget: Number(pref.budget),
        min_area: pref.min_area !== "" ? Number(pref.min_area) : null,
        min_rooms: pref.min_rooms !== "" ? Number(pref.min_rooms) : null,
        preferred_location: (pref.preferred_location || "").trim(),
        exclude_ground: Boolean(pref.exclude_ground),
        price_weight: Number(pref.price_weight),
        area_weight: Number(pref.area_weight),
        rooms_weight: Number(pref.rooms_weight),
        floor_weight: Number(pref.floor_weight),
        floor_pref: pref.floor_pref,
      });
      await load();
      setModal("");
      setTab("ranking");
      if (routeOfferId != null) {
        navigateHome({ scrollToResults: true });
      } else {
        resultsRef.current?.scrollIntoView();
      }
    });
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
        onAddOffer={openAddOffer}
        onPreferences={openPreferences}
        onLogin={() => openAuth("login")}
        onLogout={handleLogout}
        canPreferences={!!state}
        busy={busy}
      />

      <main>
        {routeOfferId != null ? (
          <OfferPage
            offer={activeOffer}
            loading={!state && !error}
            canManage={Boolean(
              currentUser && activeOffer && activeOffer.user_id === currentUser.id,
            )}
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
                  <div className="eyebrow">TWOJA LISTA</div>
                  <h2>
                    {tab === "offers"
                      ? "Mieszkania na sprzedaż"
                      : "Ranking dopasowania"}
                  </h2>
                </div>
                <TabSwitch tabs={TABS} active={tab} onChange={setTab} />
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
                  offers={state.offers}
                  currentUser={currentUser}
                  query={query}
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
                  onChangePreferences={openPreferences}
                  onSelect={(o) => navigateToOffer(o.id)}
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
