from datetime import datetime, timezone
import unittest
from fastapi.testclient import TestClient
from backend.main import create_app
from backend.ranking import evaluate
from backend.store import DuplicateEmailError


def base_prefs(**overrides):
    prefs = {
        "budget": 500000,
        "min_area": None,
        "min_rooms": None,
        "preferred_location": "",
        "exclude_ground": False,
        "price_weight": 40,
        "area_weight": 30,
        "rooms_weight": 20,
        "floor_weight": 10,
        "floor_pref": "low",
    }
    prefs.update(overrides)
    return prefs


def examples():
    return [
        dict(id=1, name="A", location="Warszawa, Mokotów", price=450000, minutes=0, area_m2=42.0, floor=3, rooms=2, user_id=None),
        dict(id=2, name="B", location="Warszawa, Wola", price=490000, minutes=0, area_m2=65.0, floor=1, rooms=3, user_id=None),
        dict(id=3, name="C", location="Kraków, Podgórze", price=520000, minutes=0, area_m2=70.0, floor=0, rooms=3, user_id=None),
    ]


class RankingTests(unittest.TestCase):
    def test_weight_reversal_and_budget_exclusion(self):
        r_price = evaluate(examples(), base_prefs(price_weight=80, area_weight=20, rooms_weight=0, floor_weight=0))
        self.assertEqual(r_price["ranked"][0]["name"], "A")
        self.assertAlmostEqual(r_price["ranked"][0]["score"], 0.8)
        self.assertEqual(r_price["excluded"][0]["excess"], 20000)

        r_area = evaluate(examples(), base_prefs(price_weight=20, area_weight=80, rooms_weight=0, floor_weight=0))
        self.assertEqual(r_area["ranked"][0]["name"], "B")
        self.assertAlmostEqual(r_area["ranked"][0]["score"], 0.8)

    def test_hard_filters_and_reasons(self):
        r = evaluate(
            examples(),
            base_prefs(budget=600000, min_area=50, min_rooms=3, preferred_location="Warszawa", exclude_ground=True),
        )
        self.assertEqual([o["name"] for o in r["ranked"]], ["B"])
        excluded_by_name = {o["name"]: o["reasons"] for o in r["excluded"]}
        self.assertEqual(set(excluded_by_name.keys()), {"A", "C"})
        self.assertTrue(any("powierzchnia" in msg for msg in excluded_by_name["A"]))
        self.assertTrue(any("pokoi" in msg for msg in excluded_by_name["A"]))
        self.assertTrue(any("lokalizacja" in msg for msg in excluded_by_name["C"]))
        self.assertTrue(any("parter" in msg for msg in excluded_by_name["C"]))

    def test_floor_preference_direction(self):
        r_low = evaluate(examples(), base_prefs(price_weight=0, area_weight=0, rooms_weight=0, floor_weight=100, floor_pref="low"))
        self.assertEqual(r_low["ranked"][0]["name"], "B")
        r_high = evaluate(examples(), base_prefs(price_weight=0, area_weight=0, rooms_weight=0, floor_weight=100, floor_pref="high"))
        self.assertEqual(r_high["ranked"][0]["name"], "A")

    def test_tie_and_boundary(self):
        r_tie = evaluate(examples(), base_prefs(price_weight=50, area_weight=50, rooms_weight=0, floor_weight=0))
        self.assertEqual([o["place"] for o in r_tie["ranked"]], [1, 1])
        self.assertEqual(evaluate(examples(), base_prefs(budget=450000))["ranked"][0]["score"], 1.0)
        self.assertFalse(evaluate(examples(), base_prefs(budget=1))["ranked"])


