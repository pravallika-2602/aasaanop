SELECT n.nspname as schema, p.proname as name, pg_get_function_arguments(p.oid) as args FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public';
