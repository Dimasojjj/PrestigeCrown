-- Add non-real sender details for the auction deposit UI.
-- These fixed values are placeholders only and must not contain real bank information.
ALTER TABLE public.auction_deposits
  ADD COLUMN IF NOT EXISTS sender_name text NOT NULL DEFAULT 'Pengirim Dummy',
  ADD COLUMN IF NOT EXISTS sender_account_number text NOT NULL DEFAULT '000000000000';
