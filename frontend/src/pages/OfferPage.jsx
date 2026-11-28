import React from "react";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  DoorOpen,
  Layers,
  Mail,
  MapPin,
  Maximize2,
  Pencil,
  Phone,
  Trash2,
  User,
} from "lucide-react";
import { OfferGallery } from "../components/ui/OfferGallery";
import { LocationMap } from "../components/ui/LocationMap";
import { FavoriteButton } from "../components/ui/FavoriteButton";
import { Button } from "../components/ui/Button";
import { cash, formatDate } from "../utils/format";

function formatFloor(floor) {
  if (floor == null) return "Nie podano";
  if (floor === 0) return "parter";
  if (floor < 0) return `poziom ${floor}`;
  return String(floor);
}

function formatRent(rent) {
  if (rent == null) return "Nie podano";
  return `${rent.toLocaleString("pl-PL")} zł/miesiąc`;
}

/**
 * Dedicated full page displaying a single offer with all its details.
 *
 * @param {{
 *   offer: object | null,
 *   loading: boolean,
 *   canManage: boolean,
 *   busy: boolean,
 *   onBack: () => void,
 *   onEdit: (o: object) => void,
 *   onDelete: (o: object) => void,
 * }} props
 */
export function OfferPage({
  offer: o,
  loading,
  canManage,
  isFavorite = false,
  onToggleFavorite,
  busy,
  onBack,
  onEdit,
  onDelete,
}) {
  if (loading) {
    return (
      <section className="offerpage">
        <p>Wczytywanie ogłoszenia…</p>
      </section>
    );
  }

  if (!o) {
    return (
      <section className="offerpage">
        <button type="button" className="backlink" onClick={onBack}>
          <ArrowLeft size={16} />
          Wróć do listy ogłoszeń
        </button>
        <div className="offerpage-empty">
          <div className="eyebrow">OGŁOSZENIE</div>
          <h1>Nie znaleziono tej oferty.</h1>
          <p>
            Ogłoszenie mogło zostać usunięte lub podany adres jest nieprawidłowy.
          </p>
          <Button type="button" variant="primary" onClick={onBack}>
            Przejdź do wszystkich ogłoszeń
          </Button>
        </div>
      </section>
    );
  }

  const pricePerM2 =
    o.area_m2 != null && Number(o.area_m2) > 0
      ? Math.round(o.price / Number(o.area_m2))
      : null;

  const extras = Array.isArray(o.extras) ? o.extras : [];
  const contactEmail = o.contact_email || o.author_email || "";
  const contactPhone = o.contact_phone || "";
  const contactName =
    o.contact_name ||
    (contactEmail ? contactEmail.split("@")[0] : "Ogłoszeniodawca");

  const addedDate = formatDate(o.created_at);

  return (
    <section className="offerpage">
      <div className="offerpage-top">
        <button type="button" className="backlink" onClick={onBack}>
          <ArrowLeft size={16} />
          Wróć do listy ogłoszeń
        </button>
        {onToggleFavorite && (
          <FavoriteButton
            variant="pill"
            active={isFavorite}
            onToggle={() => onToggleFavorite(o.id)}
          />
        )}
      </div>

      <div className="offerpage-header">
        <div className="eyebrow">MIESZKANIE NA SPRZEDAŻ</div>
        <h1>{o.name}</h1>
        <div className="offerpage-meta-row">
          <p className="offerpage-loc">
            <MapPin size={16} />
            {o.location || "Brak podanej lokalizacji"}
          </p>
          {addedDate && (
            <span className="offerpage-date">
              <Calendar size={15} />
              Dodano: {addedDate}
            </span>
          )}
        </div>
        <div className="offerpage-pricebar">
          <strong className="offerpage-price">{cash(o.price)}</strong>
          {pricePerM2 != null && (
            <span className="offerpage-ppm2">{cash(pricePerM2)} / m²</span>
          )}
          {o.rent != null && (
            <span className="offerpage-rent">
              + czynsz {formatRent(o.rent)}
            </span>
          )}
        </div>
      </div>

      <div className="offerpage-main">
        <OfferGallery
          images={o.images}
          alt={o.name}
          fallbackSeed={o.id - 1}
          badge={
            canManage ? (
              <span className="ownerbadge">Twoje ogłoszenie</span>
            ) : !o.images?.length ? (
              <span>Ilustracja</span>
            ) : null
          }
        />

        <div className="offerpage-content">
          <div className="offerpage-details">
            <div className="detail-specs">
              <div className="specbox">
                <Maximize2 size={18} />
                <div>
                  <small>Powierzchnia</small>
                  <strong>
                    {o.area_m2 != null ? `${o.area_m2} m²` : "Nie podano"}
                  </strong>
                </div>
              </div>
              <div className="specbox">
                <DoorOpen size={18} />
                <div>
                  <small>Liczba pokoi</small>
                  <strong>
                    {o.rooms != null ? `${o.rooms} pok.` : "Nie podano"}
                  </strong>
                </div>
              </div>
              <div className="specbox">
                <Layers size={18} />
                <div>
                  <small>Piętro</small>
                  <strong>
                    {o.floor != null
                      ? o.total_floors != null
                        ? `${formatFloor(o.floor)} / ${o.total_floors}`
                        : formatFloor(o.floor)
                      : "Nie podano"}
                  </strong>
                </div>
              </div>
            </div>

            <div className="offerpage-card">
              <div className="eyebrow prefsection-title">OPIS OGŁOSZENIA</div>
              <p className={o.description ? "detail-desc-text" : "detail-desc-empty"}>
                {o.description || "Autor nie dodał jeszcze opisu dla tego mieszkania."}
              </p>
            </div>

            <div className="offerpage-card">
              <div className="eyebrow prefsection-title">MIESZKANIE NA SPRZEDAŻ</div>
              <dl className="offerpage-table">
                <div>
                  <dt>Powierzchnia:</dt>
                  <dd>{o.area_m2 != null ? `${o.area_m2} m²` : "Nie podano"}</dd>
                </div>
                <div>
                  <dt>Liczba pokoi:</dt>
                  <dd>{o.rooms != null ? o.rooms : "Nie podano"}</dd>
                </div>
                <div>
                  <dt>Ogrzewanie:</dt>
                  <dd>{o.heating || "Nie podano"}</dd>
                </div>
                <div>
                  <dt>Piętro:</dt>
                  <dd>{formatFloor(o.floor)}</dd>
                </div>
                <div>
                  <dt>Liczba pięter:</dt>
                  <dd>{o.total_floors != null ? o.total_floors : "Nie podano"}</dd>
                </div>
                <div>
                  <dt>Czynsz:</dt>
                  <dd>{formatRent(o.rent)}</dd>
                </div>
                <div>
                  <dt>Stan wykończenia:</dt>
                  <dd>{o.finish_state || "Nie podano"}</dd>
                </div>
                <div>
                  <dt>Rynek:</dt>
                  <dd>{o.market || "Nie podano"}</dd>
                </div>
                <div>
                  <dt>Forma własności:</dt>
                  <dd>{o.ownership || "Nie podano"}</dd>
                </div>
                <div>
                  <dt>Dostępne od:</dt>
                  <dd>{o.available_from || "Nie podano"}</dd>
                </div>
                {addedDate && (
                  <div>
                    <dt>Data dodania:</dt>
                    <dd>{addedDate}</dd>
                  </div>
                )}
                <div>
                  <dt>Typ ogłoszeniodawcy:</dt>
                  <dd>{o.advertiser_type || "Nie podano"}</dd>
                </div>
                <div>
                  <dt>Informacje dodatkowe:</dt>
                  <dd>
                    {extras.length > 0 ? (
                      <ul className="extras-list">
                        {extras.map((item) => (
                          <li key={item}>
                            <CheckCircle2 size={16} />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      "Brak"
                    )}
                  </dd>
                </div>
              </dl>
            </div>

            {canManage && (
              <div className="offerpage-actions-inline">
                <Button
                  type="button"
                  variant="primary"
                  disabled={busy}
                  onClick={() => onEdit(o)}
                >
                  <Pencil size={15} />
                  Edytuj ogłoszenie
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="danger-btn"
                  disabled={busy}
                  onClick={() => {
                    if (confirm("Usunąć ofertę „" + o.name + "”?")) onDelete(o);
                  }}
                >
                  <Trash2 size={15} />
                  Usuń ogłoszenie
                </Button>
              </div>
            )}
          </div>

          <aside className="offerpage-contact-col">
            <div className="offerpage-card contact-card">
              <div className="eyebrow prefsection-title">
                OGŁOSZENIODAWCA I KONTAKT
              </div>
              <div className="contact-body">
                <div className="contact-person">
                  <span className="contact-avatar">
                    <User size={20} />
                  </span>
                  <div>
                    <strong>{contactName}</strong>
                    {o.advertiser_type && (
                      <small className="contact-role">{o.advertiser_type}</small>
                    )}
                  </div>
                </div>

                <div className="contact-links">
                  {contactPhone && (
                    <a
                      className="outline contact-btn"
                      href={`tel:${contactPhone.replace(/\s+/g, "")}`}
                    >
                      <Phone size={15} />
                      {contactPhone}
                    </a>
                  )}
                  {contactEmail && (
                    <a
                      className="outline contact-btn"
                      href={`mailto:${contactEmail}`}
                    >
                      <Mail size={15} />
                      {contactEmail}
                    </a>
                  )}
                  {!contactPhone && !contactEmail && (
                    <span className="detail-desc-empty">
                      Brak podanych danych kontaktowych.
                    </span>
                  )}
                </div>
              </div>
            </div>

            <LocationMap location={o.location} />
          </aside>
        </div>
      </div>
    </section>
  );
}
