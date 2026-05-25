const fs = require('fs');
const files = [
  'src/modules/doctor/doctor.service.ts',
  'src/modules/doctor/scribe.service.ts'
];

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  // replace: supabase.from('xyz' as never) with (supabase as any).from('xyz')
  content = content.replace(/supabase\s*\n?\s*\.from\('([^']+)' as never\)/g, '(supabase as any).from(\'$1\')');
  // also fix supabase.from('xyz' as any)
  content = content.replace(/supabase\s*\n?\s*\.from\('([^']+)' as any\)/g, '(supabase as any).from(\'$1\')');
  // also fix supabase.from("xyz" as never)
  content = content.replace(/supabase\s*\n?\s*\.from\("([^"]+)" as never\)/g, '(supabase as any).from(\'$1\')');
  // replace: supabase.from('xyz') with (supabase as any).from('xyz') for specific tables if not covered
  content = content.replace(/supabase\s*\n?\s*\.from\('([^']+)'\)/g, '(supabase as any).from(\'$1\')');
  content = content.replace(/supabase\s*\n?\s*\.from\("([^"]+)"\)/g, '(supabase as any).from(\'$1\')');
  // rpc
  content = content.replace(/supabase\s*\n?\s*\.rpc/g, '(supabase as any).rpc');

  fs.writeFileSync(file, content, 'utf8');
}
console.log('Done');
