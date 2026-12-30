/** Why two machines that know of each other could not connect: judged by the ways in (ICE candidates) that each side came up with. */
import type { L } from '@/core/i18n';
import { netAdvice } from './errors';

export interface Evidence { online: boolean; /** kinds of ways in found on this side and announced by the other */ mine: Iterable<string>; theirs: Iterable<string>; /** the other side answered our call at all */ answered: boolean }
export function diagnose(e: Evidence): L {
  const m = new Set(e.mine), t = new Set(e.theirs), out = (s: Set<string>): boolean => s.has('srflx') || s.has('relay') || s.has('prflx');
  if (!e.online) return netAdvice.offline; if (!e.answered) return netAdvice.asleep;
  if (!out(m) && !out(t)) return netAdvice.lan;   // neither got past its own router: same house, VPN or guest network in between, or both blocked
  if (!out(m)) return netAdvice.mine; if (!out(t)) return netAdvice.theirs; return netAdvice.both;
}
/** Kind of a candidate line: host, srflx (our address as seen from outside), prflx, relay. */
export const kindOf = (candidate: string | undefined | null): string => / typ (\w+)/.exec(candidate ?? '')?.[1] ?? '';
export const kindsIn = (sdp: string | undefined | null): string[] => [...(sdp ?? '').matchAll(/a=candidate:.* typ (\w+)/g)].map((m) => m[1]);
