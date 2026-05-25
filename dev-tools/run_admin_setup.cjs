const https = require('https');
const fs = require('fs');

const project = "djpihxmlawigeyqrojgq";
const token = process.env.SUPABASE_TOKEN;

async function executeSql(query) {
    return new Promise((resolve, reject) => {
        const body = JSON.stringify({ query });
        const options = {
            hostname: 'api.supabase.com',
            path: `/v1/projects/${project}/database/query`,
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(body)
            }
        };

        const req = https.request(options, (res) => {
            let responseBody = '';
            res.on('data', d => responseBody += d);
            res.on('end', () => resolve(JSON.parse(responseBody)));
        });
        req.on('error', reject);
        req.write(body);
        req.end();
    });
}

async function run() {
    const files = [
        "supabase/migrations/20260309000000_vizag_demo_data.sql",
        "supabase/migrations/20260309100000_clinic_demo_data.sql",
        "supabase/migrations/20260310000003_admin_system_core.sql",
        "supabase/migrations/20260310000004_admin_demo_seeding.sql"
    ];

    for (const file of files) {
        console.log(`--- Processing ${file} ---`);
        const content = fs.readFileSync(file, 'utf8');
        const res = await executeSql(content);
        if (res.message && res.message.includes("Failed to run sql query")) {
            console.error(`ERROR in ${file}: ${res.message}`);
        } else {
            console.log(`SUCCESS: ${file}`);
        }
    }
}

run();
