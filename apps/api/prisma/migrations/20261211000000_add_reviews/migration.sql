CREATE TABLE "reviews" (
  "id"          UUID        NOT NULL DEFAULT gen_random_uuid(),
  "product_id"  UUID        NOT NULL,
  "user_id"     UUID        NOT NULL,
  "order_id"    UUID,
  "rating"      INTEGER     NOT NULL,
  "title"       VARCHAR(100),
  "body"        TEXT,
  "status"      VARCHAR(20) NOT NULL DEFAULT 'published',
  "created_at"  TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"  TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT "reviews_pkey"              PRIMARY KEY ("id"),
  CONSTRAINT "reviews_product_user_key"  UNIQUE ("product_id", "user_id"),
  CONSTRAINT "reviews_rating_check"      CHECK ("rating" BETWEEN 1 AND 5)
);

CREATE INDEX "reviews_product_id_status_created_at_idx" ON "reviews" ("product_id", "status", "created_at" DESC);
CREATE INDEX "reviews_user_id_idx"                       ON "reviews" ("user_id");

ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE,
  ADD CONSTRAINT "reviews_user_id_fkey"   FOREIGN KEY ("user_id")    REFERENCES "users"("id"),
  ADD CONSTRAINT "reviews_order_id_fkey"  FOREIGN KEY ("order_id")   REFERENCES "orders"("id");
