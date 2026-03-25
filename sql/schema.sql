-- ─────────────────────────────────────────────────────────────
-- MotoDrive Database Schema
-- Run this file once to set up all tables:
--   psql -U postgres -d motodrive -f schema.sql
-- ─────────────────────────────────────────────────────────────

-- ── USERS ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id               SERIAL PRIMARY KEY,
  full_name        VARCHAR(100) NOT NULL,
  email            VARCHAR(150) NOT NULL UNIQUE,
  password         TEXT NOT NULL,
  city             VARCHAR(100),
  age              INT,
  avatar_url       TEXT,
  address_line     VARCHAR(200),
  address_city     VARCHAR(100),
  address_state    VARCHAR(100),
  address_zip      VARCHAR(20),
  address_country  VARCHAR(100),
  created_at       TIMESTAMP DEFAULT NOW()
);

-- ── BIKES ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS bikes (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  category    VARCHAR(50)  NOT NULL,   -- SPORT | CRUISER | OFFROAD | CITY | TOURING
  price       NUMERIC(10,2) NOT NULL,
  rating      NUMERIC(3,1)  DEFAULT 0,
  image       TEXT,
  series      VARCHAR(100),
  description TEXT,
  top_speed   VARCHAR(30),
  torque      VARCHAR(30),
  weight      VARCHAR(30),
  engine      VARCHAR(50),
  popular     BOOLEAN DEFAULT FALSE,
  stock       INT DEFAULT 0,
  created_at  TIMESTAMP DEFAULT NOW()
);

-- ── CART ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cart (
  id         SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bike_id    INT NOT NULL REFERENCES bikes(id) ON DELETE CASCADE,
  quantity   INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  variant    VARCHAR(100),              -- e.g. "Matte Black • 1000cc"
  added_at   TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, bike_id, variant)    -- one row per user+bike+variant combo
);

-- ── ORDERS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id              SERIAL PRIMARY KEY,
  user_id         INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status          VARCHAR(30) DEFAULT 'pending',
                  -- pending | confirmed | processing | shipped | delivered | cancelled
  subtotal        NUMERIC(10,2) NOT NULL,
  shipping        NUMERIC(10,2) NOT NULL DEFAULT 250,
  total           NUMERIC(10,2) NOT NULL,
  -- Snapshot of delivery address at time of order
  address_line    VARCHAR(200),
  address_city    VARCHAR(100),
  address_state   VARCHAR(100),
  address_zip     VARCHAR(20),
  address_country VARCHAR(100),
  -- Payment info (store only safe identifiers, never raw card data)
  payment_method  VARCHAR(50),          -- card | upi | cod
  payment_ref     VARCHAR(100),         -- transaction ID / reference
  placed_at       TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);

-- ── ORDER ITEMS ───────────────────────────────────────────────
-- Snapshot of each bike at the time the order was placed
-- so price changes don't affect past orders
CREATE TABLE IF NOT EXISTS order_items (
  id          SERIAL PRIMARY KEY,
  order_id    INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  bike_id     INT REFERENCES bikes(id) ON DELETE SET NULL,
  bike_name   VARCHAR(150) NOT NULL,   -- snapshot
  bike_image  TEXT,                    -- snapshot
  variant     VARCHAR(100),
  quantity    INT NOT NULL DEFAULT 1,
  unit_price  NUMERIC(10,2) NOT NULL,  -- snapshot of price at purchase time
  subtotal    NUMERIC(10,2) NOT NULL   -- unit_price * quantity
);

-- ── SEED: BIKES DATA ─────────────────────────────────────────
INSERT INTO bikes (name, category, price, rating, image, series, description, top_speed, torque, weight, engine, popular, stock)
VALUES
  ('Apex RS 1000',    'SPORT',   18450, 4.9,
   'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=600&q=80',
   'HYPER-SPORT SERIES',
   'Experience the pinnacle of urban engineering. The Apex RS 1000 combines a 1000cc performance engine with a carbon-fiber frame for unmatched agility and raw power.',
   '185 MPH', '115 NM', '412 LBS', 'V-TWIN', TRUE, 10),

  ('Night Rider 750', 'CRUISER', 12900, 4.7,
   'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80',
   'DARK SERIES',
   'The Night Rider 750 is built for those who own the road after dark. A 750cc twin-cylinder engine wrapped in blacked-out chrome delivers both presence and performance.',
   '145 MPH', '95 NM', '480 LBS', 'PARALLEL TWIN', TRUE, 8),

  ('Thunder TR 450',  'OFFROAD',  9200, 4.5,
   'https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=600&q=80',
   'TRAIL SERIES',
   'Dominate any terrain with the Thunder TR 450. Built with long-travel suspension and a high-torque 450cc single, this machine laughs at dirt, rocks, and everything in between.',
   '95 MPH', '48 NM', '265 LBS', 'SINGLE', FALSE, 15),

  ('Volt Urban X',    'CITY',     4800, 4.3,
   'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=600&q=80',
   'URBAN SERIES',
   'The Volt Urban X is your perfect city companion. Lightweight, agile, and stylish — this electric-powered scooter cuts through traffic while keeping your carbon footprint at zero.',
   '75 MPH', '40 NM', '195 LBS', 'ELECTRIC', FALSE, 20),

  ('Glider GT Ultra', 'TOURING', 22500, 4.8,
   'https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?w=600&q=80',
   'GRAND TOURING SERIES',
   'Built for the long haul. The Glider GT Ultra features a 1800cc boxer engine, full-dress touring fairing, and integrated navigation for those who ride thousands of miles without compromise.',
   '155 MPH', '135 NM', '890 LBS', 'BOXER TWIN', FALSE, 5),

  ('Shadow R1 Extreme','SPORT',  15700, 4.6,
   'https://images.unsplash.com/photo-1615172282427-9a57ef2d142e?w=600&q=80',
   'SHADOW SERIES',
   'Track-bred DNA meets street legality. The Shadow R1 Extreme packs a 998cc inline-four engine with MotoGP-derived aerodynamics into a machine that blurs the line between race bike and road bike.',
   '190 MPH', '113 NM', '395 LBS', 'INLINE-4', FALSE, 7),

  ('Vulcan Overlord X','CRUISER',24999, 4.9,
   'https://images.unsplash.com/photo-1547549082-6bc09f2049ae?w=600&q=80',
   'HYPER-SPORT SERIES',
   'Experience the pinnacle of urban engineering. The Overlord X combines a 1200cc performance engine with a carbon-fiber frame for unmatched agility and raw power.',
   '185 MPH', '115 NM', '412 LBS', 'V-TWIN', FALSE, 3)

ON CONFLICT DO NOTHING;