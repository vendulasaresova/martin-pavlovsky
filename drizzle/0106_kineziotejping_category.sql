-- Kineziotejping becomes a service category of its own (its own section in
-- administrace → Služby, its own bookable slots), next to trénink, výživa
-- and regenerace (masáže). Kept alone in this migration: a new enum value
-- can't be used in the same transaction that adds it (see 0107).
ALTER TYPE "public"."service_category" ADD VALUE IF NOT EXISTS 'kineziotejping';
