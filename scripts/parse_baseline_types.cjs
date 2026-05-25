const fs = require('fs');

function mapType(sqlType) {
    if (!sqlType) return 'any';
    sqlType = sqlType.toLowerCase().trim();
    if (sqlType.includes('uuid')) return 'string';
    if (sqlType.includes('text') || sqlType.includes('varchar') || sqlType.includes('character')) return 'string';
    if (sqlType.includes('int') || sqlType.includes('numeric') || sqlType.includes('double') || sqlType.includes('real') || sqlType.includes('decimal')) return 'number';
    if (sqlType.includes('bool')) return 'boolean';
    if (sqlType.includes('timestamp') || sqlType.includes('date') || sqlType.includes('time')) return 'string';
    if (sqlType.includes('json')) return 'Json';
    return 'any';
}

const SQL_KEYWORDS = new Set(['NOT', 'NULL', 'DEFAULT', 'PRIMARY', 'KEY', 'CONSTRAINT', 'FOREIGN', 'REFERENCES', 'UNIQUE', 'CHECK', 'ON', 'DELETE', 'CASCADE', 'SET', 'TIMESTAMPTZ', 'TIMESTAMP', 'WITH', 'TIME', 'ZONE']);

async function run() {
    console.log("Parsing baseline.sql with cleaned columns...");
    
    const sql = fs.readFileSync('supabase/migrations/20240424000000_baseline.sql', 'utf8');
    
    const tables = {};
    
    const tableRegex = /CREATE TABLE\s+(?:IF NOT EXISTS\s+)?(?:public\.)?([a-zA-Z0-9_]+)\s*\(([\s\S]+?)\);/gi;
    let match;
    while ((match = tableRegex.exec(sql)) !== null) {
        const tableName = match[1];
        const columnsText = match[2];
        if (!tables[tableName]) tables[tableName] = { columns: {}, relationships: [] };
        
        columnsText.split('\n').forEach(line => {
            line = line.trim().replace(/,$/, '');
            if (!line || line.startsWith('--')) return;
            
            const inlineFk = /([a-zA-Z0-9_]+)\s+([a-zA-Z0-9_]+)\s+REFERENCES\s+(?:public\.)?([a-zA-Z0-9_]+)\s*\(([a-zA-Z0-9_]+)\)/i.exec(line);
            if (inlineFk) {
                const [_, col, type, targetTable, targetCol] = inlineFk;
                if (!SQL_KEYWORDS.has(col.toUpperCase())) {
                    tables[tableName].columns[col] = { 
                        type: mapType(type), 
                        nullable: !line.toUpperCase().includes('NOT NULL'),
                        hasDefault: line.toUpperCase().includes('DEFAULT')
                    };
                    tables[tableName].relationships.push({
                        foreignKeyName: `${tableName}_${col}_fkey`,
                        columns: [col],
                        isOneToOne: false,
                        referencedRelation: targetTable,
                        referencedColumns: [targetCol]
                    });
                }
                return;
            }

            if (/^(PRIMARY KEY|CONSTRAINT|FOREIGN KEY|UNIQUE|CHECK|INDEX)/i.test(line)) {
                const tableFk = /FOREIGN KEY\s*\(([a-zA-Z0-9_]+)\)\s*REFERENCES\s+(?:public\.)?([a-zA-Z0-9_]+)\s*\(([a-zA-Z0-9_]+)\)/i.exec(line);
                if (tableFk) {
                    const [_, col, targetTable, targetCol] = tableFk;
                    tables[tableName].relationships.push({
                        foreignKeyName: `${tableName}_${col}_fkey`,
                        columns: [col],
                        isOneToOne: false,
                        referencedRelation: targetTable,
                        referencedColumns: [targetCol]
                    });
                }
                return;
            }
            
            const parts = line.split(/\s+/);
            if (parts.length < 2) return;
            
            const name = parts[0].replace(/"/g, '');
            const type = parts[1].toLowerCase();
            
            if (!SQL_KEYWORDS.has(name.toUpperCase())) {
                tables[tableName].columns[name] = { 
                    type: mapType(type), 
                    nullable: !line.toUpperCase().includes('NOT NULL'),
                    hasDefault: line.toUpperCase().includes('DEFAULT')
                };
            }
        });
    }
    
    // ALTER TABLE extraction
    const alterRegex = /ALTER TABLE\s+(?:IF NOT EXISTS\s+)?(?:public\.)?([a-zA-Z0-9_]+)\s+ADD\s+(?:COLUMN\s+)?(?:IF NOT EXISTS\s+)?([a-zA-Z0-9_]+)\s+([a-zA-Z0-9_]+)/gi;
    while ((match = alterRegex.exec(sql)) !== null) {
        const tableName = match[1];
        const colName = match[2];
        const type = match[3].toLowerCase();
        if (!tables[tableName]) tables[tableName] = { columns: {}, relationships: [] };
        if (SQL_KEYWORDS.has(colName.toUpperCase())) continue;

        const statementEnd = sql.indexOf(';', match.index);
        const statement = sql.substring(match.index, statementEnd).toUpperCase();
        tables[tableName].columns[colName] = {
            type: mapType(type),
            nullable: !statement.includes('NOT NULL'),
            hasDefault: statement.includes('DEFAULT')
        };
        const fkMatch = /REFERENCES\s+(?:public\.)?([a-zA-Z0-9_]+)\s*\(([a-zA-Z0-9_]+)\)/i.exec(statement);
        if (fkMatch) {
            tables[tableName].relationships.push({
                foreignKeyName: `${tableName}_${colName}_fkey`,
                columns: [colName],
                isOneToOne: false,
                referencedRelation: fkMatch[1],
                referencedColumns: [fkMatch[2]]
            });
        }
    }
    
    // Function extraction
    const functions = {};
    const funcRegex = /CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+(?:public\.)?([a-zA-Z0-9_]+)\s*\(([\s\S]*?)\)\s+RETURNS\s+([\s\S]+?)\s+AS\s+\$\$/gi;
    while ((match = funcRegex.exec(sql)) !== null) {
        const funcName = match[1];
        const argsText = match[2];
        const args = {};
        argsText.split(',').forEach(arg => {
            arg = arg.trim();
            if (!arg) return;
            const parts = arg.split(/\s+/);
            let name, type;
            if (['in', 'out', 'inout'].includes(parts[0].toLowerCase())) {
                name = parts[1];
                type = parts[2];
            } else {
                name = parts[0];
                type = parts[1];
            }
            if (name && type) args[name.replace(/"/g, '')] = mapType(type);
        });
        functions[funcName] = args;
    }

    let ts = "export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];\n\n";
    ts += "export type Database = {\n  public: {\n    Tables: {\n";
    for (const [tableName, info] of Object.entries(tables)) {
        ts += `      ${tableName}: {\n        Row: {\n`;
        for (const [name, colInfo] of Object.entries(info.columns)) {
            ts += `          ${name}: ${colInfo.type}${colInfo.nullable ? ' | null' : ''}\n`;
        }
        ts += `        }\n        Insert: {\n`;
        for (const [name, colInfo] of Object.entries(info.columns)) {
            const optional = colInfo.nullable || colInfo.hasDefault ? '?' : '';
            ts += `          ${name}${optional}: ${colInfo.type}${colInfo.nullable ? ' | null' : ''}\n`;
        }
        ts += `        }\n        Update: {\n`;
        for (const [name, colInfo] of Object.entries(info.columns)) {
            ts += `          ${name}?: ${colInfo.type}${colInfo.nullable ? ' | null' : ''}\n`;
        }
        ts += `        }\n        Relationships: [\n`;
        const seenFks = new Set();
        for (const rel of info.relationships) {
            const key = `${rel.columns.join(',')}-${rel.referencedRelation}`;
            if (seenFks.has(key)) continue;
            seenFks.add(key);
            ts += `          {\n`;
            ts += `            foreignKeyName: "${rel.foreignKeyName}"\n`;
            ts += `            columns: ["${rel.columns.join('", "')}"]\n`;
            ts += `            isOneToOne: ${rel.isOneToOne}\n`;
            ts += `            referencedRelation: "${rel.referencedRelation}"\n`;
            ts += `            referencedColumns: ["${rel.referencedColumns.join('", "')}"]\n`;
            ts += `          },\n`;
        }
        ts += `        ]\n      }\n`;
    }
    ts += "    }\n    Views: { [_ in never]: never }\n    Functions: {\n";
    for (const [funcName, args] of Object.entries(functions)) {
        ts += `      ${funcName}: {\n        Args: {\n`;
        for (const [name, type] of Object.entries(args)) {
            ts += `          ${name}: ${type}\n`;
        }
        ts += `        }\n        Returns: any\n      }\n`;
    }
    ts += "    }\n    Enums: { [_ in never]: never }\n    CompositeTypes: { [_ in never]: never }\n  }\n}\n";

    fs.writeFileSync('src/lib/supabase/types.ts', ts);
    console.log(`Parsed ${Object.keys(tables).length} tables and ${Object.keys(functions).length} functions.`);
}

run();
