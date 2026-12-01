-- Extend Concierge request categories while preserving legacy values.
ALTER TABLE public.conversations
  DROP CONSTRAINT IF EXISTS conversations_request_category_check;

ALTER TABLE public.conversations
  ADD CONSTRAINT conversations_request_category_check
  CHECK (
    request_category IS NULL
    OR request_category = ANY (
      ARRAY[
        'configuration',
        'enquiry',
        'auction_support',
        'account_support',
        'general_support'
      ]::text[]
    )
  );

CREATE INDEX IF NOT EXISTS conversations_category_created_at_idx
  ON public.conversations (request_category, created_at DESC);
