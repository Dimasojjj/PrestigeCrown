-- Customer notification read-state storage.
CREATE TABLE IF NOT EXISTS public.customer_notification_reads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  notification_key text NOT NULL,
  read_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customer_notification_reads_customer_key_unique
    UNIQUE (customer_id, notification_key)
);

CREATE INDEX IF NOT EXISTS customer_notification_reads_customer_idx
  ON public.customer_notification_reads (customer_id, read_at DESC);

ALTER TABLE public.customer_notification_reads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.customer_notification_reads FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.customer_notification_reads TO service_role;
