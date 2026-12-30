/** Public entry of the network layer. See docs/net.md. */
import { swarm } from '@/swarm/net/game';
import { guard } from './guard';
import { NetLobby } from './lobby';
import { pickTransport } from './transport-auto';
export { NetLobby, lastRoom, type NetLobbyState } from './lobby';
export type { NetLaunch, NightLaunch, RoomPlayer } from './room';
export type { Going, GoingNight } from './room-host';
export type { NetNotice, NetPhase, NetPlayer, NetSession, NetView, PlayerLink, SwarmNetSession } from './view';
export { NetError, describeNetError, netErrorText, netStatusText } from './errors';
export { NetHostSession } from './host';
export { NetClientSession } from './client';
export { localTransport } from './transport-local';
export { peerTransport, configurePeer } from './transport-peer';
export { autoTransport, pickTransport } from './transport-auto';
export const createLobby = (p: URLSearchParams = new URLSearchParams(typeof location === 'undefined' ? '' : location.search)): NetLobby => new NetLobby(pickTransport(p), { games: { guard, swarm } });
