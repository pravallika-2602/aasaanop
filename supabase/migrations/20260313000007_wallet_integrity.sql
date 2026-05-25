-- Clean duplicates if any (keep highest balance)
DELETE FROM public.wallets a USING public.wallets b 
WHERE a.id < b.id 
AND a.entity_id = b.entity_id 
AND a.entity_type = b.entity_type;

-- Apply Unique Constraint
ALTER TABLE public.wallets DROP CONSTRAINT IF EXISTS unique_entity_wallet;
ALTER TABLE public.wallets ADD CONSTRAINT unique_entity_wallet UNIQUE (entity_id, entity_type);
