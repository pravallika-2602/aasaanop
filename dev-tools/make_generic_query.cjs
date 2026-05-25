const fs = require('fs');

const sql = process.argv[2];
if (!sql) {
    console.error("No SQL provided");
    process.exit(1);
}

const body = JSON.stringify({ query: sql });
fs.writeFileSync('generic_query.json', body, 'utf8');
console.log("JSON Body Created");
