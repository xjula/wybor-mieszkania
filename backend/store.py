from pathlib import Path
import json
import os
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]


class DuplicateEmailError(Exception):
    """Podnoszony przy próbie rejestracji na istniejący adres email."""


class PostgresStore:
    def connect(self):
        import psycopg
        from psycopg.rows import dict_row
        load_dotenv(ROOT / ".env")
        url = os.getenv("DATABASE_URL")
        if not url:
            raise RuntimeError("Brak DATABASE_URL w pliku .env w katalogu projektu.")
        return psycopg.connect(url, row_factory=dict_row, connect_timeout=5)

    def init(self):
        with self.connect() as conn:
            # Skrypt zawiera własne BEGIN/COMMIT.
            conn.autocommit = True
            conn.execute((ROOT / "db" / "001_schema.sql").read_text(encoding="utf-8"))

    # ─── Auth ──────────────────────────────────────────────────────────────────

    def create_user(self, email: str, password_hash: str):
        with self.connect() as conn:
            try:
                return conn.execute(
                    "INSERT INTO users(email, password_hash) VALUES(%s, %s) "
                    "RETURNING id, email, display_name, phone, created_at",
                    (email, password_hash),
                ).fetchone()
            except Exception as exc:
                if getattr(exc, "sqlstate", None) == "23505":
                    raise DuplicateEmailError("Konto z tym adresem email już istnieje.") from exc
                raise

    def get_user_by_email(self, email: str):
        with self.connect() as conn:
            return conn.execute(
                "SELECT id, email, display_name, phone, created_at, password_hash "
                "FROM users WHERE email=%s",
                (email,),
            ).fetchone()

    def get_user_by_id(self, user_id: int):
        with self.connect() as conn:
            return conn.execute(
                "SELECT id, email, display_name, phone, created_at, password_hash "
                "FROM users WHERE id=%s",
                (user_id,),
            ).fetchone()

    def update_user_profile(self, user_id: int, display_name: str, phone: str):
        with self.connect() as conn:
            return conn.execute(
                "UPDATE users SET display_name=%s, phone=%s WHERE id=%s "
                "RETURNING id, email, display_name, phone, created_at",
                (display_name, phone, user_id),
            ).fetchone()

    def update_user_password(self, user_id: int, password_hash: str):
        with self.connect() as conn:
            conn.execute(
                "UPDATE users SET password_hash=%s WHERE id=%s",
                (password_hash, user_id),
            )

    def create_session(self, user_id: int, token_hash: str, expires_at):
        with self.connect() as conn:
            conn.execute("DELETE FROM sessions WHERE expires_at <= now()")
            conn.execute(
                "INSERT INTO sessions(token_hash, user_id, expires_at) VALUES(%s, %s, %s)",
                (token_hash, user_id, expires_at),
            )

    def get_user_by_session(self, token_hash: str):
        with self.connect() as conn:
            return conn.execute(
                """
                SELECT u.id, u.email, u.display_name, u.phone, u.created_at
                FROM sessions s
                JOIN users u ON u.id = s.user_id
                WHERE s.token_hash = %s AND s.expires_at > now()
                """,
                (token_hash,),
            ).fetchone()

    def delete_session(self, token_hash: str):
        with self.connect() as conn:
            conn.execute("DELETE FROM sessions WHERE token_hash=%s", (token_hash,))

    # ─── Offers & Preferences ──────────────────────────────────────────────────

    def state(self):
        with self.connect() as conn:
            row = conn.execute("""
                SELECT budget, min_area, min_rooms, preferred_location, exclude_ground,
                       price_weight, area_weight, rooms_weight, floor_weight, floor_pref,
                       COALESCE((
                           SELECT json_agg(
                               to_jsonb(o) || jsonb_build_object('author_email', u.email)
                               ORDER BY o.id
                           )
                           FROM offers o
                           LEFT JOIN users u ON u.id = o.user_id
                       ), '[]'::json) AS offers
                FROM preferences WHERE id=1
            """).fetchone()
            if row and row.get("min_area") is not None:
                row["min_area"] = float(row["min_area"])
            return row

    def get_offer(self, offer_id: int):
        with self.connect() as conn:
            return conn.execute(
                "SELECT id, user_id FROM offers WHERE id=%s",
                (offer_id,),
            ).fetchone()

    def save_offer(self, data, offer_id=None, user_id=None):
        images_json = json.dumps(data.get("images") or [])
        extras_json = json.dumps(data.get("extras") or [])
        args = (
            data["name"],
            data["price"],
            data.get("minutes", 0),
            data["location"],
            data.get("area_m2"),
            data.get("floor"),
            data.get("total_floors"),
            data.get("rooms"),
            data.get("heating", ""),
            data.get("rent"),
            data.get("finish_state", ""),
            data.get("market", ""),
            data.get("ownership", ""),
            data.get("available_from", ""),
            data.get("advertiser_type", ""),
            data.get("contact_name", ""),
            data.get("contact_phone", ""),
            data.get("contact_email", ""),
            extras_json,
            data.get("description", ""),
            images_json,
        )
        with self.connect() as conn:
            if offer_id is None:
                return conn.execute(
                    "INSERT INTO offers("
                    "name,price,minutes,location,area_m2,floor,total_floors,rooms,"
                    "heating,rent,finish_state,market,ownership,available_from,"
                    "advertiser_type,contact_name,contact_phone,contact_email,"
                    "extras,description,images,user_id"
                    ") VALUES("
                    "%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s::jsonb,%s,%s::jsonb,%s"
                    ") RETURNING id",
                    (*args, user_id),
                ).fetchone()
            return conn.execute(
                "UPDATE offers SET "
                "name=%s,price=%s,minutes=%s,location=%s,area_m2=%s,floor=%s,"
                "total_floors=%s,rooms=%s,heating=%s,rent=%s,finish_state=%s,"
                "market=%s,ownership=%s,available_from=%s,advertiser_type=%s,"
                "contact_name=%s,contact_phone=%s,contact_email=%s,"
                "extras=%s::jsonb,description=%s,images=%s::jsonb "
                "WHERE id=%s RETURNING id",
                (*args, offer_id),
            ).fetchone()

    def delete_offer(self, offer_id):
        with self.connect() as conn:
            return conn.execute("DELETE FROM offers WHERE id=%s", (offer_id,)).rowcount == 1

    def set_offer_status(self, offer_id: int, status: str):
        with self.connect() as conn:
            return conn.execute(
                "UPDATE offers SET status=%s WHERE id=%s RETURNING id, status",
                (status, offer_id),
            ).fetchone()

    # ─── Favorites ─────────────────────────────────────────────────────────────

    def get_favorites(self, user_id: int) -> list[int]:
        with self.connect() as conn:
            rows = conn.execute(
                "SELECT offer_id FROM favorites WHERE user_id=%s ORDER BY created_at DESC",
                (user_id,),
            ).fetchall()
            return [r["offer_id"] for r in rows]

    def add_favorite(self, user_id: int, offer_id: int) -> list[int]:
        with self.connect() as conn:
            conn.execute(
                "INSERT INTO favorites(user_id, offer_id) VALUES(%s, %s) ON CONFLICT DO NOTHING",
                (user_id, offer_id),
            )
        return self.get_favorites(user_id)

    def remove_favorite(self, user_id: int, offer_id: int) -> list[int]:
        with self.connect() as conn:
            conn.execute(
                "DELETE FROM favorites WHERE user_id=%s AND offer_id=%s",
                (user_id, offer_id),
            )
        return self.get_favorites(user_id)

    def preferences(self, data):
        with self.connect() as conn:
            conn.execute(
                """
                UPDATE preferences
                SET budget=%s, min_area=%s, min_rooms=%s, preferred_location=%s,
                    exclude_ground=%s, price_weight=%s, area_weight=%s,
                    rooms_weight=%s, floor_weight=%s, floor_pref=%s
                WHERE id=1
                """,
                (
                    data["budget"], data["min_area"], data["min_rooms"],
                    data["preferred_location"], data["exclude_ground"],
                    data["price_weight"], data["area_weight"],
                    data["rooms_weight"], data["floor_weight"], data["floor_pref"],
                ),
            )
