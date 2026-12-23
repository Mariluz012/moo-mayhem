import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campaign,mastery,totalStages,upgrades} from '../src/campaign.js';
import {exportSave,readSave,MAX_SAVE_BYTES} from '../src/backups.js';

const fixture=dev=>JSON.parse(exportSave(campaign(dev),0));
function rejectChange(change,match,dev=false){
  const file=fixture(dev);
  change(file.data,file);
  assert.throws(()=>readSave(JSON.stringify(file),dev),match);
}

test('Normal and dev data, including empty saves, round-trip only in their own mode',()=>{
  for(const dev of [false,true]){
    const p=campaign(dev);
    for(const best of [0,5400]){
      if(best&&dev){
        p.tune(true);
        p.win(totalStages,42,1);
        p.hunt(17);
        p.equip(4);
      }
      const text=exportSave(p,best), saved=readSave(text,dev);
      assert.deepEqual(saved,{best,data:p.data});
      assert.notEqual(saved.data.ranks,p.data.ranks);
      assert.throws(()=>readSave(text,!dev),/Choose a/);
    }
  }
});

test('Old clears, earned upgrades, selected weapon, mastery and Rush records survive a transfer',()=>{
  const p=campaign();
  p.win(1);
  p.win(2,116,6);
  p.win(2,48,7);
  for(let i=3;i<=18;i++)p.win(i,60.1,2);
  p.hunt(19);
  p.equip(4);
  p.buy(10);
  p.buy(11);
  for(let i=0;i<mastery[4].kills;i++)p.credit(4);
  p.finishRush(6,78.46,7100);
  assert.deepEqual(readSave(exportSave(p,5200)),{best:5200,data:p.data});
});

test('Rejects oversized, malformed, incomplete and unrecognized files',()=>{
  const text=exportSave(campaign(),0);
  assert.equal(readSave(text.padEnd(MAX_SAVE_BYTES)).best,0);
  assert.throws(()=>readSave(text.padEnd(MAX_SAVE_BYTES+1)),/64 KB/);
  assert.throws(()=>readSave('☺'.repeat(24000)),/64 KB/);
  for(const invalid of [undefined,'{','null','[]','{}','{"mode":"normal"}'])assert.throws(()=>readSave(invalid));
  rejectChange((_,f)=>f.version++,/version/);
  rejectChange((_,f)=>delete f.best,/score/);
  for(const key of Object.keys(fixture(false).data))rejectChange(d=>delete d[key],Error);
  rejectChange(d=>delete d.rush.score,/score/);
  rejectChange(d=>delete d.masterAll,/mastery/,true);
  assert.throws(()=>readSave(text.replace('"best": 0','"best": 1e400')),/best score/);
});

test('Rejects impossible equipment, non-integer balances, and fabricated progress on locked stages',()=>{
  for(const value of [-1,0.2,Number.MAX_SAFE_INTEGER+1,'1',null,false,{}])rejectChange(d=>d.coins=value,/coin balance/);
  for(const [i,u] of upgrades.entries()){
    rejectChange(d=>d.ranks[i]=u[3]+1,/rank/);
    if(u[4])rejectChange(d=>d.ranks[i]=1,/locked/);
  }
  rejectChange(d=>d.ranks.pop(),/upgrade/);
  rejectChange(d=>d.masterAll=true,/Dev progress/);
  rejectChange(d=>d.preferred=2,/locked/);
  rejectChange(d=>d.kills[2]=1,/locked/);
  rejectChange(d=>d.kills[1]=mastery[1].kills+1,/KOs/);
  rejectChange(d=>d.bells[1]=true,/locked/);
  rejectChange(d=>d.bells[0]=1,/bell hunt/);
  rejectChange(d=>d.stars[0]=2,/clear/);
  rejectChange(d=>d.cleared=2,/Stars/);
  rejectChange(d=>d.times[1]=1,/without a clear/);
  rejectChange(d=>d.rush.score=50,/locked/);
  rejectChange(d=>d.rush.won=1,/Inconsistent/,true);
});

test('Extra fields, practice toggles, and prototype-shaped keys cannot leak into imports or exports',()=>{
  const p=campaign(), before=JSON.parse(exportSave(p,10));
  p.data.safe=true;
  p.data.rush.unknown='untrusted';
  assert.deepEqual(JSON.parse(exportSave(p,10)),before);
  const text=JSON.stringify(before).replace('"coins":0','"coins":0,"__proto__":{"safe":true},"ammo":true');
  const imported=readSave(text);
  assert.deepEqual(imported,{best:10,data:before.data});
  assert.equal(imported.data.safe,undefined);
});

test('Bounties migrate from v1 and cannot be credited on locked stages',()=>{
 const old=fixture(false);old.version=1;delete old.data.bounties;
 assert.deepEqual(readSave(JSON.stringify(old)).data.bounties,Array(totalStages).fill(false));
 rejectChange(d=>d.bounties[1]=true,/bounty/);
 rejectChange(d=>d.bounties[0]=1,/bounty/);
 const current=fixture(false);current.data.bounties[0]=true;
 assert.equal(readSave(JSON.stringify(current)).data.bounties[0],true);
});
