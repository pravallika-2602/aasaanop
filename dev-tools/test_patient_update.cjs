require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

async function check() {
    const url = process.env.VITE_SUPABASE_URL;
    const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

    // Login as actual patient using the verify-otp edge function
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
        global: {
            headers: { Authorization: `Bearer ${token}` }
        }
    });

    console.log("Attempting UPDATE...");
    const { data: updateData, error: updateErr } = await supabase
        .from('patients')
        .update({ name: 'Test User' })
        .eq('id', user.id)
        .select()
        .single();

    console.log("Update Error:", updateErr, "Data:", updateData);

    console.log("Attempting SELECT...");
    const { data: selData, error: selErr } = await supabase
        .from('patients')
        .select('id, name')
        .eq('id', user.id)
        .single();

    console.log("Select Error:", selErr, "Data:", selData);

}
check();
