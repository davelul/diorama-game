import { tr, type L } from '@/core/i18n';
import type { LobbyError } from '@/ui/lobby-api';

export type { LobbyError };
/** `message` is the machine-readable LobbyError code, as LobbyApi promises; `detail` is for the console. */
export class NetError extends Error {
  constructor(readonly code: LobbyError, readonly detail = '') { super(code); this.name = 'NetError'; }
}
export const netErrorText: Record<LobbyError, L> = {
  'not-found': { en: 'No open room has that code. Check the letters, or ask your friend to open a new one.', no: 'Ingen åpne rom har den koden. Sjekk bokstavene, eller be vennen din åpne et nytt.' },
  full: { en: 'That room already has four archers.', no: 'Det rommet har allerede fire bueskyttere.' },
  started: { en: 'That run is already under way and has no free place.', no: 'Den runden er i gang og har ingen ledig plass.' },
  timeout: { en: 'The connection took too long. One of you may be behind a strict firewall; a phone hotspot usually helps.', no: 'Tilkoblingen tok for lang tid. En av dere kan sitte bak en streng brannmur; mobildeling pleier å hjelpe.' },
  kicked: { en: 'The host removed you from the room.', no: 'Verten tok deg ut av rommet.' },
  'host-left': { en: 'The host has left, so the room is closed.', no: 'Verten har gått, så rommet er stengt.' },
  version: { en: 'You and the host are running different versions. Reload the page, both of you.', no: 'Du og verten kjører ulike versjoner. Last siden på nytt, begge to.' },
  network: { en: 'Could not reach the meeting point. Check your connection and try again.', no: 'Fikk ikke kontakt med møtepunktet. Sjekk nettet og prøv igjen.' },
  unsupported: { en: 'This browser cannot make direct connections. Try a current Chrome, Edge, Firefox or Safari.', no: 'Denne nettleseren kan ikke koble seg direkte til andre. Prøv en ny Chrome, Edge, Firefox eller Safari.' },
  unknown: { en: 'Something went wrong with the connection.', no: 'Noe gikk galt med tilkoblingen.' },
};
/** In-run connection messages, for the HUD. */
export const netStatusText = {
  reconnecting: { en: 'Connection lost. Trying to get back in…', no: 'Mistet forbindelsen. Prøver å komme inn igjen …' },
  lagging: { en: 'Slow connection', no: 'Treg forbindelse' },
  hostPaused: { en: 'The host has paused.', no: 'Verten har satt spillet på pause.' },
  waiting: { en: 'Waiting for the others to load', no: 'Venter på at de andre laster' },
  joined: { en: '{name} joined.', no: '{name} ble med.' },
  left: { en: '{name} left.', no: '{name} gikk.' },
  back: { en: '{name} is back.', no: '{name} er tilbake.' },
} satisfies Record<string, L>;
export const describeNetError = (e: unknown): string => tr(netErrorText[(e instanceof Error ? e.message : String(e)) as LobbyError] ?? netErrorText.unknown);
