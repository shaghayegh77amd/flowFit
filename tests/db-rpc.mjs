// Applies every migration to a fresh, disposable LOCAL PostgreSQL database and runs
// tests/db/student-app.test.sql against it. Never point this at Supabase.
// Usage: FITFLOW_TEST_PG=postgresql://postgres@127.0.0.1:5432/postgres npm run test:db
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const admin=process.env.FITFLOW_TEST_PG;
if(!admin){console.log('SKIP: set FITFLOW_TEST_PG to a local PostgreSQL admin URL to run DB tests');process.exit(0);}
const url=new URL(admin);
if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw new Error('Refusing to run DB tests against a non-local host');
const db=`fitflow_test_${process.pid}`;
const psql=(target,args)=>execFileSync('psql',[target,'-X','-q','-v','ON_ERROR_STOP=1',...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
psql(admin,['-c',`create database ${db}`]);
const target=new URL(admin);target.pathname=`/${db}`;
try{
 psql(target.toString(),['-f',path.join(root,'tests/db/supabase-stubs.sql')]);
 const migrations=fs.readdirSync(path.join(root,'supabase/migrations')).filter(f=>f.endsWith('.sql')).sort();
 for(const f of migrations)psql(target.toString(),['-f',path.join(root,'supabase/migrations',f)]);
 const out=psql(target.toString(),['-At','-f',path.join(root,'tests/db/student-app.test.sql')]);
 console.log(out.trim().split('\n').filter(l=>l.startsWith('PASS')).join('\n')||out);
 console.log(`(${migrations.length} migrations applied to a disposable database)`);
}catch(error){console.error(error.stderr||error.message);process.exitCode=1;}
finally{psql(admin,['-c',`drop database if exists ${db} with (force)`]);}
