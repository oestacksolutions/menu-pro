-- ==========================================
-- CARTA PRO (OESTACK) - ESTRUCTURA Y STORAGE
-- ==========================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  slogan TEXT DEFAULT '',
  logo_url TEXT DEFAULT '',
  address TEXT DEFAULT '',
  maps_url TEXT DEFAULT '',
  whatsapp TEXT DEFAULT '',
  instagram TEXT DEFAULT '',
  schedule JSONB DEFAULT '{}'::jsonb,
  theme JSONB DEFAULT '{"primary":"#f97316","secondary":"#fbbf24","bg":"#09090b","surface":"#18181b","text":"#fafafa","font":"Inter"}'::jsonb,
  payment_config JSONB DEFAULT '{"alias":"","cbu":"","holder":"","bank":"","mp_link":"","mp_checkout_url":""}'::jsonb,
  pixels JSONB DEFAULT '{"meta_pixel_id":"","google_tag_id":""}'::jsonb,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'branch_admin',
  branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INT DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_percent INT DEFAULT 0,
  is_featured BOOLEAN DEFAULT false,
  nutrition_tags JSONB DEFAULT '[]'::jsonb,
  variants JSONB DEFAULT '[]'::jsonb,
  extras JSONB DEFAULT '[]'::jsonb,
  views_count INT DEFAULT 0,
  orders_count INT DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  discount_percent INT NOT NULL DEFAULT 10,
  min_purchase NUMERIC(12,2) DEFAULT 0,
  applies_to_all BOOLEAN DEFAULT true,
  product_ids JSONB DEFAULT '[]'::jsonb,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  delivery_type TEXT NOT NULL,
  address TEXT DEFAULT '',
  postal_code TEXT DEFAULT '',
  floor_apt TEXT DEFAULT '',
  payment_method TEXT NOT NULL,
  cash_amount NUMERIC(12,2) DEFAULT 0,
  payment_status TEXT DEFAULT 'pending',
  items JSONB DEFAULT '[]'::jsonb,
  subtotal NUMERIC(12,2) DEFAULT 0,
  discount NUMERIC(12,2) DEFAULT 0,
  total NUMERIC(12,2) DEFAULT 0,
  coupon_code TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  product_id UUID NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_all_branches" ON branches;
CREATE POLICY "public_all_branches" ON branches FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_all_users" ON admin_users;
CREATE POLICY "public_all_users" ON admin_users FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_all_categories" ON categories;
CREATE POLICY "public_all_categories" ON categories FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_all_products" ON products;
CREATE POLICY "public_all_products" ON products FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_all_coupons" ON coupons;
CREATE POLICY "public_all_coupons" ON coupons FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_all_orders" ON orders;
CREATE POLICY "public_all_orders" ON orders FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_all_analytics" ON analytics_events;
CREATE POLICY "public_all_analytics" ON analytics_events FOR ALL USING (true) WITH CHECK (true);

INSERT INTO storage.buckets (id, name, public) VALUES ('menu-assets', 'menu-assets', true) ON CONFLICT (id) DO NOTHING;
DROP POLICY IF EXISTS "public_bucket_access" ON storage.objects;
CREATE POLICY "public_bucket_access" ON storage.objects FOR ALL USING (bucket_id = 'menu-assets') WITH CHECK (bucket_id = 'menu-assets');

