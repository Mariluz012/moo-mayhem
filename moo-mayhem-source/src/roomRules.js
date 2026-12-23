// Shared pick lists keep host controls and server limits in sync.
import {maps} from './duel.js';
export const scored=mode=>mode===2||mode===3;
export const lastMap=mode=>24+(scored(mode)?maps.length:0);
export const defaultTimes=[480,420,180,180,100,180];
export const roundTimes=[30,60,90,100,...Array.from({length:29},(_,i)=>120+60*i)];
export const timeLabel=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
export const scores=Array.from({length:100},(_,i)=>i+1);
export function canSet(mode,key,value){
 if(!Number.isInteger(value))return false;
 if(key==='stage')return value>0&&value<=lastMap(mode);
 if(key==='seconds')return roundTimes.includes(value);
 return key==='goal'&&scored(mode)&&scores.includes(value);
}
