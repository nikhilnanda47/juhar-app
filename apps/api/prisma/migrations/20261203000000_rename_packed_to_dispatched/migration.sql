-- Rename order status 'packed' → 'dispatched' and the timestamp column packed_at → dispatched_at.
--
-- Business rule change: once a team member marks the order dispatched, the customer can no longer
-- cancel.  'packed' was ambiguous (box packed but still on shelf vs. already handed to the courier);
-- 'dispatched' makes the point-of-no-return clear.

-- ── 0. Drop the old CHECK constraint first ────────────────────────────────────
-- The old rule does not allow 'dispatched', so the data update below would be rejected
-- (error 23514) on any database that already has 'packed' orders. The new rule is added in step 3.
ALTER TABLE "orders"
  DROP CONSTRAINT "chk_orders_status_allowed";

-- ── 1. Data migration ─────────────────────────────────────────────────────────
UPDATE "orders" SET "status" = 'dispatched' WHERE "status" = 'packed';

-- ── 2. Pre-flight check for orders.status ─────────────────────────────────────
-- Verifies no rows were missed by step 1 before we tighten the constraint.
DO $$
DECLARE
  r record;
  n bigint;
  problems text := '';
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      ('orders', 'status', ARRAY['placed','confirmed','dispatched','shipped','delivered','cancelled','return_requested','return_approved','return_rejected','returned','refund_pending','refunded'])
    ) AS t(tbl, col, allowed)
  LOOP
    EXECUTE format('SELECT count(*) FROM %I WHERE NOT (%I = ANY ($1))', r.tbl, r.col) INTO n USING r.allowed;
    IF n > 0 THEN
      problems := problems || format(
        E'\n  %s.%s: %s row(s) with a value outside the allowed list -> SELECT %I, count(*) FROM %I WHERE NOT (%I = ANY (ARRAY[%s])) GROUP BY 1;',
        r.tbl, r.col, n, r.col, r.tbl, r.col, '''' || array_to_string(r.allowed, ''',''') || ''''
      );
    END IF;
  END LOOP;

  IF problems <> '' THEN
    RAISE EXCEPTION E'Cannot update the orders.status CHECK constraint: some rows have unexpected values.%', problems;
  END IF;
END $$;

-- ── 3. CHECK constraint on orders.status ──────────────────────────────────────
ALTER TABLE "orders"
  ADD CONSTRAINT "chk_orders_status_allowed" CHECK ("status" IN (
    'placed','confirmed','dispatched','shipped','delivered',
    'cancelled','return_requested','return_approved','return_rejected',
    'returned','refund_pending','refunded'
  ));

-- ── 4. Column rename ──────────────────────────────────────────────────────────
ALTER TABLE "orders" RENAME COLUMN "packed_at" TO "dispatched_at";
