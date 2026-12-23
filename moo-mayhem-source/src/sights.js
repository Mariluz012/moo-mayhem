export const optics=[
 ['Halo',1.5],['Twin arc',1.3],['Honeycomb',1.6],['Split rail',1.85],['Glacier',1.6],
 ['Longview',3],['Reflex',1.35],['Buck ring',1.25],['Ranger',2],['Pinpoint',1.5],['Cleaver',1.15],['Twin flare',1.25],['Rotor',1.35],['Surveyor',2.4],['Briar',1.3],['Sprout',1.45],['Bell',1.7],['Flash',1.3],['Osprey',2.25],['Doublet',1.6],['Fizz',1.25],['Pinch',1.2],['Needle',2.1]
];
const marks=[
 'M-12 0h6M6 0h6M0 6v6',
 'M-8 -5Q-12 0 -8 5M8 -5Q12 0 8 5',
 'M-7 0L-3.5 -6H3.5L7 0L3.5 6H-3.5Z',
 'M-17 -2H-5M5 -2H17M-17 2H-5M5 2H17M0 5V14',
 'M-7 0L0 -7L7 0L0 7ZM0 11V17',
 'M-44 0H-2M2 0H44M0 -44V-2M0 2V44M-2 6H2M-3 12H3M-4 18H4M-6 -1V1M6 -1V1M-12 -1V1M12 -1V1',
 'M-6 5L0 1L6 5',
 'M-9 0A9 9 0 1 0 9 0A9 9 0 1 0 -9 0M-13 0H-8M8 0H13',
 'M-44 0H-6M6 0H44M-4 4L0 1L4 4M0 6V44M-3 10H3M-2 16H2',
 'M-5 0H-2M2 0H5M0 2V6',
 'M-6 -6L-3 -3M6 -6L3 -3M-6 6L-3 3M6 6L3 3',
 'M-4 -6H-10V6H-4M4 -6H10V6H4M-2 4L0 2L2 4',
 'M-9 0L-5 -7H5L9 0L5 7H-5ZM0 5V11',
 'M-40 0H-5M5 0H40M0 4V40M-3 10H3M-5 16H5M0 -4V-9',
 'M-12 -6L-7 0L-12 6M12 -6L7 0L12 6M0 6V10',
 'M0 9V4L-5 1M0 4L5 1',
 'M-8 4L-6 -4L0 -7L6 -4L8 4ZM0 6V9',
 'M-10 -3L-5 0L-10 3M10 -3L5 0L10 3',
 'M-32 -3H-10L-4 1M32 -3H10L4 1M0 5V40M-3 12H3',
 'M-9 -3V3M-5 -3V3M5 -3V3M9 -3V3',
 'M-6 4L0 -3L6 4M-6 9L0 2L6 9',
 'M-8 -8H-4M4 -8H8V8H4M-4 8H-8V-8',
 'M0 -40V-4M0 4V40M-20 0H-4M4 0H20M-3 8H3'
];
export function sight(i,color){
 const precision=i===5||i===8||i===13||i===18||i===22,c='#'+color.toString(16).padStart(6,'0');
 const edge=precision?'<circle r="45"/>':'<rect x="-37" y="-28" width="74" height="56" rx="13"/>';
 const ticks=Array.from({length:36},(_,n)=>'<path transform="rotate('+n*10+')" d="M0 -44v'+(n%3===0?3:1.3)+'"/>').join('');
 return '<svg viewBox="-50 -50 100 100" fill="none" style="fill:none" stroke="#11162a" stroke-width="4">'+
 edge+'<g stroke-width=".38" stroke="'+c+'">'+edge+(precision?ticks:'')+'</g>'+
 '<path d="'+marks[i]+'" stroke-width="1.1"/><path d="'+marks[i]+'" stroke="'+c+'" stroke-width=".52"/>'+
 '<circle r=".62" stroke-width=".3" fill="'+c+'"/><text y="'+(precision?35:23)+'" stroke="none" fill="'+c+'" text-anchor="middle" font-size="3">'+optics[i][1]+'×</text></svg>';
}
