import React, { useState } from "react";
import { ImagePlus, Plus, X } from "lucide-react";
import { Button } from "../ui/Button";

export const HEATING_OPTIONS = [
  "miejskie",
  "gazowe",
  "elektryczne",
  "kotłownia",
  "pompa ciepła",
  "inne",
];

export const FINISH_OPTIONS = [
  "do zamieszkania",
  "do wykończenia",
  "do remontu",
];

export const MARKET_OPTIONS = ["wtórny", "pierwotny"];

export const OWNERSHIP_OPTIONS = [
  "pełna własność",
  "spółdzielcze własnościowe",
  "udział",
  "inne",
];

export const ADVERTISER_OPTIONS = [
  "prywatny",
  "biuro nieruchomości",
  "deweloper",
];

export const EXTRAS_OPTIONS = [
  "piwnica",
  "winda",
  "balkon",
  "taras",
  "ogródek",
  "garaż / miejsce parkingowe",
  "klimatyzacja",
  "oddzielna kuchnia",
  "pomieszczenie użytkowe",
  "dwupoziomowe",
];

export const blankOffer = {
  name: "",
  location: "",
  price: "",
  area_m2: "",
  floor: "",
  total_floors: "",
  rooms: "",
  heating: "",
  rent: "",
  finish_state: "",
  market: "",
  ownership: "",
  available_from: "",
  advertiser_type: "",
  contact_name: "",
  contact_phone: "",
  contact_email: "",
  extras: [],
  description: "",
  images: [],
};

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Nie udało się odczytać pliku."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Nieprawidłowy plik graficzny."));
      img.onload = () => {
        const maxSide = 1200;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Form for adding or editing an offer. Controlled via `value` / `onChange`.
 *
 * @param {{ value: object, onChange: (v: object) => void, onSubmit: (e) => void, busy: boolean }} props
 */
export function OfferForm({ value = blankOffer, onChange, onSubmit, busy }) {
  const [urlDraft, setUrlDraft] = useState("");
  const [imgError, setImgError] = useState("");
  const images = Array.isArray(value.images) ? value.images : [];
  const extras = Array.isArray(value.extras) ? value.extras : [];

  const setField = (key) => (e) => onChange({ ...value, [key]: e.target.value });

  function toggleExtra(item) {
    const next = extras.includes(item)
      ? extras.filter((x) => x !== item)
      : [...extras, item];
    onChange({ ...value, extras: next });
  }

  async function handleFiles(e) {
    setImgError("");
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    const remaining = Math.max(0, 15 - images.length);
    if (remaining === 0) {
      setImgError("Możesz dodać maksymalnie 15 zdjęć.");
      return;
    }
    try {
      const added = await Promise.all(files.slice(0, remaining).map(compressImage));
      onChange({ ...value, images: [...images, ...added] });
    } catch (err) {
      setImgError(err.message);
    }
  }

  function handleAddUrl() {
    setImgError("");
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
      setImgError("Link do zdjęcia musi zaczynać się od http:// lub https://");
      return;
    }
    if (images.length >= 15) {
      setImgError("Możesz dodać maksymalnie 15 zdjęć.");
      return;
    }
    onChange({ ...value, images: [...images, trimmed] });
    setUrlDraft("");
  }

  function removeImage(idx) {
    onChange({ ...value, images: images.filter((_, i) => i !== idx) });
  }

  return (
    <form onSubmit={onSubmit} className="prefsform">
      <section className="prefsection">
        <div className="eyebrow prefsection-title">PODSTAWOWE INFORMACJE</div>

        <label>
          Tytuł ogłoszenia
          <input
            required
            type="text"
            maxLength={80}
            value={value.name ?? ""}
            onChange={setField("name")}
          />
        </label>

        <label>
          Lokalizacja (miasto lub dzielnica)
          <input
            type="text"
            maxLength={120}
            value={value.location ?? ""}
            onChange={setField("location")}
          />
        </label>

        <div className="prefgrid">
          <label>
            Cena (zł)
            <input
              required
              type="number"
              min={1}
              max={9999999999}
              value={value.price ?? ""}
              onChange={setField("price")}
            />
          </label>
          <label>
            Czynsz (zł/miesiąc)
            <input
              type="number"
              min={0}
              max={1000000}
              placeholder="np. 1300"
              value={value.rent ?? ""}
              onChange={setField("rent")}
            />
          </label>
        </div>

        <div className="prefgrid">
          <label>
            Powierzchnia (m²)
            <input
              type="number"
              min={1}
              max={9999}
              step="0.01"
              placeholder="np. 60.6"
              value={value.area_m2 ?? ""}
              onChange={setField("area_m2")}
            />
          </label>
          <label>
            Liczba pokoi
            <input
              type="number"
              min={1}
              max={20}
              placeholder="np. 3"
              value={value.rooms ?? ""}
              onChange={setField("rooms")}
            />
          </label>
        </div>

        <div className="prefgrid">
          <label>
            Piętro
            <input
              type="number"
              min={-2}
              max={200}
              placeholder="0 = parter"
              value={value.floor ?? ""}
              onChange={setField("floor")}
            />
          </label>
          <label>
            Liczba pięter w budynku
            <input
              type="number"
              min={1}
              max={200}
              placeholder="np. 12"
              value={value.total_floors ?? ""}
              onChange={setField("total_floors")}
            />
          </label>
        </div>
      </section>

      <section className="prefsection">
        <div className="eyebrow prefsection-title">SZCZEGÓŁY MIESZKANIA</div>

        <div className="prefgrid">
          <label>
            Ogrzewanie
            <select value={value.heating ?? ""} onChange={setField("heating")}>
              <option value="">— Wybierz —</option>
              {HEATING_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
          <label>
            Stan wykończenia
            <select
              value={value.finish_state ?? ""}
              onChange={setField("finish_state")}
            >
              <option value="">— Wybierz —</option>
              {FINISH_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="prefgrid">
          <label>
            Rynek
            <select value={value.market ?? ""} onChange={setField("market")}>
              <option value="">— Wybierz —</option>
              {MARKET_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
          <label>
            Forma własności
            <select
              value={value.ownership ?? ""}
              onChange={setField("ownership")}
            >
              <option value="">— Wybierz —</option>
              {OWNERSHIP_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="prefgrid">
          <label>
            Dostępne od
            <input
              type="date"
              value={value.available_from ?? ""}
              onChange={setField("available_from")}
            />
          </label>
          <label>
            Typ ogłoszeniodawcy
            <select
              value={value.advertiser_type ?? ""}
              onChange={setField("advertiser_type")}
            >
              <option value="">— Wybierz —</option>
              {ADVERTISER_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="prefsection">
        <div className="eyebrow prefsection-title">KONTAKT DO OGŁOSZENIODAWCY</div>

        <label>
          Imię i nazwisko lub nazwa biura
          <input
            type="text"
            maxLength={120}
            placeholder="np. Anna Kowalska"
            value={value.contact_name ?? ""}
            onChange={setField("contact_name")}
          />
        </label>

        <div className="prefgrid">
          <label>
            Telefon
            <input
              type="tel"
              maxLength={32}
              placeholder="np. +48 501 234 567"
              value={value.contact_phone ?? ""}
              onChange={setField("contact_phone")}
            />
          </label>
          <label>
            Email kontaktowy
            <input
              type="email"
              maxLength={120}
              placeholder="np. anna@example.com"
              value={value.contact_email ?? ""}
              onChange={setField("contact_email")}
            />
          </label>
        </div>
      </section>

      <section className="prefsection">
        <div className="eyebrow prefsection-title">INFORMACJE DODATKOWE</div>
        <div className="extras-picker">
          {EXTRAS_OPTIONS.map((item) => (
            <label key={item} className="checkboxrow">
              <input
                type="checkbox"
                checked={extras.includes(item)}
                onChange={() => toggleExtra(item)}
              />
              <span>{item}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="prefsection">
        <div className="eyebrow prefsection-title">OPIS I ZDJĘCIA</div>

        <label>
          Opis ogłoszenia (opcjonalnie)
          <textarea
            rows={4}
            maxLength={2000}
            placeholder="Dodatkowe informacje: stan mieszkania, okolica, komunikacja..."
            value={value.description ?? ""}
            onChange={setField("description")}
          />
        </label>

        <div className="imagepicker">
          <span className="imagepicker-label">
            Zdjęcia mieszkania ({images.length}/15)
          </span>

          <label className="uploadbox">
            <ImagePlus size={16} />
            <span>Dodaj zdjęcia z dysku</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFiles}
            />
          </label>

          <div className="urlrow">
            <input
              type="url"
              placeholder="Lub wklej link do zdjęcia (https://...)"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
            />
            <button
              type="button"
              className="outline urladd"
              onClick={handleAddUrl}
            >
              <Plus size={15} />
              Dodaj
            </button>
          </div>

          {imgError && <p role="alert">{imgError}</p>}

          {images.length > 0 && (
            <div className="formthumbs">
              {images.map((src, i) => (
                <div key={i} className="formthumb">
                  <img src={src} alt={`Zdjęcie ${i + 1}`} />
                  <button
                    type="button"
                    aria-label={`Usuń zdjęcie ${i + 1}`}
                    onClick={() => removeImage(i)}
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <Button variant="primary" className="prefsubmit" disabled={busy}>
        Zapisz ogłoszenie
      </Button>
    </form>
  );
}
