-- Ensure Wallets exist for test entities
INSERT INTO public.wallets (entity_id, entity_type, balance)
VALUES 
    ('11111111-1111-1111-1111-111111111111', 'hospital', 25000.00),
    ('22222222-2222-2222-2222-222222222222', 'clinic', 5000.00),
    ('55555555-5555-5555-5555-555555555555', 'patient', 1000.00)
ON CONFLICT (entity_id, entity_type) DO UPDATE SET balance = EXCLUDED.balance;
