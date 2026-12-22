// The title is drawn as two rows of custom block letters with stepped bevels.
const ink = '#1b1425';
function titleLine(letters,id,front,side,decals,bevel) {
  const shapes = letters.map(([x,path])=>'<path transform="translate('+x+' 0)" d="'+path+'" fill-rule="evenodd"/>').join('');
  let result = '<defs><g id="'+id+'">'+shapes+'</g><clipPath id="c'+id+'">'+shapes.replaceAll('fill-rule','clip-rule')+'</clipPath></defs>';
  const paint=(dy,fill,stroke=fill,sw=0,dx=0)=>'<use href="#'+id+'" transform="translate('+dx+' '+dy+')" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
  for (let i=5;i>=0;i--) result+=paint(i,ink,ink,4.8);
  for (let i=4;i>=0;i--) result+=paint(i,side);
  result+=paint(0,bevel);
  return result+'<g clip-path="url(#c'+id+')">'+paint(1.35,front)+decals+'</g>';
}
export function logo(){
 const moo = [[18,'M0 36V0H11V4H14V8H17V12H20V8H23V4H26V0H37V36H26V18H23V22H20V26H17V22H14V18H11V36Z'],
 ...[58,95].map(x=>[x,'M0 5H3V2H6V0H28V2H31V5H34V31H31V34H28V36H6V34H3V31H0ZM11 10V26H13V28H21V26H23V10H21V8H13V10Z'])];
 const M='M0 28V0H8V3H10V6H12V9H14V6H16V3H18V0H26V28H18V14H16V17H14V20H12V17H10V14H8V28Z';
 const chaos = [[2,M],[30,'M0 28V6H2V3H4V0H18V3H20V6H22V28H14V20H8V28ZM8 8V14H14V8H13V6H9V8Z'],
 [54,'M0 0H8V9H10V12H12V9H14V0H22V11H20V14H17V17H15V28H7V17H5V14H2V11H0Z'],
 [78,'M0 0H8V10H14V0H22V28H14V17H8V28H0Z'],[102,'M0 0H20V7H8V11H18V17H8V21H20V28H0Z'],[124,M]];
 const spots='<path fill="#262234" d="M14 -1H29V4H27V7H23V10H18V7H14ZM39 37V32H42V28H46V25H52V29H56V37ZM65 1V6H62V10H60V13H56V-1H66ZM76 40V35H79V32H84V29H88V24H94V39ZM111 -2V3H114V7H118V9H122V14H128V11H132V-2Z"/><path fill="#40384a" d="M18 0H29V2H18ZM111 0H124V2H111Z"/><path fill="#d9dfea" d="M16 33H23V31H26V33H32V38H16ZM59 29H62V32H65V33H75V37H58ZM94 27H99V31H102V33H112V37H94ZM121 22H126V19H132V26H121Z"/>';
 const shine='<path fill="#ff9d18" d="M0 22H12V25H19V23H28V24H39V26H55V23H64V21H72V25H87V23H104V21H109V24H125V22H133V25H145V23H152V30H0Z"/><path fill="#ffec81" d="M3 1H6V4H3ZM33 5H36V8H33ZM82 1H85V4H82ZM105 2H111V4H105ZM143 2H146V4H143Z"/>';
 return `<svg class="logo" role="img" aria-label="Moo Mayhem" viewBox="-4 -5 160 86" xmlns="http://www.w3.org/2000/svg">
  <defs>
   <linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffeb61"/><stop offset=".54" stop-color="#ffcf24"/><stop offset=".55" stop-color="#ffbd12"/><stop offset="1" stop-color="#ffac0b"/></linearGradient>
   <linearGradient id="milk" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".65" stop-color="#fffdf5"/><stop offset=".66" stop-color="#f3f2f0"/><stop offset="1" stop-color="#f1e9df"/></linearGradient>
   <g id="horn"><path stroke="${ink}" stroke-width="4.6" fill="#f5b455" d="M0 1H4V7H7V11H11V14H20V27H12V25H7V22H4V19H2V15H0Z"/><path fill="#ffe3a0" d="M0 1H4V7H7V11H11V14H20V22H13V20H9V18H5V14H2V10H0Z"/><path fill="#fff5c7" d="M0 1H4V7H7V11H11V14H19V17H10V15H5V11H2V7H0Z"/></g>
  </defs>
  <g transform="translate(2 0)"><use href="#horn" x="1" y="2"/><use href="#horn" transform="translate(146 2) scale(-1 1)"/>${titleLine(moo,'logo-moo','url(#milk)','#79768b',spots,'#ffffff')}</g>
  <g transform="translate(0 41)">${titleLine(chaos,'mayhem','url(#gold)','#b63a20',shine,'#fff690')}</g>
 </svg>`;
}
export function icons() {
 const sprites={
 play:'<path fill="currentColor" stroke="#113729" stroke-width="1.6" paint-order="stroke" d="M4 1H6V2H8V3H10V4H12V5H14V6H16V7H18V10H16V11H14V12H12V13H10V14H8V15H6V16H4Z"/>',
 pad:'<path fill="currentColor" fill-rule="evenodd" d="M3 3H8V4H12V3H17V4H18V6H19V9H20V15H19V16H16V15H15V14H14V13H6V14H5V15H4V16H1V15H0V9H1V6H2V4H3ZM4 6V8H2V10H4V12H6V10H8V8H6V6ZM14 6V8H16V6ZM12 9V11H14V9ZM16 9V11H18V9Z"/>',
 sound:'<path fill="currentColor" d="M1 7H5V6H6V5H7V4H8V3H10V17H8V16H7V15H6V14H5V13H1ZM12 6H14V8H15V12H14V14H12V12H13V8H12ZM15 3H17V5H18V7H19V13H18V15H17V17H15V14H16V12H17V8H16V6H15Z"/>',
 mute:'<path fill="currentColor" d="M1 7H5V6H6V5H7V4H8V3H10V17H8V16H7V15H6V14H5V13H1ZM12 7H14V8H15V9H16V8H17V7H19V9H18V10H17V11H18V12H19V14H17V13H16V12H15V13H14V14H12V12H13V11H14V10H13V9H12Z"/>',
 full:'<path fill="currentColor" d="M2 2H9V5H5V9H2ZM11 2H18V9H15V5H11ZM2 11H5V15H9V18H2ZM15 11H18V18H11V15H15Z"/>',
 exit:'<path fill="currentColor" d="M6 2H9V9H2V6H6ZM11 2H14V6H18V9H11ZM2 11H9V18H6V14H2ZM11 11H18V14H14V18H11Z"/>',
 close:'<path stroke="currentColor" stroke-width="3" d="m4 4 12 12M16 4 4 16"/>',
 pause:'<path fill="currentColor" d="M4 3H8V17H4ZM12 3H16V17H12Z"/>',
 trophy:'<path fill="#ffab13" stroke="#28192b" stroke-width="2.8" paint-order="stroke" fill-rule="evenodd" d="M5 2H15V4H19V9H18V10H16V11H14V12H12V13H11V16H14V18H6V16H9V13H8V12H6V11H4V10H2V9H1V4H5ZM3 6V8H4V9H6V6ZM14 6V9H16V8H17V6Z"/><path fill="#ffe546" d="M5 2H15V8H14V10H12V11H8V10H6V8H5ZM6 16H13V17H6Z"/><path fill="#fffee0" d="M6 3H8V7H6Z"/>',
 heart:'<path fill="#ff465a" stroke="#2c1929" stroke-width="2.5" paint-order="stroke" d="M2 4H4V2H8V4H12V2H16V4H18V10H16V12H14V14H12V16H10V18H9V16H7V14H5V12H3V10H2Z"/><path fill="#ffb39a" d="M4 5H7V8H4Z"/>',
 cow:'<path fill="#ffe293" d="M0 1H2V4H5V6H0ZM18 1H20V6H15V4H18Z"/><path fill="white" d="M0 6H4V3H16V6H20V10H16V16H4V10H0Z"/><path fill="#25223a" d="M10 3H16V10H14V8H12V6H10ZM5 7H7V10H5ZM12 8H14V10H12Z"/><path fill="white" d="M13 7H14V8H13Z"/><path fill="#ff8c9e" d="M4 11H16V17H4ZM0 7H3V9H0ZM17 7H20V9H17Z"/><path fill="#6d3542" d="M6 13H8V15H6ZM12 13H14V15H12Z"/>',
 swap:'<path fill="currentColor" d="M2 5H13V2H15V4H17V6H19V8H17V10H14V8H2ZM18 12H7V10H4V12H2V14H4V16H6V18H8V15H18Z"/>',
 up:'<path fill="currentColor" d="M2 9H4V7H6V5H8V3H12V5H14V7H16V9H18V12H12V18H8V12H2Z"/>',
 fire:'<path fill="currentColor" d="M9 0H11V6H9ZM9 14H11V20H9ZM0 9H6V11H0ZM14 9H20V11H14ZM8 8H12V12H8ZM3 4H5V2H8V4H6V6H4V8H2V5H3ZM12 2H15V4H17V5H18V8H16V6H14V4H12ZM2 12H4V14H6V16H8V18H5V16H3V15H2ZM16 12H18V15H17V16H15V18H12V16H14V14H16Z"/>'
 };
 return '<svg class="sprites" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>'+Object.entries(sprites).map(([n,p])=>'<symbol id="i-'+n+'" viewBox="0 0 20 '+(n==='play'?17:n==='pad'?19:20)+'">'+p+'</symbol>').join('')+'</defs></svg>';
}
