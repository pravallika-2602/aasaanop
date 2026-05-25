SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name IN ('hospitals', 'clinics', 'clinic_staff', 'admin_accounts');
