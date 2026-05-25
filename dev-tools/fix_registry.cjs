const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

async function sed() {
    const env = fs.readFileSync('.env', 'utf8');
    const url = env.match(/VITE_SUPABASE_URL\s*=\s*["']?(.*?)["']?(\r?\n|$)/)?.[1]?.trim();
    const key = env.match(/SUPABASE_SERVICE_ROLE_KEY\s*=\s*["']?(.*?)["']?(\r?\n|$)/)?.[1]?.trim();

    if (!url || !key) {
        console.error("Missing URL or Key");
        process.exit(1);
    }

    const supabase = createClient(url, key);

    console.log("Finalizing Admin/Hospital Registry...");

    // Ensure Super Admin exists
    await supabase.from('admin_accounts').upsert({
        email: 'admin@aasaanop.in',
        role: 'platform_super_admin'
    }, { onConflict: 'email' });

    // Link Hospital Admin
    await supabase.from('admin_accounts').upsert({
        email: 'vizag.care@aasaanop.in',
        role: 'hospital_admin',
        hospital_id: '88888888-8888-8888-8888-888888888888',
        is_active: true
    }, { onConflict: 'email' });

    console.log("Registry Updated.");
}

sed();
