import {bosses,mastery,rushUnlock,stageGoal,totalStages,upgrades,weaponUnlocks} from './campaign.js';

export const MAX_SAVE_BYTES=64*1024;
const format='moo-mayhem',version=2;
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function check(valid,message){
  if(!valid)throw new Error(message);
}
function integer(value,label,max=Number.MAX_SAFE_INTEGER){
  check(Number.isSafeInteger(value)&&value>=0&&value<=max,'Invalid '+label+' in backup.');
  return value;
}
function list(values,label,length,validate){
  check(Array.isArray(values)&&values.length===length,'Invalid '+label+' list in backup.');
  return Array.from(values,validate);
}

// Build a new, allowlisted save so imported settings and arbitrary extra
// properties never become part of the live campaign object.
function validate(data,best,dev){
  check(object(data)&&object(data.rush),'Missing campaign data.');
  integer(best,'best score');
  const cleared=integer(data.cleared,'stage count',totalStages);
  const coins=integer(data.coins,'coin balance');
  const preferred=integer(data.preferred,'starting weapon',weaponUnlocks.length-1);
  check(dev||weaponUnlocks[preferred]<=cleared,'Starting weapon is locked.');
  const ranks=list(data.ranks,'upgrade',upgrades.length,(rank,i)=>{
    const [name,,,max,gate=0]=upgrades[i];
    integer(rank,name+' rank',max);
    check(dev||!rank||gate<=cleared,name+' is still locked.');
    return rank;
  });
  const kills=list(data.kills,'weapon mastery',mastery.length,(count,i)=>{
    integer(count,'weapon KOs',mastery[i].kills);
    check(dev||!count||weaponUnlocks[i]<=cleared,'KOs on a locked weapon.');
    return count;
  });
  if(dev)check(typeof data.masterAll==='boolean','Missing dev mastery setting.');
  else check(!('masterAll' in data),'Dev progress cannot replace a normal save.');

  const stars=list(data.stars,'star',totalStages,(mask,i)=>{
    integer(mask,'star award',7);
    check(mask===0||(mask&1),'Extra stars require a stage clear.');
    check(dev||Boolean(mask)===(i<cleared),'Stars do not match campaign progress.');
    return mask;
  });
  const times=list(data.times,'time',totalStages,(ms,i)=>{
    integer(ms,'stage time',86400000);
    // Legacy clears have a clear star but no recorded time.
    check(!ms||stars[i],'Stage time without a clear.');
    check(Boolean(stars[i]&2)===(ms>0&&ms<=stageGoal(i+1)*1000),'Time and speed star do not match.');
    return ms;
  });
  const bounties=list(data.bounties,'bounty',totalStages,(done,i)=>{
    check(typeof done==='boolean'&&(dev||!done||i<=cleared),'Invalid bounty result.');
    return done;
  });
  const bells=list(data.bells,'bell hunt',totalStages,(done,i)=>{
    check(typeof done==='boolean','Invalid bell hunt result.');
    // A hunt is banked at the third pickup, even if the run ends in defeat.
    check(dev||!done||i<=cleared,'Bell hunt on a locked stage.');
    return done;
  });
  const rush={
    best:integer(data.rush.best,'rush time',86400000),
    won:integer(data.rush.won,'rush wins',999999),
    waves:integer(data.rush.waves,'rush wave count',bosses.length),
    score:integer(data.rush.score,'rush score')
  };
  check(dev||cleared>=rushUnlock||!Object.values(rush).some(Boolean),'Boss Rush is still locked.');
  check(Boolean(rush.best)===Boolean(rush.won)&&Boolean(rush.won)===(rush.waves===bosses.length),
    'Inconsistent Boss Rush results.');
  return {best,data:{coins,cleared,ranks,preferred,kills,...(dev?{masterAll:data.masterAll}:{}),stars,rush,times,bells,bounties}};
}

export function exportSave(progress,best){
  const {dev,data}=progress;
  check(typeof dev==='boolean','Unknown campaign mode.');
  return JSON.stringify({format,version,mode:dev?'dev':'normal',...validate(data,best,dev)},null,2);
}

export function readSave(text,dev=false){
  check(typeof text==='string','Choose a Moo Mayhem backup.');
  check(text.length<=MAX_SAVE_BYTES&&new TextEncoder().encode(text).length<=MAX_SAVE_BYTES,
    'Backup exceeds 64 KB.');
  let file;
  try{file=JSON.parse(text.replace(/^\uFEFF/,''))}
  catch{throw new Error('Backup is not valid JSON.')}
  check(object(file)&&file.format===format,'Choose a Moo Mayhem backup.');
  if(file.version===1&&object(file.data)){
    file.data.bounties=Array(totalStages).fill(false);
    file.version=version;
  }
  check(file.version===version,'Unsupported backup version.');
  check(typeof dev==='boolean'&&file.mode===(dev?'dev':'normal'),
    dev?'Choose a dev backup.':'Choose a normal campaign backup.');
  return validate(file.data,file.best,dev);
}
