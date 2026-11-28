"""SAW: twarde wymagania filtrują oferty przed wyznaczeniem skali każdego kryterium."""

import unicodedata


def _fold(text):
    text = str(text or "").lower().replace("ł", "l")
    return "".join(
        ch for ch in unicodedata.normalize("NFD", text)
        if unicodedata.category(ch) != "Mn"
    )


def _format_cash(value):
    return f"{int(round(value)):,}".replace(",", " ") + " zł"


def evaluate(offers, prefs):
    """Ocenia oferty metodą SAW na podstawie twardych filtrów i wag preferencji.

    Nie modyfikuje wejściowych słowników ofert.
    """
    budget = prefs["budget"]
    min_area = prefs.get("min_area")
    min_rooms = prefs.get("min_rooms")
    preferred_location = (prefs.get("preferred_location") or "").strip()
    exclude_ground = bool(prefs.get("exclude_ground", False))
    floor_pref = prefs.get("floor_pref", "low")

    raw_weights = {
        "price": prefs.get("price_weight", 40),
        "area": prefs.get("area_weight", 30),
        "rooms": prefs.get("rooms_weight", 20),
        "floor": prefs.get("floor_weight", 10),
    }

    if budget <= 0:
        raise ValueError("Nieprawidłowy budżet.")
    if floor_pref not in ("low", "high"):
        raise ValueError("Nieprawidłowa preferencja piętra.")
    if any(not 0 <= w <= 100 for w in raw_weights.values()) or sum(raw_weights.values()) <= 0:
        raise ValueError("Nieprawidłowe wagi kryteriów.")

    total_w = sum(raw_weights.values())
    weights_pct = {k: round(v * 100 / total_w, 1) for k, v in raw_weights.items()}

    eligible, excluded = [], []
    folded_loc = _fold(preferred_location)

    for offer in offers:
        if offer.get("status", "active") != "active":
            continue
        if offer["price"] <= 0:
            raise ValueError("Nieprawidłowe dane oferty.")

        reasons = []
        excess = None

        if offer["price"] > budget:
            excess = offer["price"] - budget
            reasons.append(f"ponad budżet o {_format_cash(excess)}")

        area = offer.get("area_m2")
        if min_area is not None:
            if area is None:
                reasons.append(f"brak powierzchni (wymagane min. {min_area:g} m²)")
            elif float(area) < float(min_area):
                reasons.append(f"za mała powierzchnia ({float(area):g} m² < {float(min_area):g} m²)")

        rooms = offer.get("rooms")
        if min_rooms is not None:
            if rooms is None:
                reasons.append(f"brak liczby pokoi (wymagane min. {min_rooms})")
            elif rooms < min_rooms:
                reasons.append(f"za mało pokoi ({rooms} < {min_rooms})")

        if folded_loc:
            offer_loc = offer.get("location") or ""
            if folded_loc not in _fold(offer_loc):
                reasons.append(f"inna lokalizacja ({offer_loc or 'brak'})")

        floor = offer.get("floor")
        if exclude_ground and floor is not None and floor <= 0:
            reasons.append("parter lub niższe piętro")

        if reasons:
            entry = {**offer, "reasons": reasons}
            if excess is not None:
                entry["excess"] = excess
            excluded.append(entry)
        else:
            eligible.append(offer)

    if not eligible:
        return {"ranked": [], "excluded": excluded, "weights_pct": weights_pct}

    def scale(key, higher_is_better):
        values = [float(o[key]) for o in eligible if o.get(key) is not None]
        if not values:
            return lambda _x: 1.0
        lo, hi = min(values), max(values)

        def _norm(x):
            if x is None:
                return 0.0
            val = float(x)
            if hi == lo:
                return 1.0
            return (val - lo) / (hi - lo) if higher_is_better else (hi - val) / (hi - lo)

        return _norm

    norm_price = scale("price", higher_is_better=False)
    norm_area = scale("area_m2", higher_is_better=True)
    norm_rooms = scale("rooms", higher_is_better=True)
    norm_floor = scale("floor", higher_is_better=(floor_pref == "high"))

    ranked = []
    for offer in eligible:
        scores = {
            "price": norm_price(offer.get("price")),
            "area": norm_area(offer.get("area_m2")),
            "rooms": norm_rooms(offer.get("rooms")),
            "floor": norm_floor(offer.get("floor")),
        }
        score = sum(raw_weights[k] * scores[k] for k in raw_weights) / total_w
        ranked.append({**offer, "scores": scores, "score": score})

    ranked.sort(key=lambda o: (-o["score"], o["id"]))
    for i, offer in enumerate(ranked):
        tied = i and abs(offer["score"] - ranked[i - 1]["score"]) < 1e-12
        offer["place"] = ranked[i - 1]["place"] if tied else i + 1

    return {"ranked": ranked, "excluded": excluded, "weights_pct": weights_pct}
