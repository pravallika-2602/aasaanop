const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

async function check() {
    const env = fs.readFileSync('.env', 'utf8');
    const strMatchUrl = env.match(/VITE_SUPABASE_URL="(.*?)"/) || env.match(/VITE_SUPABASE_URL=(.*)/);
    const strMatchKey = env.match(/VITE_SUPABASE_PUBLISHABLE_KEY="(.*?)"/) || env.match(/VITE_SUPABASE_PUBLISHABLE_KEY=(.*)/);

    const url = strMatchUrl[1];
    const key = strMatchKey[1];

    const authRes = await fetch(`${url}/functions/v1/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': key },
        body: JSON.stringify({ phone: '9999999999', otp: '123456', role: 'patient' })
    });

    const authData = await authRes.json();
    if (!authData.token) {
        console.log("Auth Failed:", authData);
        return;
    }

    const token = authData.token;
    const user = authData.user;
    console.log("Logged in patient ID:", user.id);

    const supabase = createClient(url, key, {
        global: { headers: { Authorization: `Bearer ${token}` } }
    });

    console.log("Attempting UPDATE...");
    const { data: updateData, error: updateErr } = await supabase
        .from('patients')
        .update({ name: 'Test User' })
        .eq('id', user.id)
        .select('id, name')
        .single();

    console.log("Update Error:", updateErr, "Data:", updateData);
}
check();