class MemoryStore:
    def init(self):
        self.rows = {o["id"]: o for o in examples()}
        self.prefs = base_prefs()
        self.users = {}
        self.sessions = {}
        self.favs = {}

    def create_user(self, email, password_hash):
        if any(u["email"] == email for u in self.users.values()):
            raise DuplicateEmailError()
        uid = max(self.users, default=0) + 1
        self.users[uid] = {"id": uid, "email": email, "password_hash": password_hash}
        return {"id": uid, "email": email}

    def get_user_by_email(self, email):
        return next((u for u in self.users.values() if u["email"] == email), None)

    def create_session(self, user_id, token_hash, expires_at):
        self.sessions[token_hash] = (user_id, expires_at)

    def get_user_by_session(self, token_hash):
        entry = self.sessions.get(token_hash)
        if not entry:
            return None
        uid, exp = entry
        if exp <= datetime.now(timezone.utc):
            return None
        u = self.users.get(uid)
        return {"id": u["id"], "email": u["email"]} if u else None

    def delete_session(self, token_hash):
        self.sessions.pop(token_hash, None)

    def state(self):
        return {**self.prefs, "offers": list(self.rows.values())}

    def get_offer(self, offer_id):
        row = self.rows.get(offer_id)
        return {"id": row["id"], "user_id": row.get("user_id")} if row else None

    def save_offer(self, data, offer_id=None, user_id=None):
        if offer_id is not None and offer_id not in self.rows:
            return None
        if offer_id is None:
            i = max(self.rows, default=0) + 1
            self.rows[i] = dict(id=i, user_id=user_id, **data)
            return {"id": i}
        owner = self.rows[offer_id].get("user_id")
        self.rows[offer_id] = dict(id=offer_id, user_id=owner, **data)
        return {"id": offer_id}

    def delete_offer(self, i):
        return self.rows.pop(i, None) is not None

    def get_favorites(self, uid):
        return list(self.favs.get(uid, []))

    def add_favorite(self, uid, oid):
        cur = self.favs.setdefault(uid, [])
        if oid not in cur:
            cur.insert(0, oid)
        return list(cur)

    def remove_favorite(self, uid, oid):
        cur = [x for x in self.favs.get(uid, []) if x != oid]
        self.favs[uid] = cur
        return list(cur)

    def preferences(self, data):
        self.prefs = dict(data)


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.c = self.enterContext(TestClient(create_app(MemoryStore())))

    def test_auth_and_owner_crud(self):
        data = dict(name="Nowa", location="Kielce, KSM", price=400000, area_m2=80, floor=2, rooms=4)

        # Guest cannot add, edit, or delete
        self.assertEqual(self.c.post("/api/offers", json=data).status_code, 401)
        self.assertEqual(self.c.put("/api/offers/1", json=data).status_code, 401)
        self.assertEqual(self.c.delete("/api/offers/1").status_code, 401)

        # Register Alice
        reg = self.c.post("/api/auth/register", json={"email": "alice@example.com", "password": "secret123"})
        self.assertEqual(reg.status_code, 201)
        self.assertEqual(reg.json()["user"]["email"], "alice@example.com")
        self.assertEqual(self.c.post("/api/auth/register", json={"email": "ALICE@example.com", "password": "secret123"}).status_code, 409)

        # Alice creates offer
        r = self.c.post("/api/offers", json=data)
        self.assertEqual(r.status_code, 201)
        offer_id = r.json()["id"]

        # Alice cannot edit legacy offer owned by nobody
        self.assertEqual(self.c.put("/api/offers/1", json=data).status_code, 403)

        # Alice can edit her own offer
        self.assertEqual(self.c.put(f"/api/offers/{offer_id}", json={**data, "price": 550000}).status_code, 200)

        # Logout -> Bob registers -> Bob cannot edit/delete Alice's offer
        self.assertEqual(self.c.post("/api/auth/logout").status_code, 200)
        self.assertIsNone(self.c.get("/api/auth/me").json()["user"])
        self.assertEqual(self.c.post("/api/auth/register", json={"email": "bob@example.com", "password": "password99"}).status_code, 201)
        self.assertEqual(self.c.put(f"/api/offers/{offer_id}", json=data).status_code, 403)
        self.assertEqual(self.c.delete(f"/api/offers/{offer_id}").status_code, 403)

        # Alice logs back in and deletes her offer
        self.assertEqual(self.c.post("/api/auth/login", json={"email": "alice@example.com", "password": "wrong"}).status_code, 401)
        self.assertEqual(self.c.post("/api/auth/login", json={"email": "alice@example.com", "password": "secret123"}).status_code, 200)
        self.assertEqual(self.c.delete(f"/api/offers/{offer_id}").status_code, 200)
        self.assertEqual(self.c.delete(f"/api/offers/{offer_id}").status_code, 404)

    def test_invalid_input(self):
        self.c.post("/api/auth/register", json={"email": "test@example.com", "password": "secret123"})
        self.assertEqual(self.c.post("/api/offers", json=dict(name=" ", price=0)).status_code, 422)
        self.assertEqual(
            self.c.put("/api/preferences", json=base_prefs(price_weight=0, area_weight=0, rooms_weight=0, floor_weight=0)).status_code,
            422,
        )
        self.assertEqual(self.c.put("/api/preferences", json=base_prefs(price_weight=101)).status_code, 422)
