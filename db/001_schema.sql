BEGIN;
CREATE TABLE IF NOT EXISTS users (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email varchar(120) NOT NULL UNIQUE CHECK(length(trim(email)) > 0),
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name varchar(120) NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone varchar(32) NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS sessions (
  token_hash char(64) PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

CREATE TABLE IF NOT EXISTS preferences (
  id integer PRIMARY KEY CHECK(id=1),
  budget bigint NOT NULL CHECK(budget BETWEEN 1 AND 9999999999),
  price_weight integer NOT NULL CHECK(price_weight BETWEEN 0 AND 100)
);
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS area_weight integer NOT NULL DEFAULT 30 CHECK(area_weight BETWEEN 0 AND 100);
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS rooms_weight integer NOT NULL DEFAULT 20 CHECK(rooms_weight BETWEEN 0 AND 100);
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS floor_weight integer NOT NULL DEFAULT 10 CHECK(floor_weight BETWEEN 0 AND 100);
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS floor_pref varchar(8) NOT NULL DEFAULT 'low' CHECK(floor_pref IN ('low', 'high'));
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS min_area numeric(7,2) CHECK(min_area IS NULL OR min_area > 0);
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS min_rooms smallint CHECK(min_rooms IS NULL OR min_rooms BETWEEN 1 AND 20);
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS preferred_location varchar(120) NOT NULL DEFAULT '';
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS exclude_ground boolean NOT NULL DEFAULT false;

INSERT INTO preferences (id, budget, price_weight, area_weight, rooms_weight, floor_weight)
VALUES (1, 500000, 40, 30, 20, 10)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS offers (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name varchar(80) NOT NULL CHECK(length(trim(name))>0),
  price bigint NOT NULL CHECK(price BETWEEN 1 AND 9999999999),
  minutes integer NOT NULL DEFAULT 0 CHECK(minutes BETWEEN 0 AND 1440)
);
ALTER TABLE offers ADD COLUMN IF NOT EXISTS location varchar(120) NOT NULL DEFAULT '';
ALTER TABLE offers ADD COLUMN IF NOT EXISTS area_m2 numeric(7,2) CHECK(area_m2 IS NULL OR area_m2 > 0);
ALTER TABLE offers ADD COLUMN IF NOT EXISTS floor smallint CHECK(floor IS NULL OR floor BETWEEN -2 AND 200);
ALTER TABLE offers ADD COLUMN IF NOT EXISTS rooms smallint CHECK(rooms IS NULL OR rooms BETWEEN 1 AND 20);
ALTER TABLE offers ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '';
ALTER TABLE offers ADD COLUMN IF NOT EXISTS images jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS heating varchar(60) NOT NULL DEFAULT '';
ALTER TABLE offers ADD COLUMN IF NOT EXISTS total_floors smallint CHECK(total_floors IS NULL OR total_floors BETWEEN 1 AND 200);
ALTER TABLE offers ADD COLUMN IF NOT EXISTS rent integer CHECK(rent IS NULL OR rent BETWEEN 0 AND 1000000);
ALTER TABLE offers ADD COLUMN IF NOT EXISTS finish_state varchar(60) NOT NULL DEFAULT '';
ALTER TABLE offers ADD COLUMN IF NOT EXISTS market varchar(40) NOT NULL DEFAULT '';
ALTER TABLE offers ADD COLUMN IF NOT EXISTS ownership varchar(60) NOT NULL DEFAULT '';
ALTER TABLE offers ADD COLUMN IF NOT EXISTS available_from varchar(20) NOT NULL DEFAULT '';
ALTER TABLE offers ADD COLUMN IF NOT EXISTS advertiser_type varchar(60) NOT NULL DEFAULT '';
ALTER TABLE offers ADD COLUMN IF NOT EXISTS contact_name varchar(120) NOT NULL DEFAULT '';
ALTER TABLE offers ADD COLUMN IF NOT EXISTS contact_phone varchar(32) NOT NULL DEFAULT '';
ALTER TABLE offers ADD COLUMN IF NOT EXISTS contact_email varchar(120) NOT NULL DEFAULT '';
ALTER TABLE offers ADD COLUMN IF NOT EXISTS extras jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE offers ADD COLUMN IF NOT EXISTS status varchar(20) NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'closed'));
ALTER TABLE offers ADD COLUMN IF NOT EXISTS user_id integer REFERENCES users(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS favorites (
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  offer_id integer NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, offer_id)
);
COMMIT;
