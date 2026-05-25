const https = require('https');
const fs = require('fs');

const project = "djpihxmlawigeyqrojgq";
const token = process.env.SUPABASE_ACCESS_TOKEN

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
    const filename = "supabase/migrations/20260423150000_fix_bookings_telemetry.sql";
    const content = fs.readFileSync(filename, 'utf8');
    console.log(`Executing full migration file: ${filename}...`);
    const res = await executeSql(content);
    if (res.message && res.message.includes('Failed to run sql query')) {
        console.error(`FAILED: ${JSON.stringify(res, null, 2)}`);
        process.exit(1);
    }
    console.log("All parts executed successfully!");
}

run();