-- ==========================================
-- DATOS INICIALES (MULTI-SUCURSAL + DEMO)
-- ==========================================
INSERT INTO branches (id, name, slug, slogan, logo_url, address, maps_url, whatsapp, instagram, schedule, theme, payment_config, active)
VALUES
(
  '11111111-1111-1111-1111-111111111111',
  'Oestack Burger & Grill - Central',
  'central',
  'Smash burgers artesanales hechas al momento',
  'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=200&q=80',
  'Av. Santa Fe 3250, Palermo, CABA',
  'https://maps.google.com/?q=Av.+Santa+Fe+3250,+Buenos+Aires',
  '5491112345678',
  'https://instagram.com/oestack',
  '{"0":{"open":"12:00","close":"23:59","closed":false},"1":{"open":"19:00","close":"23:59","closed":false},"2":{"open":"19:00","close":"23:59","closed":false},"3":{"open":"12:00","close":"23:59","closed":false},"4":{"open":"12:00","close":"23:59","closed":false},"5":{"open":"12:00","close":"23:59","closed":false},"6":{"open":"12:00","close":"23:59","closed":false}}'::jsonb,
  '{"primary":"#f97316","secondary":"#fbbf24","bg":"#09090b","surface":"#18181b","text":"#fafafa","font":"Inter"}'::jsonb,
  '{"alias":"OESTACK.CENTRAL.MP","cbu":"0000003100099988877766","holder":"Oestack Gastronomia SRL","bank":"Mercado Pago","mp_link":"https://link.mercadopago.com.ar/oestack","mp_checkout_url":"https://www.mercadopago.com.ar/checkout/v1/redirect"}'::jsonb,
  true
),
(
  '22222222-2222-2222-2222-222222222222',
  'Oestack Burger & Grill - Zona Oeste',
  'zona-oeste',
  'El verdadero sabor del Oeste en cada bocado',
  'https://images.unsplash.com/photo-1550547660-d9450f859349?w=200&q=80',
  'Arias 2410, Castelar, Buenos Aires',
  'https://maps.google.com/?q=Arias+2410,+Castelar,+Buenos+Aires',
  '5491198765432',
  'https://instagram.com/oestack',
  '{"0":{"open":"12:00","close":"23:59","closed":false},"1":{"open":"00:00","close":"00:00","closed":true},"2":{"open":"19:00","close":"23:59","closed":false},"3":{"open":"19:00","close":"23:59","closed":false},"4":{"open":"19:00","close":"23:59","closed":false},"5":{"open":"12:00","close":"23:59","closed":false},"6":{"open":"12:00","close":"23:59","closed":false}}'::jsonb,
  '{"primary":"#10b981","secondary":"#34d399","bg":"#06130e","surface":"#0f241c","text":"#f0fdf4","font":"Poppins"}'::jsonb,
  '{"alias":"OESTACK.OESTE.MP","cbu":"0000003100011122233344","holder":"Oestack Oeste SRL","bank":"Mercado Pago","mp_link":"https://link.mercadopago.com.ar/oestackoeste","mp_checkout_url":"https://www.mercadopago.com.ar/checkout/v1/redirect"}'::jsonb,
  true
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO admin_users (username, password, full_name, role, branch_id, active) VALUES
('admin', 'admin123', 'Administrador General', 'super_admin', '11111111-1111-1111-1111-111111111111', true),
('oeste', 'oeste123', 'Encargado Zona Oeste', 'branch_admin', '22222222-2222-2222-2222-222222222222', true)
ON CONFLICT (username) DO NOTHING;

INSERT INTO categories (id, branch_id, name, sort_order, active) VALUES
('aaaa1111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Hamburguesas', 1, true),
('aaaa2222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Papas & Entradas', 2, true),
('aaaa3333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'Bebidas & Postres', 3, true),
('bbbb1111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'Hamburguesas Oeste', 1, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (id, branch_id, category_id, title, description, image_url, price, discount_percent, is_featured, nutrition_tags, variants, extras, views_count, orders_count, active) VALUES
(
  '00001111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  'aaaa1111-1111-1111-1111-111111111111',
  'Oestack Oklahoma Bacon',
  'Medallon smash con cebolla grillada fina, doble cheddar fundido, bacon ahumado y salsa secreta en pan de papa.',
  'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
  12500, 15, true,
  '["Sin TACC opcional"]'::jsonb,
  '[{"name":"Simple","price_delta":0},{"name":"Doble","price_delta":2800}]'::jsonb,
  '[{"name":"Bacon extra","price":1500},{"name":"Cheddar extra","price":1200},{"name":"Huevo a la plancha","price":1000}]'::jsonb,
  340, 148, true
),
(
  '00002222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  'aaaa1111-1111-1111-1111-111111111111',
  'Green Not-Burger Vegana',
  'Medallon plant-based a la plancha, palta fresca, tomate confitado, rucula y alioli vegano en pan integral.',
  'https://images.unsplash.com/photo-1520072959219-c595dc870360?w=600&q=80',
  11800, 0, true,
  '["Apto Vegano","Sin Lactosa"]'::jsonb,
  '[{"name":"Simple","price_delta":0},{"name":"Doble","price_delta":2500}]'::jsonb,
  '[{"name":"Extra Palta","price":1400},{"name":"Cebolla caramelizada","price":900}]'::jsonb,
  210, 89, true
),
(
  '00003333-3333-3333-3333-333333333333',
  '11111111-1111-1111-1111-111111111111',
  'aaaa2222-2222-2222-2222-222222222222',
  'Papas Rusticas Cheddar & Verdeo',
  'Papas crocantes doble coccion banadas en cheddar tibio, lluvia de bacon y verdeo fresco.',
  'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600&q=80',
  7500, 10, false,
  '["Sin TACC"]'::jsonb,
  '[{"name":"Chico","price_delta":0},{"name":"Grande","price_delta":2200}]'::jsonb,
  '[{"name":"Dip Alioli","price":800}]'::jsonb,
  190, 112, true
),
(
  '00004444-4444-4444-4444-444444444444',
  '11111111-1111-1111-1111-111111111111',
  'aaaa3333-3333-3333-3333-333333333333',
  'Limonada Menta y Jengibre 500ml',
  'Exprimida en el momento con menta fresca, jengibre natural y almibar liviano.',
  'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&q=80',
  4200, 0, false,
  '["Apto Vegano","Sin TACC","Sin Lactosa"]'::jsonb,
  '[{"name":"Chico","price_delta":0},{"name":"Grande","price_delta":1200}]'::jsonb,
  '[]'::jsonb,
  155, 95, true
),
(
  '00005555-5555-5555-5555-555555555555',
  '22222222-2222-2222-2222-222222222222',
  'bbbb1111-1111-1111-1111-111111111111',
  'Castelar Clasica Doble',
  'Doble carne smash, cheddar, lechuga repollada, tomate, pepinillos y salsa mil islas.',
  'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&q=80',
  11900, 10, true,
  '[]'::jsonb,
  '[{"name":"Simple","price_delta":0},{"name":"Doble","price_delta":2400}]'::jsonb,
  '[{"name":"Pepinillos extra","price":700}]'::jsonb,
  140, 64, true
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO coupons (branch_id, code, discount_percent, min_purchase, applies_to_all, product_ids, active) VALUES
('11111111-1111-1111-1111-111111111111', 'OESTACK15', 15, 15000, true, '[]'::jsonb, true),
('11111111-1111-1111-1111-111111111111', 'BURGER20', 20, 10000, false, '["00001111-1111-1111-1111-111111111111"]'::jsonb, true);

