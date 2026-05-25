-- Final Diagnostic & Fix Path
-- 1. List all existing emails to verify what's actually in Auth
SELECT email, role, aud, created_at 
FROM auth.users;

-- 2. Verify pgcrypto visibility
SELECT count(*) FROM pg_extension WHERE extname = 'pgcrypto';

-- 3. Check for specific murali record with fuzzy search
SELECT email FROM auth.users WHERE email LIKE '%murali%';
