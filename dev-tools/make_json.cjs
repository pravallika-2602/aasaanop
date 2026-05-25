const fs = require('fs');
const sql = fs.readFileSync('supabase/migrations/20260309100000_clinic_demo_data.sql', 'utf8');
const body = JSON.stringify({ query: sql });
fs.writeFileSync('migration_body.json', body, 'utf8');
console.log("JSON Body Created");
