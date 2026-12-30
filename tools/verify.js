import {readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve,dirname,relative,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=process.cwd();
const seen=new Set();
function check(file){
  if(seen.has(file))return;
  seen.add(file);
  const name=relative(root,file);
  assert(!name.startsWith('..'+sep)&&statSync(file).isFile(),name);
  if(!/\.(js|html|json)$/.test(file))return;
  const source=readFileSync(file,'utf8');
  if(file.endsWith('.js'))execFileSync(process.execPath,['--check',file],{stdio:'inherit'});
  if(file.endsWith('.json')){
    JSON.parse(source);
    for(const [,asset] of source.matchAll(/"(assets\/[^"]+)"/g))check(resolve(root,asset));
    return;
  }
  for(const [,path] of source.matchAll(/['"](\.{1,2}\/[^'"?\s]+\.(?:js|json|css))(?:\?[^'"]*)?['"]/g)){
    check(resolve(dirname(file),path));
  }
}
check(resolve('index.html'));
for(const dir of ['data','engine','scenes']){
  for(const path of readdirSync(dir,{recursive:true}))if(/\.(js|json)$/.test(path))check(resolve(dir,path));
}
console.log('Checked '+seen.size+' local files, including script syntax and literal resource paths.');
