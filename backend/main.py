from contextlib import asynccontextmanager
from typing import Literal
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field, ConfigDict, model_validator
from .ranking import evaluate
from .store import PostgresStore


class Offer(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid", strict=False)
    name: str = Field(min_length=1, max_length=80)
    price: int = Field(ge=1, le=9_999_999_999)
    location: str = Field(default="", max_length=120)
    minutes: int = Field(default=0, ge=0, le=1440)
    area_m2: float | None = Field(default=None, gt=0)
    floor: int | None = Field(default=None, ge=-2, le=200)
    rooms: int | None = Field(default=None, ge=1, le=20)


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

    @app.get("/api/state")
    def state():
        s = store.state()
        return {**s, **evaluate(s["offers"], s)}

    @app.post("/api/offers", status_code=201)
    def add(offer: Offer):
        return store.save_offer(offer.model_dump())

    @app.put("/api/offers/{offer_id}")
    def update(offer_id: int, offer: Offer):
        row = store.save_offer(offer.model_dump(), offer_id)
        if row is None:
            raise HTTPException(404, "Nie znaleziono mieszkania.")
        return row

    @app.delete("/api/offers/{offer_id}")
    def delete(offer_id: int):
        if not store.delete_offer(offer_id):
            raise HTTPException(404, "Nie znaleziono mieszkania.")
        return {"deleted": True}

    @app.put("/api/preferences")
    def prefs(data: Preferences):
        store.preferences(data.model_dump())
        return {"saved": True}

    return app


app = create_app(PostgresStore())
