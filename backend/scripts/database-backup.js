// Run locally or on a dedicated trusted backup host, never as a public endpoint.
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, rm, mkdir, link, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { encryptArchive, decryptArchive } from './backup-codec.js';
const [action, file, target] = process.argv.slice(2);
const source = process.env.BACKUP_DB_NAME || 'buildflow';
const passphrase = process.env.BACKUP_PASSPHRASE;
const uri = action === 'restore-test' ? process.env.RESTORE_MONGODB_URI : process.env.BACKUP_MONGODB_URI;
const toolEnv = {...process.env};
for (const key of ['BACKUP_MONGODB_URI','RESTORE_MONGODB_URI','BACKUP_PASSPHRASE','MONGODB_URI','JWT_SECRET','RESEND_API_KEY']) delete toolEnv[key];
const validName = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(value);
const check = (condition,message) => { if (!condition) throw new Error(message); };
function completion(child, tool) {
  return new Promise((resolve,reject) => {
    child.once('error',()=>reject(new Error(tool+' could not start. Install MongoDB Database Tools.')));
    child.once('close',code=>code===0?resolve():reject(new Error(tool+' failed. Check database permissions, connection and tool version.')));
  });
}
let temp;
try {
  check(['backup','restore-test','verify'].includes(action) && file,'Usage: npm run db:backup -- <file.bfbak> | npm run db:verify -- <file.bfbak> | npm run db:restore-test -- <file.bfbak> <new-test-db>');
  check(validName(source),'Invalid BACKUP_DB_NAME.');
  check(typeof passphrase==='string' && passphrase.length>=24,'Set BACKUP_PASSPHRASE to a private value of at least 24 characters.');
  if(action!=='verify')check(/^mongodb(?:\+srv)?:\/\//.test(uri||''),action === 'restore-test' ? 'Set RESTORE_MONGODB_URI privately for an isolated test cluster.' : 'Set BACKUP_MONGODB_URI privately.');
  if(action==='restore-test')check(validName(target)&&target!==source&&/^restore_test_[A-Za-z0-9_-]+$/.test(target),'Choose a new isolated database named restore_test_... (never the live database).');
  if(action==='restore-test')check(uri!==process.env.BACKUP_MONGODB_URI,'Use a separate restore-test connection.');
  temp=await mkdtemp(path.join(tmpdir(),'buildflow-backup-'));
  if(action==='backup'){
    const output=path.resolve(file);
    // Only a completed dump is published to the final destination. Refuse overwrite.
    await access(output).then(()=>{throw new Error('Backup destination already exists.');},err=>{if(err.code!=='ENOENT')throw err;});
    await mkdir(path.dirname(output),{recursive:true,mode:0o700});
    const config=path.join(temp,'tools.yml');
    await writeFile(config,'uri: '+JSON.stringify(uri)+'\n',{mode:0o600,flag:'wx'});
    const child=spawn('mongodump',['--config='+config,'--db='+source,'--archive','--gzip'],{stdio:['ignore','pipe','ignore'],windowsHide:true,shell:false,env:toolEnv});
    const pending=path.join(path.dirname(output),'.'+path.basename(output)+'.partial-'+process.pid+'-'+Date.now());
    const jobs=[completion(child,'mongodump'),encryptArchive(child.stdout,pending,passphrase)];
    try {
      await Promise.all(jobs);
      // Refuse collision again before publishing.
      await access(output).then(()=>{throw new Error('Backup destination already exists.');},err=>{if(err.code!=='ENOENT')throw err;});
      await link(pending,output);
      await rm(pending,{force:true});
      console.log('Encrypted backup completed: '+output);
    } catch(error) {child.kill();await Promise.allSettled(jobs);await rm(pending,{force:true});throw error;}
  }else{
    const archive=path.join(temp,'verified.archive.gz');
    await decryptArchive(path.resolve(file),archive,passphrase);
    if(action==='verify')console.log('Backup authentication verified. A separate restore test is still required.');
    else{
      const config=path.join(temp,'tools.yml');await writeFile(config,'uri: '+JSON.stringify(uri)+'\n',{mode:0o600,flag:'wx'});
      // Never drop collections or write to the original namespace. Use a separate test cluster.
      const child=spawn('mongorestore',['--config='+config,'--archive='+archive,'--gzip','--nsInclude='+source+'.*','--nsFrom='+source+'.*','--nsTo='+target+'.*','--nsExclude='+source+'.sessions','--stopOnError'],{stdio:'ignore',windowsHide:true,shell:false,env:toolEnv});
      await completion(child,'mongorestore');
      console.log('Restore test completed into '+target+'. Verify collection counts and sample records in that isolated test database.');
    }
  }
}catch(error){console.error('Backup operation did not complete: '+error.message);process.exitCode=1;}
finally{if(temp)await rm(temp,{recursive:true,force:true});}
