// Original pixel badges. Use the same silhouettes in the locker and HUD.
const glyphs={
 skate:'M2 15h20v3H2zm3-2V4h6v4h5v2h4v3zm0 6h4v3H5zm10 0h4v3h-4z',
 perch:'M1 4h3v3h4v3h2V5h4v5h2V7h4V4h3v8h-4v3h-5v3h4v2H6v-2h4v-3H5v-3H1z',
 buck:'M2 11l9-8v6l-4 3 4 3v6l-9-8zm10 0 9-8v6l-4 3 4 3v6l-9-8z',
 rush:'M1 2h3v6h4V6h8v2h4V2h3v9h-4v7h-3v4H8v-4H5v-7H1zM8 11v3h3v-3zm6 0v3h3v-3z',
 glide:'M1 4h5v3h5v5h2V7h5V4h5v6h-3v4h-3v4h-3v3h-4v-3H7v-4H4v-4H1z',
 feed:'M7 2h10l-2 5 5 6v8H4v-8l5-6zM11 10v3H8v2h3v3h2v-3h3v-2h-3v-3z',
 hook:'M3 3h7v3H7v2h3v3H7v2h3v3H5v-2H3v-3h2V9H3zm9 0h9v4h-3v8h-2v4h-3v2H7v-3h5v-2h2V7h-2z',
 wall:'M2 3h5v5H2zm0 7h5v5H2zm0 7h5v5H2zm13-15h5v5h-5zm-3 6h5v2h5v3h-7v-2h-2v5h5v3h-8v-6H9V9h3zm6 11h4v3h-4z',
 cloak:'M6 3h12v3h3v5h-3V8h-2V6H8v2H6v9h3v-3h3v-3h3V8h3V5h3V2h2v5h-2v3h-3v3h-3v3h-3v3H9v3H2v-3h1V6h3zm10 14h2v-2h3v7h-3v-2h-5v-2h3zM8 9h3v3H8z',
 leap:'M10 2h4v3h3v3h3v3h-6v6h-4v-6H4V8h3V5h3zM5 14h3v5H5zm11 0h3v5h-3zm-6 5h4v3h-4z',
 stim:'M15 2h4v3h3v4h-3V8h-2v3h2v3h-3v3h-3v3H7v-3H4v-6h3V8h3V5h3v2h2V5h-1V2zM8 11v3h3v2h2v-4h-2v-2H8zM2 19h4v3H2z',
 gate:'M5 2h5v3H6v4H4v6h2v4h4v3H5v-2H3v-3H1V7h2V4h2zM14 2h5v2h2v3h2v10h-2v3h-2v2h-5v-3h4v-4h2V9h-2V5h-4zm-3 5h2v2h2v2h2v2h-2v2h-2v2h-2v-3H6v-4h5z'
};
export function badge(t){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" style="color:'+t.color+'"><path fill-rule="evenodd" d="'+glyphs[t.id]+'"/></svg>';
}
