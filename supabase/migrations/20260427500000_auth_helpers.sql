-- Helper function to search auth.users by phone without listUsers() pagination limits
CREATE OR REPLACE FUNCTION get_user_id_by_phone(p_phone text)
RETURNS uuid AS $$
  SELECT id FROM auth.users WHERE phone = p_phone OR phone = '+91' || p_phone LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER;

-- Helper function to search auth.users by email
CREATE OR REPLACE FUNCTION get_user_id_by_email(p_email text)
RETURNS uuid AS $$
  SELECT id FROM auth.users WHERE email = p_email LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER;

-- Grant execution to service_role (and anon if we want but better stay service_role)
GRANT EXECUTE ON FUNCTION get_user_id_by_phone(text) TO service_role;
GRANT EXECUTE ON FUNCTION get_user_id_by_email(text) TO service_role;
