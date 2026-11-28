from contextlib import asynccontextmanager
import re
from typing import Literal
from fastapi import Depends, FastAPI, HTTPException, Request, Response
from pydantic import BaseModel, Field, ConfigDict, field_validator, model_validator
from .auth import (
    SESSION_COOKIE,
    SESSION_TTL_DAYS,
    hash_password,
    hash_token,
    new_session,
    verify_password,
)
from .ranking import evaluate
from .store import DuplicateEmailError, PostgresStore

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class AuthCredentials(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: str = Field(min_length=3, max_length=120)
    password: str = Field(min_length=6, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not _EMAIL_RE.match(cleaned):
            raise ValueError("Podaj poprawny adres email.")
        return cleaned


class ProfileUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    display_name: str = Field(default="", max_length=120)
    phone: str = Field(default="", max_length=32)


class PasswordChange(BaseModel):
    model_config = ConfigDict(extra="forbid")
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=6, max_length=128)


class OfferStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Literal["active", "closed"]


class Offer(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid", strict=False)
    name: str = Field(min_length=1, max_length=80)
    price: int = Field(ge=1, le=9_999_999_999)
    location: str = Field(default="", max_length=120)
    minutes: int = Field(default=0, ge=0, le=1440)
    area_m2: float | None = Field(default=None, gt=0)
    floor: int | None = Field(default=None, ge=-2, le=200)
    total_floors: int | None = Field(default=None, ge=1, le=200)
    rooms: int | None = Field(default=None, ge=1, le=20)
    heating: str = Field(default="", max_length=60)
    rent: int | None = Field(default=None, ge=0, le=1_000_000)
    finish_state: str = Field(default="", max_length=60)
    market: str = Field(default="", max_length=40)
    ownership: str = Field(default="", max_length=60)
    available_from: str = Field(default="", max_length=20)
    advertiser_type: str = Field(default="", max_length=60)
    contact_name: str = Field(default="", max_length=120)
    contact_phone: str = Field(default="", max_length=32)
    contact_email: str = Field(default="", max_length=120)
    extras: list[str] = Field(default_factory=list, max_length=20)
    description: str = Field(default="", max_length=2000)
    images: list[str] = Field(default_factory=list, max_length=15)

    @field_validator("extras")
    @classmethod
    def clean_extras(cls, items: list[str]) -> list[str]:
        return [s.strip()[:60] for s in items if isinstance(s, str) and s.strip()]

    @field_validator("images")
    @classmethod
    def validate_images(cls, items: list[str]) -> list[str]:
        cleaned = []
        for item in items:
            src = item.strip()
            if not src:
                continue
            if len(src) > 1_500_000:
                raise ValueError("Jedno ze zdjęć jest zbyt duże.")
            if not (
                src.startswith("https://")
                or src.startswith("http://")
                or src.startswith("data:image/")
                or src.startswith("/offers/")
            ):
                raise ValueError("Nieprawidłowy format zdjęcia.")
            cleaned.append(src)
        return cleaned


class Preferences(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid", strict=False)
    budget: int = Field(ge=1, le=9_999_999_999)
    min_area: float | None = Field(default=None, gt=0, le=9999)
    min_rooms: int | None = Field(default=None, ge=1, le=20)
    preferred_location: str = Field(default="", max_length=120)
    exclude_ground: bool = Field(default=False)
    price_weight: int = Field(default=40, ge=0, le=100)
    area_weight: int = Field(default=30, ge=0, le=100)
    rooms_weight: int = Field(default=20, ge=0, le=100)
    floor_weight: int = Field(default=10, ge=0, le=100)
    floor_pref: Literal["low", "high"] = Field(default="low")

    @model_validator(mode="after")
    def check_weights_positive(self):
        if self.price_weight + self.area_weight + self.rooms_weight + self.floor_weight <= 0:
            raise ValueError("Przynajmniej jedna waga musi być większa od zera.")
        return self


def create_app(store):
    @asynccontextmanager
    async def lifespan(app):
        store.init()
        yield

    app = FastAPI(title="Wybór mieszkania", lifespan=lifespan)

    def current_user(request: Request):
        raw_token = request.cookies.get(SESSION_COOKIE)
        if not raw_token:
            return None
        return store.get_user_by_session(hash_token(raw_token))

    def require_user(user=Depends(current_user)):
        if user is None:
            raise HTTPException(401, "Zaloguj się, aby wykonać tę akcję.")
        return user

    def set_session_cookie(response: Response, user_id: int):
        raw_token, token_hash, expires_at = new_session()
        store.create_session(user_id, token_hash, expires_at)
        response.set_cookie(
            key=SESSION_COOKIE,
            value=raw_token,
            httponly=True,
            samesite="lax",
            max_age=SESSION_TTL_DAYS * 24 * 3600,
            path="/",
        )

    # ─── Auth routes ───────────────────────────────────────────────────────────

    @app.get("/api/auth/me")
    def me(user=Depends(current_user)):
        return {"user": user}

    @app.post("/api/auth/register", status_code=201)
    def register(creds: AuthCredentials, response: Response):
        try:
            user = store.create_user(creds.email, hash_password(creds.password))
        except DuplicateEmailError:
            raise HTTPException(409, "Konto z tym adresem email już istnieje.")
        set_session_cookie(response, user["id"])
        return {"user": user}

    @app.post("/api/auth/login")
    def login(creds: AuthCredentials, response: Response):
        record = store.get_user_by_email(creds.email)
        if not record or not verify_password(creds.password, record["password_hash"]):
            raise HTTPException(401, "Nieprawidłowy email lub hasło.")
        user = {
            "id": record["id"],
            "email": record["email"],
            "display_name": record.get("display_name", ""),
            "phone": record.get("phone", ""),
            "created_at": record.get("created_at"),
        }
        set_session_cookie(response, user["id"])
        return {"user": user}

    @app.post("/api/auth/logout")
    def logout(request: Request, response: Response):
        raw_token = request.cookies.get(SESSION_COOKIE)
        if raw_token:
            store.delete_session(hash_token(raw_token))
        response.delete_cookie(key=SESSION_COOKIE, path="/")
        return {"ok": True}

    @app.put("/api/auth/profile")
    def update_profile(data: ProfileUpdate, user=Depends(require_user)):
        updated = store.update_user_profile(user["id"], data.display_name, data.phone)
        return {"user": updated}

    @app.put("/api/auth/password")
    def change_password(data: PasswordChange, user=Depends(require_user)):
        record = store.get_user_by_id(user["id"])
        if not record or not verify_password(data.current_password, record["password_hash"]):
            raise HTTPException(400, "Obecne hasło jest nieprawidłowe.")
        store.update_user_password(user["id"], hash_password(data.new_password))
        return {"saved": True}

    # ─── App routes ────────────────────────────────────────────────────────────

    @app.get("/api/state")
    def state(user=Depends(current_user)):
        s = store.state()
        favorites = store.get_favorites(user["id"]) if user else []
        return {**s, **evaluate(s["offers"], s), "user": user, "favorites": favorites}

    @app.post("/api/offers", status_code=201)
    def add(offer: Offer, user=Depends(require_user)):
        return store.save_offer(offer.model_dump(), user_id=user["id"])

    @app.put("/api/offers/{offer_id}")
    def update(offer_id: int, offer: Offer, user=Depends(require_user)):
        existing = store.get_offer(offer_id)
        if existing is None:
            raise HTTPException(404, "Nie znaleziono mieszkania.")
        if existing["user_id"] != user["id"]:
            raise HTTPException(403, "Możesz edytować tylko własne ogłoszenia.")
        return store.save_offer(offer.model_dump(), offer_id)

    @app.delete("/api/offers/{offer_id}")
    def delete(offer_id: int, user=Depends(require_user)):
        existing = store.get_offer(offer_id)
        if existing is None:
            raise HTTPException(404, "Nie znaleziono mieszkania.")
        if existing["user_id"] != user["id"]:
            raise HTTPException(403, "Możesz usuwać tylko własne ogłoszenia.")
        store.delete_offer(offer_id)
        return {"deleted": True}

    @app.patch("/api/offers/{offer_id}/status")
    def update_status(offer_id: int, data: OfferStatusUpdate, user=Depends(require_user)):
        existing = store.get_offer(offer_id)
        if existing is None:
            raise HTTPException(404, "Nie znaleziono mieszkania.")
        if existing["user_id"] != user["id"]:
            raise HTTPException(403, "Możesz zmieniać status tylko własnych ogłoszeń.")
        return store.set_offer_status(offer_id, data.status)

    @app.post("/api/offers/{offer_id}/favorite")
    def add_favorite(offer_id: int, user=Depends(require_user)):
        if store.get_offer(offer_id) is None:
            raise HTTPException(404, "Nie znaleziono mieszkania.")
        return {"favorites": store.add_favorite(user["id"], offer_id)}

    @app.delete("/api/offers/{offer_id}/favorite")
    def remove_favorite(offer_id: int, user=Depends(require_user)):
        return {"favorites": store.remove_favorite(user["id"], offer_id)}

    @app.put("/api/preferences")
    def prefs(data: Preferences):
        store.preferences(data.model_dump())
        return {"saved": True}

    return app


app = create_app(PostgresStore())
