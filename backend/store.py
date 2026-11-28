from pathlib import Path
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
                    "INSERT INTO users(email, password_hash) VALUES(%s, %s) RETURNING id, email",
                    (email, password_hash),
                ).fetchone()
            except Exception as exc:
                if getattr(exc, "sqlstate", None) == "23505":
                    raise DuplicateEmailError("Konto z tym adresem email już istnieje.") from exc
                raise

    def get_user_by_email(self, email: str):
        with self.connect() as conn:
            return conn.execute(
                "SELECT id, email, password_hash FROM users WHERE email=%s",
                (email,),
            ).fetchone()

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
                SELECT u.id, u.email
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
                       COALESCE((SELECT json_agg(o ORDER BY id) FROM offers o), '[]'::json) AS offers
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
        args = (
            data["name"], data["price"], data.get("minutes", 0), data["location"],
            data.get("area_m2"), data.get("floor"), data.get("rooms"),
            data.get("description", ""),
        )
        with self.connect() as conn:
            if offer_id is None:
                return conn.execute(
                    "INSERT INTO offers(name,price,minutes,location,area_m2,floor,rooms,description,user_id) "
                    "VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id",
                    (*args, user_id),
                ).fetchone()
            return conn.execute(
                "UPDATE offers SET name=%s,price=%s,minutes=%s,location=%s,"
                "area_m2=%s,floor=%s,rooms=%s,description=%s WHERE id=%s RETURNING id",
                (*args, offer_id),
            ).fetchone()

    def delete_offer(self, offer_id):
        with self.connect() as conn:
            return conn.execute("DELETE FROM offers WHERE id=%s", (offer_id,)).rowcount == 1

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
