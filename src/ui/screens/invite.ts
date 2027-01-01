/** The way in for friends: the code large, one button that copies the link, and a square for phones. Used in the room and on the pause page. */
import { h, t } from '../dom';
import { S } from '../strings';
import { joinLink } from '../lobby-api';
import { qrSvg } from '../qr';
import { button } from '../widgets';

export const codeTiles = (code: string): HTMLElement => h('div.tiles', { role: 'img', 'aria-label': [...code].join(' ') }, [...code].map((c, k) => h('span.ctile', { style: { '--i': k } }, c)));
/** The link with the name of whoever sends it, so that the page on the other side can say who is waiting. Nothing else goes along. */
export const inviteLink = (code: string, from = ''): string => { const u = new URL(joinLink(code)), n = from.trim().slice(0, 14); if (n) u.searchParams.set('from', n); return u.toString(); };
/** who sent the link this page was opened with; '' when it does not say */
export const invitedBy = (): string => (new URLSearchParams(location.search).get('from') ?? '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, 14);
export function inviteCard(code: string, auto = false, from = ''): HTMLElement {
  const L = S.lobby, link = inviteLink(code, from), hand = h('p.byhand', { hidden: true }, t(L.copyBy), h('input.field', { type: 'text', readonly: true, value: link, 'aria-label': t(L.copyLink), on: { focus: (e: Event) => (e.target as HTMLInputElement).select() } }));
  const b = button(t(L.copyLink), { kind: 'brass', icon: 'link', auto, on: () => { const by = (): void => { hand.hidden = false; const f = hand.querySelector('input')!; f.focus(); f.select(); }; const p = navigator.clipboard?.writeText(link); if (p) p.then(() => { b.lastElementChild!.textContent = t(L.linkCopied); b.classList.add('did'); }, by); else by(); } }); b.dataset.k = 'cplink';
  return h('section.codecard', null, h('small.latin', null, t(L.share)), codeTiles(code), b, hand, h('div.scan', null, h('span.qrbox', { html: qrSvg(joinLink(code)) }), h('small', null, t(L.scan))));
}
