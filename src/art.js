// Interface symbols and the printed tokens and glyphs.
const symbols={
  book:'<path d="M12 6c-3-2.4-6-2.7-10-1v14c4-1.4 7-1.3 10 1 3-2.3 6-2.4 10-1V5c-4-1.7-7-1.4-10 1Zm0 0v14"/>',
  cards:'<rect x="8" y="3" width="12" height="17" rx="2" transform="rotate(12 14 11.5)"/><path d="m8 5-4 1a2 2 0 0 0-1.5 2.3l2 12a2 2 0 0 0 2.3 1.5l5-1M14 9l2 3-3 2-1.5-3Z"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  sound:'<path d="M3 9v6h4l5 5V4L7 9H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute:'<path d="M3 9v6h4l5 5V4L7 9H3Zm13 0 6 6m0-6-6 6"/>',
  log:'<path d="M3 12a9 9 0 1 0 2-6L3 8m0-5v5h5M12 7v5l3 2"/>',
  close:'<path d="m6 6 12 12m0-12L6 18"/>',
  pause:'<path d="M8 5v14M16 5v14" stroke-width="3.8"/>',
  play:'<path d="M6 4v16l13-8Z" fill="currentColor"/>',
  fast:'<path d="M3 5v14l9-7Zm10 0v14l9-7Z" fill="currentColor"/>',
  skull:'<path d="M7 16C1 14 2 3 12 3s11 11 5 13v4H7ZM10 18v2m4-2v2"/><circle cx="8.5" cy="11" r="1.2"/><circle cx="15.5" cy="11" r="1.2"/>',
  heart:'<path stroke-width="1.4" fill="currentColor" d="M12 21 3 12C-2 5 6 0 12 6c6-6 14-1 9 6Z"/>',
  check:'<path stroke-width="2.5" d="m4 12 5 5L20 6"/>',
  shield:'<path d="M12 2c-2 2-6 3-9 3 0 9 3 14 9 17 6-3 9-8 9-17-3 0-7-1-9-3Zm-4 9 3 3 5-5"/>',
  dice:'<rect x="3" y="3" width="18" height="18" rx="3"/><path stroke-width="3" d="M8 8h0M16 8h0m-4 4h0m-4 4h0m8 0h0"/>',
  star:'<path d="M12 1q1 10 10 11-9 1-10 11Q11 13 2 12 11 11 12 1Z" fill="currentColor" stroke="none"/>',
  info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5M12 7.5v.5"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  magnify:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6m-14-11h6m-3-3v6"/>',
  spark:'<path d="M12 1 15 9l7 3-7 3-3 8-3-8-7-3 7-3Z"/>'
};
function icon(name,size=20){
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+symbols[name]+'</svg>';
}
function piece(t,cls=''){
  return '<img draggable="false" alt="" class="piece '+cls+'" src="'+A['token'+t]+'">';
}
function glyph(g){
  return '<img alt="" class="sigil" src="'+A['glyph'+g]+'">';
}
function dice(n){
  const pips=[[4],[2,6],[2,4,6],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
  return '<span class="die" role="img" aria-label="Rolled '+n+'">'+pips[n-1].map(k=>'<i style="grid-area:'+(Math.floor(k/3)+1)+' / '+(k%3+1)+'"></i>').join('')+'</span>';
}
const artwork=idx=>A['face'+card(idx).face];
