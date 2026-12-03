import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
let ts;try{ts=require('typescript')}catch{try{ts=require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript')}catch{console.warn('TypeScript not installed — skipping syntax test.');process.exit(0)}}
const root=path.resolve(import.meta.dirname,'..');let count=0;let invalid=0;
function check(dir){for(const item of fs.readdirSync(dir)){const name=path.join(dir,item);const stat=fs.statSync(name);if(stat.isDirectory()){if(!['node_modules','.next','.git'].includes(item))check(name);continue;}if(!/\.tsx?$/.test(name)||name.endsWith('.d.ts'))continue;const text=fs.readFileSync(name,'utf8');const result=ts.transpileModule(text,{fileName:name,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.Preserve,target:ts.ScriptTarget.ES2022,moduleResolution:ts.ModuleResolutionKind.Bundler,resolveJsonModule:true}});count++;
 for(const d of result.diagnostics||[]){if(d.category===ts.DiagnosticCategory.Error){invalid++;console.error(name,ts.flattenDiagnosticMessageText(d.messageText,' '))}}}}
check(root);if(invalid)process.exit(1);console.log(`PASS: ${count} TS/TSX files parsed with no syntax errors`);
