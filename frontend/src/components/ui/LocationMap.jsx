import React from "react";
import { ExternalLink, MapPin } from "lucide-react";

/**
 * Reusable embedded map card for a given Polish city/district location.
 *
 * @param {{ location?: string }} props
 */
export function LocationMap({ location }) {
  const cleaned = (location || "").trim();

  if (!cleaned) {
    return (
      <div className="offerpage-card map-card">
        <div className="eyebrow prefsection-title">LOKALIZACJA NA MAPIE</div>
        <p className="detail-desc-empty">
          Brak podanej lokalizacji — nie można wyświetlić mapy.
        </p>
      </div>
    );
  }

  const query = encodeURIComponent(`${cleaned}, Polska`);
  const embedUrl = `https://maps.google.com/maps?q=${query}&t=&z=13&ie=UTF8&iwloc=&output=embed`;
  const externalUrl = `https://www.google.com/maps/search/?api=1&query=${query}`;

  return (
    <div className="offerpage-card map-card">
      <div className="eyebrow prefsection-title">LOKALIZACJA NA MAPIE</div>
      <div className="map-loc">
        <MapPin size={15} />
        <span>{cleaned}</span>
      </div>
      <div className="map-frame">
        <iframe
          title={`Mapa — ${cleaned}`}
          src={embedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
      <a
        className="link map-ext"
        href={externalUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        Otwórz w Mapach Google
        <ExternalLink size={14} />
      </a>
    </div>
  );
}
