-- Audit Identity Structure
SELECT 
    user_id, 
    provider, 
    provider_id, 
    identity_data->>'email' as email_in_data,
    email as generated_email_col
FROM auth.identities
WHERE user_id IN (
    SELECT id FROM auth.users WHERE email IN ('admin@hospital.com', 'murali.clinic@aasaanop.in')
);
