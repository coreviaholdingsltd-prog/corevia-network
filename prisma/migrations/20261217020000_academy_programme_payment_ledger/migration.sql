-- Add a distinct ledger classification for parent Academy package revenue.
-- Existing wallet and individual course payment types remain unchanged.
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'ACADEMY_PROGRAMME_PAYMENT';
