import { tr, type L } from '@/core/i18n';
import type { LobbyError } from '@/ui/lobby-api';

export type { LobbyError };
/** `message` is the machine-readable LobbyError code, as LobbyApi promises; `detail` is for the console; `advice` says what was found out and what helps. */
export class NetError extends Error {
  constructor(readonly code: LobbyError, readonly detail = '', readonly advice?: L) { super(code); this.name = 'NetError'; }
}
export const netErrorText: Record<LobbyError, L> = {
  'not-found': { en: 'No open room has that code. Check the letters, or ask your friend to open a new one.', no: 'Ingen åpne rom har den koden. Sjekk bokstavene, eller be vennen din åpne et nytt.' },
  full: { en: 'That room already has four archers.', no: 'Det rommet har allerede fire bueskyttere.' },
  started: { en: 'That run is already under way and has no free place.', no: 'Den runden er i gang og har ingen ledig plass.' },
  timeout: { en: 'You found each other, but could not connect.', no: 'Dere fant hverandre, men fikk ikke forbindelse.' },
  kicked: { en: 'The host removed you from the room.', no: 'Verten tok deg ut av rommet.' },
  'host-left': { en: 'The host has left, so the room is closed.', no: 'Verten har gått, så rommet er stengt.' },
  version: { en: 'You and the host are running different versions. Reload the page, both of you.', no: 'Du og verten kjører ulike versjoner. Last siden på nytt, begge to.' },
  network: { en: 'Could not reach the meeting point. Check your connection and try again.', no: 'Fikk ikke kontakt med møtepunktet. Sjekk nettet og prøv igjen.' },
  unsupported: { en: 'This browser cannot make direct connections. Try a current Chrome, Edge, Firefox or Safari.', no: 'Denne nettleseren kan ikke koble seg direkte til andre. Prøv en ny Chrome, Edge, Firefox eller Safari.' },
  unknown: { en: 'Something went wrong with the connection.', no: 'Noe gikk galt med tilkoblingen.' },
};
/** What was found out about a connection that did not come about, in words that help. Shown under the error. */
export const netAdvice = {
  offline: { en: 'This device is not online right now. You can still play alone.', no: 'Denne enheten er ikke på nett akkurat nå. Du kan fortsatt spille alene.' },
  broker: { en: 'The meeting point where the game looks up codes did not answer. School and office networks and some ad blockers shut it out. Another network, such as a phone hotspot, helps. Playing alone always works.', no: 'Møtepunktet der spillet slår opp koder, svarte ikke. Skole- og jobbnett og noen annonseblokkere stenger det ute. Et annet nett, for eksempel mobildeling, hjelper. Å spille alene virker alltid.' },
  asleep: { en: 'Your friend’s game did not answer. On a phone it sleeps while another app is open: ask them to go back to the game, then try again.', no: 'Spillet til vennen din svarte ikke. På en telefon sover det mens en annen app er åpen: be vennen gå tilbake til spillet, og prøv igjen.' },
  gone: { en: 'If your friend has just sent you the link, their game may be asleep behind the chat app. Ask them to go back to it, then try again.', no: 'Hvis vennen din nettopp sendte deg lenken, kan spillet deres sove bak meldingsappen. Be dem gå tilbake til det, og prøv igjen.' },
  mine: { en: 'Your network blocks direct connections between players. Try another one: a phone hotspot nearly always works.', no: 'Nettet ditt sperrer for direkte forbindelser mellom spillere. Prøv et annet: mobildeling virker nesten alltid.' },
  theirs: { en: 'Your friend’s network blocks direct connections between players. Ask them to try another one, such as a phone hotspot, and open a new room.', no: 'Nettet til vennen din sperrer for direkte forbindelser mellom spillere. Be dem prøve et annet, for eksempel mobildeling, og åpne et nytt rom.' },
  both: { en: 'Both of you are online, but your two routers will not let you through to each other. If one of you switches to a phone hotspot, it usually works.', no: 'Begge er på nett, men ruterne deres slipper dere ikke fram til hverandre. Hvis en av dere bytter til mobildeling, går det som regel.' },
  lan: { en: 'A VPN or a guest network can keep two devices in the same house apart. Turn the VPN off, or use the same ordinary Wi-Fi.', no: 'Et VPN eller et gjestenett kan holde to enheter i samme hus fra hverandre. Slå av VPN-et, eller bruk det samme vanlige trådløsnettet.' },
  guestOld: { en: 'Your friend has a newer version of the game. Reload this page to get it; the link stays the same.', no: 'Vennen din har en nyere versjon av spillet. Last denne siden på nytt for å få den; lenken er den samme.' },
  theyOld: { en: 'You have the newest version, your friend has not: ask them to reload their page and open the room again.', no: 'Du har den nyeste versjonen, vennen din har den ikke: be dem laste siden sin på nytt og åpne rommet igjen.' },
  hostOld: { en: 'A friend with a newer version of the game tried to come in. Reload this page to get it too, then open the room again.', no: 'En venn med en nyere versjon av spillet prøvde å komme inn. Last denne siden på nytt for å få den også, og åpne rommet igjen.' },
} satisfies Record<string, L>;
/** In-run connection messages, for the HUD. */
export const netStatusText = {
  reconnecting: { en: 'Connection lost. Trying to get back in…', no: 'Mistet forbindelsen. Prøver å komme inn igjen …' },
  lagging: { en: 'Slow connection', no: 'Treg forbindelse' },
  hostPaused: { en: 'The host has paused.', no: 'Verten har satt spillet på pause.' },
  catchingUp: { en: '{name} is picking charms to catch up. The wave can wait.', no: '{name} velger amuletter for å ta dere igjen. Bølgen venter.' },
  waiting: { en: 'Waiting for the others to load', no: 'Venter på at de andre laster' },
  handed: { en: '{host} had to go. {name} keeps the Lamp now; the wave starts over.', no: '{host} måtte gå. {name} passer Lampen nå; bølgen begynner på nytt.' },
  handedToYou: { en: '{host} had to go. You keep the Lamp for everybody now; the wave starts over.', no: '{host} måtte gå. Nå passer du Lampen for alle; bølgen begynner på nytt.' },
  joined: { en: '{name} joined.', no: '{name} ble med.' },
  left: { en: '{name} left.', no: '{name} gikk.' },
  back: { en: '{name} is back.', no: '{name} er tilbake.' },
} satisfies Record<string, L>;
export const describeNetError = (e: unknown): string => tr(netErrorText[(e instanceof Error ? e.message : String(e)) as LobbyError] ?? netErrorText.unknown);
