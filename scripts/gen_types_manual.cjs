const https = require('https');
const fs = require('fs');

const project = "djpihxmlawigeyqrojgq";
const token = process.env.SUPABASE_ACCESS_TOKEN;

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
            res.on('end', () => {
                try {
                    resolve(JSON.parse(responseBody));
                } catch (e) {
                    resolve({ error: 'Failed to parse JSON', body: responseBody });
                }
            });
        });
        req.on('error', reject);
        req.write(body);
        req.end();
    });
}

async function run() {
    console.log("Fetching table schemas...");
    const query = `
        SELECT 
            table_name, 
            column_name, 
            data_type, 
            is_nullable, 
            column_default
        FROM information_schema.columns 
        WHERE table_schema = 'public'
        ORDER BY table_name, ordinal_position;
    `;
    
    const res = await executeSql(query);
    if (res.error || (res.message && res.message.includes('Failed'))) {
        console.error("Error fetching schema:", res);
        return;
    }

    const tables = {};
    console.log("Response:", JSON.stringify(res).substring(0, 500));
    if (!Array.isArray(res)) {
        console.error("Response is not an array!");
        return;
    }
    res.forEach(col => {
        if (!tables[col.table_name]) tables[col.table_name] = [];
        tables[col.table_name].push(col);
    });

    let ts = "export type Json =\n  | string\n  | number\n  | boolean\n  | null\n  | { [key: string]: Json | undefined }\n  | Json[]\n\n";
    ts += "export type Database = {\n  public: {\n    Tables: {\n";

    for (const [tableName, columns] of Object.entries(tables)) {
        ts += `      ${tableName}: {\n        Row: {\n`;
        columns.forEach(col => {
            let type = "any";
            if (col.data_type === 'text' || col.data_type === 'uuid' || col.data_type === 'character varying') type = "string";
            else if (col.data_type === 'integer' || col.data_type === 'numeric' || col.data_type === 'double precision') type = "number";
            else if (col.data_type === 'boolean') type = "boolean";
            else if (col.data_type === 'timestamp with time zone' || col.data_type === 'timestamp without time zone' || col.data_type === 'date') type = "string";
            else if (col.data_type === 'json' || col.data_type === 'jsonb') type = "Json";
            else if (col.data_type === 'ARRAY') type = "any[]";

            const nullable = col.is_nullable === 'YES' ? ' | null' : '';
            ts += `          ${col.column_name}: ${type}${nullable}\n`;
        });
        ts += `        }\n        Insert: {\n`;
        columns.forEach(col => {
            let type = "any";
            if (col.data_type === 'text' || col.data_type === 'uuid' || col.data_type === 'character varying') type = "string";
            else if (col.data_type === 'integer' || col.data_type === 'numeric' || col.data_type === 'double precision') type = "number";
            else if (col.data_type === 'boolean') type = "boolean";
            else if (col.data_type === 'timestamp with time zone' || col.data_type === 'timestamp without time zone' || col.data_type === 'date') type = "string";
            else if (col.data_type === 'json' || col.data_type === 'jsonb') type = "Json";
            else if (col.data_type === 'ARRAY') type = "any[]";

            const optional = col.is_nullable === 'YES' || col.column_default !== null ? '?' : '';
            const nullable = col.is_nullable === 'YES' ? ' | null' : '';
            ts += `          ${col.column_name}${optional}: ${type}${nullable}\n`;
        });
        ts += `        }\n        Update: {\n`;
        columns.forEach(col => {
            let type = "any";
            if (col.data_type === 'text' || col.data_type === 'uuid' || col.data_type === 'character varying') type = "string";
            else if (col.data_type === 'integer' || col.data_type === 'numeric' || col.data_type === 'double precision') type = "number";
            else if (col.data_type === 'boolean') type = "boolean";
            else if (col.data_type === 'timestamp with time zone' || col.data_type === 'timestamp without time zone' || col.data_type === 'date') type = "string";
            else if (col.data_type === 'json' || col.data_type === 'jsonb') type = "Json";
            else if (col.data_type === 'ARRAY') type = "any[]";

            const nullable = col.is_nullable === 'YES' ? ' | null' : '';
            ts += `          ${col.column_name}?: ${type}${nullable}\n`;
        });
        ts += `        }\n      }\n`;
    }

    ts += "    }\n    Views: {\n      [_ in never]: never\n    }\n    Functions: {\n      [_ in never]: never\n    }\n    Enums: {\n      [_ in never]: never\n    }\n    CompositeTypes: {\n      [_ in never]: never\n    }\n  }\n}\n";

    fs.writeFileSync('src/lib/supabase/types.ts', ts);
    console.log("Types generated successfully!");
}

run();
