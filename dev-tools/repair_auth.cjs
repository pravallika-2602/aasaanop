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

    const accounts = [
        { email: 'murali.clinic@aasaanop.in', password: 'Aasaanop@123' },
        { email: 'admin@hospital.com', password: 'Aasaanop@123' }
    ];

    for (const account of accounts) {
        console.log(`Repairing ${account.email}...`);
        
        // 1. Get the user ID
        const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
        if (listError) {
            console.error("List users error:", listError);
            return;
        }

        const user = users.find(u => u.email === account.email);
        if (!user) {
            console.error(`User ${account.email} not found!`);
            continue;
        }

        // 2. Force password update via Admin API (this bypasses SQL hashing issues)
        const { error: updateError } = await supabase.auth.admin.updateUserById(user.id, {
            password: account.password,
            email_confirm: true
        });

        if (updateError) {
            console.error(`Error repairing ${account.email}:`, updateError);
        } else {
            console.log(`SUCCESS: ${account.email} is now fixed and ready for login.`);
        }
    }
}

repair();
