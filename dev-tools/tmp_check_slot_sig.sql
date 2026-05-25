SELECT proname || '(' || pg_get_function_arguments(oid) || ')' FROM pg_proc WHERE proname = 'generate_slots_from_templates';
