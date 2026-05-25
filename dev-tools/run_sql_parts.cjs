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
    const filename = "supabase/migrations/20260310000000_core_schema_sync_vizag.sql";
    const content = fs.readFileSync(filename, 'utf8');
    const statements = content.split(';');

    for (let sql of statements) {
        sql = sql.trim();
        if (!sql) continue;
        console.log(`Executing: ${sql.substring(0, 50)}...`);
        const res = await executeSql(sql);
        if (res.message && res.message.includes('Failed to run sql query')) {
            console.error(`FAILED: ${res.message}`);
            process.exit(1);
        }
    }
    console.log("All parts executed successfully!");
}

run();
