export async function attach(page,id){
 await page.evaluate(id=>{
  window.pad={id,connected:true,index:0,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]});
 },id);
 return async (button,pressed)=>page.evaluate(async ([button,pressed])=>{
  window.pad.buttons[button].pressed=pressed;
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
 },[button,pressed]);
}
