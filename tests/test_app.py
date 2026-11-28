import unittest
from fastapi.testclient import TestClient
from backend.main import create_app
from backend.ranking import evaluate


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
        dict(id=1, name="A", location="Warszawa, Mokotów", price=450000, minutes=0, area_m2=42.0, floor=3, rooms=2),
        dict(id=2, name="B", location="Warszawa, Wola", price=490000, minutes=0, area_m2=65.0, floor=1, rooms=3),
        dict(id=3, name="C", location="Kraków, Podgórze", price=520000, minutes=0, area_m2=70.0, floor=0, rooms=3),
    ]


class RankingTests(unittest.TestCase):
    def test_weight_reversal_and_budget_exclusion(self):
        # Price-heavy -> A (cheaper) wins; Area-heavy -> B (larger) wins; C is over budget.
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
        # A is floor 3, B is floor 1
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

    def state(self):
        return {**self.prefs, "offers": list(self.rows.values())}

    def save_offer(self, data, offer_id=None):
        if offer_id is not None and offer_id not in self.rows:
            return None
        i = offer_id or max(self.rows, default=0) + 1
        self.rows[i] = dict(id=i, **data)
        return {"id": i}

    def delete_offer(self, i):
        return self.rows.pop(i, None) is not None

    def preferences(self, data):
        self.prefs = dict(data)


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.c = self.enterContext(TestClient(create_app(MemoryStore())))

    def test_crud_and_preferences(self):
        data = dict(name="Nowa", location="Kielce, KSM", price=400000, area_m2=80, floor=2, rooms=4)
        r = self.c.post("/api/offers", json=data)
        self.assertEqual(r.status_code, 201)
        i = r.json()["id"]
        state = self.c.get("/api/state").json()
        self.assertEqual(state["ranked"][0]["location"], "Kielce, KSM")
        self.assertEqual(state["ranked"][0]["id"], i)

        self.assertEqual(self.c.put(f"/api/offers/{i}", json={**data, "price": 550000}).status_code, 200)
        new_prefs = base_prefs(budget=500000, min_rooms=3, price_weight=20, area_weight=50, rooms_weight=20, floor_weight=10)
        self.assertEqual(self.c.put("/api/preferences", json=new_prefs).status_code, 200)

        s = self.c.get("/api/state").json()
        self.assertEqual([o["name"] for o in s["ranked"]], ["B"])
        self.assertIn(i, [o["id"] for o in s["excluded"]])

        self.assertEqual(self.c.delete(f"/api/offers/{i}").status_code, 200)
        self.assertEqual(self.c.delete(f"/api/offers/{i}").status_code, 404)

    def test_invalid_input(self):
        self.assertEqual(self.c.post("/api/offers", json=dict(name=" ", price=0)).status_code, 422)
        self.assertEqual(
            self.c.put("/api/preferences", json=base_prefs(price_weight=0, area_weight=0, rooms_weight=0, floor_weight=0)).status_code,
            422,
        )
        self.assertEqual(self.c.put("/api/preferences", json=base_prefs(price_weight=101)).status_code, 422)
