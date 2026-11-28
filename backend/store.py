from pathlib import Path
import os
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]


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

    def save_offer(self, data, offer_id=None):
        args = (
            data["name"], data["price"], data.get("minutes", 0), data["location"],
            data.get("area_m2"), data.get("floor"), data.get("rooms"),
        )
        with self.connect() as conn:
            if offer_id is None:
                return conn.execute(
                    "INSERT INTO offers(name,price,minutes,location,area_m2,floor,rooms) "
                    "VALUES(%s,%s,%s,%s,%s,%s,%s) RETURNING id", args
                ).fetchone()
            return conn.execute(
                "UPDATE offers SET name=%s,price=%s,minutes=%s,location=%s,"
                "area_m2=%s,floor=%s,rooms=%s WHERE id=%s RETURNING id",
                (*args, offer_id)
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
