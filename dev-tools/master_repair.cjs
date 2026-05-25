const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

async function repair() {
    const env = fs.readFileSync('.env', 'utf8');
    const url = env.match(/VITE_SUPABASE_URL\s*=\s*["']?(.*?)["']?(\r?\n|$)/)?.[1]?.trim() || 'https://api.aasaanop.com';
    const serviceKey = env.match(/SUPABASE_SERVICE_ROLE_KEY\s*=\s*["']?(.*?)["']?(\r?\n|$)/)?.[1]?.trim();

    if (!serviceKey) {
        console.error("ERROR: SUPABASE_SERVICE_ROLE_KEY not found in .env");
        return;
    }

    const supabase = createClient(url, serviceKey);

    const testAccounts = [
        {
            email: 'murali.clinic@aasaanop.in',
            password: 'Aasaanop@123',
            id: 'a1111111-1111-1111-1111-111111111111',
            role: 'clinic',
            full_name: 'Staff Murali',
            meta: { clinic_id: 'c1111111-1111-1111-1111-111111111111' }
        },
        {
            email: 'admin@hospital.com',
            password: 'Aasaanop@123',
            id: 'b2222222-2222-2222-2222-222222222222',
            role: 'platform_admin',
            full_name: 'Hospital Admin',
            meta: {}
        }
    ];

    for (const acc of testAccounts) {
        console.log(`--- Recreating ${acc.email} ---`);

        // Create fresh via Official Admin API
        // This handles hashing, identity, and instance_id automatically!
        const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
            id: acc.id,
            email: acc.email,
            password: acc.password,
            email_confirm: true,
            app_metadata: { 
                role: acc.role,
                provider: 'email',
                providers: ['email']
            },
            user_metadata: {
                full_name: acc.full_name,
                ...acc.meta
            }
        });

        if (createError) {
            console.error(`FAILED to create ${acc.email}:`, createError.message);
            console.log("Tip: If you get a 'Database error', run the total_wipe_auth.sql script again.");
        } else {
            console.log(`SUCCESS: ${newUser.user.email} is now operational with ID ${newUser.user.id}`);
            
            // 3. Ensure Registry sync (clinic_staff / admin_accounts)
            if (acc.role === 'clinic') {
                await supabase.from('clinic_staff').upsert({
                    id: acc.id,
                    clinic_id: acc.meta.clinic_id,
                    phone: '9876543210',
                    name: acc.full_name,
                    role: 'clinic',
                    is_active: true
                });
                console.log("Registry: Clinic Staff updated.");
            } else {
                await supabase.from('admin_accounts').upsert({
                    email: acc.email,
                    role: acc.role,
                    is_active: true
                });
                console.log("Registry: Admin Account updated.");
            }
        }
    }
    
    console.log("\n--- REPAIR COMPLETE ---");
    console.log("You can now log in at the portal.");
}

repair();
