const icons={
  pad:'<path d="M6 5h12c2.6 0 3 5.5 4 10.2.6 4.8-2.1 5.4-4.2 3.6L14.9 16H9.1l-2.9 2.8C4.1 20.6 1.4 20 2 15.2 3 10.5 3.4 5 6 5Z"/><path d="M6 10.5h4M8 8.5v4m7-1h.1m2.4-2.4h.1"/>',
  back:'<path d="m10 5-7 7 7 7M3 12h18"/>',
  play:'<path d="M6 4q0-2 2-1l13 8q1 1 0 2L8 21Q6 22 6 20Z" fill="currentColor" stroke="none"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4.2"/>',
  star:'<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3L7 14.2 2 9.3l6.9-1z" fill="#ffd249" stroke="#a65d19" stroke-width="1.7"/>',
  trophy:'<path d="M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2v1q0 6 5 6M18 5h4v1q0 6-5 6M12 15v5m-5 1h10"/>',
  balance:'<circle cx="12" cy="12" r="9.5" fill="#ffd154" stroke="#9d5d1f" stroke-width="1.8"/><path d="m12 5.6 2.1 4.1 4.4.6-3.2 3.2.8 4.4L12 15.8 7.9 18l.8-4.5-3.2-3.2 4.4-.6Z" fill="#fff8c4" stroke="#b87523" stroke-width="1.35"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  account:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/>',
  eye:'<path d="M2 12c5-9 15-9 20 0-5 9-15 9-20 0Z"/><circle cx="12" cy="12" r="3"/>',
  blind:'<path d="M4 4l16 16M9 6q8-2 13 6a16 16 0 0 1-3 4M5 8l-3 4q6 9 14 6M10 10a3 3 0 0 0 4 4"/>',
  tune:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  check:'<path d="M4 12l5 5L20 6"/>',
  pen:'<path d="m4 14 10-10 6 6-10 10-6 1zM11.5 6.5l6 6"/>',
  reconnect:'<path d="M3 4v6h6M21 20v-6h-6M3 10a9 9 0 0 1 17-2M21 14a9 9 0 0 1-17 2"/>',
  work:'<rect x="2.5" y="7" width="19" height="14" rx="2.5"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12q9 4 18 0M12 13v3"/>',
  sound:'<path d="M11 4 5 9H2v6h3l6 5zM15 9a4.2 4.2 0 0 1 0 6m3-9a8.5 8.5 0 0 1 0 12"/>',
  quiet:'<path d="M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.2 9a2.9 2.9 0 1 1 4.4 2.6Q12 12.5 12 14m0 2.5h.01"/>',
  edit:'<path d="m4 15-1 6 6-1 12-12q1-1 0-2l-3-3q-1-1-2 0Zm10-10 5 5"/>',
  plus:'<path d="M5 12h14M12 5v14" stroke-width="2.8"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.6 20c0-7.7 12.8-7.7 12.8 0M16 5c4 0 4 6 0 6m1 3c3 .6 4.5 2.6 4.5 5"/>',
  login:'<path d="M9 3h9a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H9m-6-9h11m-4-4 4 4-4 4"/>',
  leave:'<path d="M12 4H5Q3 4 3 6V18Q3 20 5 20H12m-2-8h11m-4-4 4 4-4 4"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 4V3H5a2 2 0 0 0-2 2v11h1"/>',
  link:'<path d="M13 6l2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0m0 4-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0"/>',
  crown:'<path d="M4 17 2 6l6 4 4-7 4 7 6-4-2 11ZM5 21h14"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>',
  wifi:'<path d="M2 8a16 16 0 0 1 20 0m-17 4q7-6 14 0M8 16q4-3 8 0m-4 4h.01"/>',
  dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3" d="M8 8h.01M12 12h.01M16 16h.01M8 16h.01M16 8h.01"/>',
  book:'<path d="M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20"/>',
  room:'<rect x="4" y="4" width="16" height="17" rx="3"/><path d="M8 2v4m8-4v4M5 10h14m-9 5h4"/>'
}
export const icon=(name,size=20)=>`<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||''}</svg>`
export const ticket=`<svg width="62" height="55" viewBox="0 0 62 55" fill="none" aria-hidden="true"><g transform="rotate(-12 31 27)" stroke="#32294c" stroke-linejoin="round" stroke-width="2.6"><path d="M5 14Q5 10 9 10H53Q57 10 57 14V23C49 23 49 35 57 35V43Q57 47 53 47H9Q5 47 5 43V35C13 35 13 23 5 23Z" fill="#7855f1"/><path d="M5 11Q5 7 9 7H53Q57 7 57 11V20C49 20 49 32 57 32V40Q57 44 53 44H9Q5 44 5 40V32C13 32 13 20 5 20Z" fill="#b6a5ff"/><path d="M39 8V43" stroke-dasharray="4 4" stroke-width="2.1"/><path d="m25 15 3.3 6.3 7 1.3-5 5 1 7-6.3-3.3-6.3 3.3 1-7-5-5 7-1.3Z" fill="#ffe16f" stroke-width="2.2"/></g></svg>`
export const animals=['小橘猫','小白兔','小棕熊','小青蛙','小企鹅','小柴犬','小熊猫','小奶牛']
export function avatar(player) {
  const i=player.avatar||0;
  const col=['#ffbe52','#fffbf4','#c48760','#93d77c','#353550','#f0984a','#fffaf0','#fff9ef'][i];
  const bg=['#ffeabe','#ffd3e7','#d9c8ff','#c8fbf0','#c3e5ff','#ffdcba','#bdedde','#f8ccde'][i];
  const ears=['M10 30 10 10Q12 4 25 18H39Q53 4 54 10L54 30','M18 25Q6-1 19 2Q26 3 29 18H35Q39 1 47 2Q58 4 46 25','M13 29C-5 12 20 1 24 18H40C45 1 68 13 51 29','M8 29Q8 5 28 16H36Q56 5 56 29','','M9 31 11 10Q14 2 25 18H39Q49 1 53 11L55 31','M12 30C-6 15 14 1 24 18H40C54 1 70 16 51 30','M13 31Q-4 24 3 15Q7 10 19 20L18 9L25 18H38L46 9L45 20Q58 11 61 15Q67 24 52 31'][i];
  const marks=[
    '<path d="m23 18 2 7m7-8v8m9-7-2 7" stroke="#cb732e" stroke-width="4"/>',
    '<path d="M19 9l3 9m23-9-3 9" stroke="#ffa09d" stroke-width="4"/>',
    '<ellipse cx="32" cy="42" rx="14" ry="10" stroke="none" fill="#ffe0ad"/>',
    '', '<path d="M12 47Q13 21 32 31Q52 20 52 47Q48 53 32 54Q15 53 12 47" fill="white" stroke="none"/>',
    '<path d="M10 41Q19 37 25 41Q32 33 39 41Q52 35 54 41C45 60 18 58 10 41" fill="#fff9ed" stroke="none"/>',
    '<path d="M21 33l-2 5m24-5 2 5" stroke-width="12"/>',
    '<ellipse cx="32" cy="45" rx="15" ry="9" fill="#ffacb2" stroke="none"/><path d="M17 25Q20 15 30 18V22Q25 30 17 25" fill="#302844"/>'
  ][i];
  return `<svg class="animal" width="36" height="36" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="${bg}"/><g stroke="#352944" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round" fill="${col}"><path d="${ears}" fill="${i===6?'#352944':col}"/><path d="M8 33Q10 16 32 16Q54 16 56 33Q61 56 32 56Q3 56 8 33"/><path d="M12 32Q12 18 32 18Q52 18 52 32Z" stroke="none"/>${marks}<path d="M21 33v3m22-3v3" stroke="${i===6?'#fff':'#352944'}" stroke-width="4.6"/><path d="M15 40h3m28 0h3" stroke-width="4.5" stroke="#ff9083"/><path d="M27 41q2 4 5 0q3 4 5 0M31 39h2" fill="none" stroke-width="2.5"/></g></svg>`
}
