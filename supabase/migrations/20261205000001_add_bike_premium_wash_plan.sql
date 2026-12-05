-- Bike (2W) plan: "Premium Wash", kept separate from the car plans.
-- Uses a new id (...0005). The old 2W plan id (...0004) is now an inactive car plan,
-- "Interior + Exterior + Detailing", referenced by existing bookings, so it is left alone.
-- The mobile app finds the bike plan by the name "Premium Wash", so it keeps working.
-- Prices per body type: scooter 169, bike 169, sport_bike 199, cruiser 219.
-- Idempotent: safe to run more than once. Does not touch the car plans or their prices.

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS vehicle_type TEXT,
  ADD COLUMN IF NOT EXISTS body_type TEXT;

INSERT INTO public.services (id, name, description, category, vehicle_type, base_price, duration_minutes, popular, is_active)
VALUES (
  '10000000-0000-0000-0000-000000000005',
  'Premium Wash',
  'Complete bike care & foam wash',
  '2w_wash',
  '2W',
  169,
  45,
  true,
  true
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  vehicle_type = EXCLUDED.vehicle_type,
  base_price = EXCLUDED.base_price,
  popular = EXCLUDED.popular,
  is_active = EXCLUDED.is_active,
  updated_at = NOW();

INSERT INTO public.service_prices (service_id, vehicle_type, price)
VALUES
  ('10000000-0000-0000-0000-000000000005', 'scooter', 169),
  ('10000000-0000-0000-0000-000000000005', 'bike', 169),
  ('10000000-0000-0000-0000-000000000005', 'sport_bike', 199),
  ('10000000-0000-0000-0000-000000000005', 'cruiser', 219)
ON CONFLICT (service_id, vehicle_type) DO UPDATE SET price = EXCLUDED.price;

NOTIFY pgrst, 'reload schema';
