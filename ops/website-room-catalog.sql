BEGIN;

CREATE TABLE IF NOT EXISTS amb_web_room_catalog (
  room_type_id text PRIMARY KEY,
  name text NOT NULL,
  physical_rooms smallint NOT NULL CHECK (physical_rooms > 0),
  included_guests smallint NOT NULL CHECK (included_guests > 0),
  max_guests smallint NOT NULL CHECK (max_guests > 0),
  nightly_rate_paise integer NOT NULL CHECK (nightly_rate_paise > 0),
  extra_pax_paise integer NOT NULL CHECK (extra_pax_paise >= 0),
  sort_order smallint NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS amb_web_room_allocations (
  room_type_id text NOT NULL REFERENCES amb_web_room_catalog(room_type_id),
  stay_date date NOT NULL,
  rooms smallint NOT NULL CHECK (rooms >= 0),
  PRIMARY KEY (room_type_id, stay_date)
);

-- Category names, counts, and room-only tariffs from the Ambarish Hotel OS database.
-- Re-running the migration preserves website rates and occupancy already set by staff.
INSERT INTO amb_web_room_catalog (
  room_type_id, name, physical_rooms, included_guests, max_guests,
  nightly_rate_paise, extra_pax_paise, sort_order
) VALUES
  ('rt_deluxe',      'Deluxe Room',          1, 2, 3, 200000, 50000, 10),
  ('rt_deluxe_king', 'Deluxe King Room',    10, 2, 3, 200000, 50000, 20),
  ('rt_deluxe_twin', 'Deluxe Twin Room',    15, 2, 3, 200000, 50000, 30),
  ('rt_exec_king',   'Executive King Room',  3, 2, 3, 250000, 50000, 40),
  ('rt_exec_twin',   'Executive Twin Room',  5, 2, 3, 250000, 50000, 50),
  ('rt_suite',      'Suite Room',            2, 2, 4, 500000, 50000, 60)
ON CONFLICT (room_type_id) DO NOTHING;

COMMIT;
