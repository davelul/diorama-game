/** The pictures of the loading screen, as inline SVG: flat colour, one shade cut on the diagonal, an ink line. Drawn for 1000 × 860 (cabinet), 300 × 470 (Lamp), 100 × 80 (moth). */
const INK = 'stroke="#0c1330" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"';
const P = (d: string, fill: string, ink = true): string => `<path d="${d}" fill="${fill}" ${ink ? INK : ''}/>`;
const W = '#b4523f', WS = '#7f3040', WL = '#e08a5a', BR = '#ffc93c', BRS = '#d98a1e', BRL = '#fff0a8';

/** The rooms themselves are laid over it by the page: four across, three down, from (92, 140) to (908, 740). */
export const CABINET_ART = `<svg viewBox="0 0 1000 860">
${P('M912 122 1050 176V790L912 752Z', WS)}${P('M932 168 1030 204V748L932 720Z', '#3c4f9f')}<path d="M932 640 1030 420V520L932 720ZM932 460 1030 240V290L932 510Z" fill="#8fd9f7" opacity=".55"/>
${P('M96 800h72l-10 48h-46ZM832 800h72l-16 48h-46Z', WS)}
${P('M64 96H936V806H64Z', W)}${P('M64 96H100V806H64ZM900 96H936V806H900Z', WL, false)}${P('M84 96H100V806H84ZM920 96H936V806H920Z', W, false)}
${P('M84 132H916V748H84Z', '#0c1330')}
${P('M30 96 58 44H942L970 96Z', W)}${P('M44 70H956L970 96H30Z', WS, false)}${P('M58 44H942L949 57H51Z', WL, false)}
${P('M180 44C260 38 300-8 384-12 430-34 570-34 616-12 700-8 740 38 820 44Z', W)}${P('M400 44C420 24 452 14 500 14S580 24 600 44Z', WS, false)}<path d="M226 32C284 22 326-2 386-4" fill="none" stroke="${WL}" stroke-width="9" stroke-linecap="round"/>
${P('M500-22 528 8 500 38 472 8Z', BR)}${P('M500-22 528 8 500 38Z', BRS, false)}
${P('M44 748H956V806H44Z', W)}${P('M44 778H956V806H44Z', WS, false)}${P('M424 760H576V796H424Z', BR)}${P('M424 782H576V796H424Z', BRS, false)}
<path d="M452 777H548" stroke="#0c1330" stroke-width="7" stroke-linecap="round" stroke-dasharray="22 14 8 14"/></svg>`;

/** A storm lantern. `.d-flame` grows with the progress, `.d-pane` is the light that fills the glass. */
export const LAMP_ART = `<svg viewBox="0 0 300 470"><path d="M66 150C40 10 260 10 234 150" fill="none" stroke="#0c1330" stroke-width="24" stroke-linecap="round"/><path d="M66 150C40 10 260 10 234 150" fill="none" stroke="${BRS}" stroke-width="9" stroke-linecap="round"/>
${P('M128 44H172V70H128Z', BR)}${P('M96 104C100 78 124 66 150 66S200 78 204 104Z', BR)}${P('M150 66C176 66 200 78 204 104H164C166 88 160 74 150 66Z', BRS, false)}${P('M78 104H222L210 138H90Z', BR)}${P('M78 122H216L210 138H90Z', BRS, false)}
<path d="M54 146C44 230 44 300 60 372M246 146C256 230 256 300 240 372" fill="none" stroke="#0c1330" stroke-width="22" stroke-linecap="round"/><path d="M54 146C44 230 44 300 60 372M246 146C256 230 256 300 240 372" fill="none" stroke="${BR}" stroke-width="8" stroke-linecap="round"/>
<path d="M104 138H196C236 186 236 262 200 318H100C64 262 64 186 104 138Z" fill="#26357a" ${INK}/><clipPath id="d-glass"><path d="M108 143H192C230 190 230 260 197 313H103C70 260 70 190 108 143Z"/></clipPath><g clip-path="url(#d-glass)"><g class="d-pane"><circle cx="150" cy="268" r="150" fill="#8a3f7a"/><circle cx="150" cy="268" r="118" fill="#e2603f"/><circle cx="150" cy="268" r="88" fill="#ff9c3c"/><circle cx="150" cy="268" r="60" fill="#ffc93c"/></g></g>
<g class="d-flame"><path d="M150 176C160 204 196 226 192 266 189 296 172 310 150 310S111 296 108 266C105 238 134 220 150 176Z" fill="#ff5c4d"/><path d="M151 208C158 228 180 244 177 272 175 294 165 304 150 304S125 294 123 272C121 252 142 238 151 208Z" fill="#ffe27a"/><path d="M150 250C155 260 164 268 163 281 162 294 157 300 150 300S138 294 137 281C136 270 146 262 150 250Z" fill="#fffdf0"/></g>
<path d="M112 160C92 194 90 232 100 268" fill="none" stroke="#fffdf6" stroke-width="10" stroke-linecap="round" opacity=".85"/><path d="M106 288 110 298" stroke="#fffdf6" stroke-width="10" stroke-linecap="round" opacity=".85"/>
${P('M92 312H208L216 346H84Z', BR)}${P('M88 332H212L216 346H84Z', BRS, false)}${P('M66 346H234C254 366 258 398 250 424H50C42 398 46 366 66 346Z', '#e2473c')}${P('M196 346H234C254 366 258 398 250 424H50L48 410C130 414 196 400 196 346Z', '#a02a3a', false)}<path d="M78 366C72 378 70 388 70 398" stroke="#ffb3a0" stroke-width="10" stroke-linecap="round" fill="none"/>
${P('M36 424H264V452H36Z', BR)}${P('M36 440H264V452H36Z', BRS, false)}${P('M214 326H262V342H214Z', BR)}<circle cx="268" cy="334" r="13" fill="${BRL}" ${INK}/></svg>`;

const WING = 'M50 40C38 14 12 4 4 12-2 24 12 44 34 48 18 50 14 64 24 70 36 74 48 60 50 46Z';
export const MOTH_ART = `<svg viewBox="0 0 100 80"><g class="d-wing"><path d="${WING}" fill="#ffb9a6" stroke="#0c1330" stroke-width="5" stroke-linejoin="round"/><path d="M14 18C24 22 34 30 40 38 28 38 16 30 14 18Z" fill="#ff7a66"/></g><g transform="translate(100 0) scale(-1 1)"><g class="d-wing"><path d="${WING}" fill="#ffd9c8" stroke="#0c1330" stroke-width="5" stroke-linejoin="round"/><path d="M14 18C24 22 34 30 40 38 28 38 16 30 14 18Z" fill="#ff7a66"/></g></g><path d="M44 30C38 20 34 14 28 12M56 30C62 20 66 14 72 12" fill="none" stroke="#0c1330" stroke-width="4" stroke-linecap="round"/><ellipse cx="50" cy="46" rx="8" ry="19" fill="#fff3c4" stroke="#0c1330" stroke-width="5"/></svg>`;
