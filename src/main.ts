// `?page=ui` (dev server only) shows the interface alone; the engine module is never loaded.
if (import.meta.env.DEV && new URLSearchParams(location.search).get('page') === 'ui') void import('./ui/dev').then((m) => m.openUiPage());
else if (import.meta.env.DEV && new URLSearchParams(location.search).get('page') === 'night') void import('./swarm/ui/dev').then((m) => m.openNightPage());
else void ahead().then((ok) => (ok ? import('./app').then((m) => m.boot()) : undefined)).catch((e) => {
  console.error(e); window.__door?.close(); const ui = document.getElementById('ui')!; if (ui.textContent) return;   // the interface has already put up its own sign
  ui.append(Object.assign(document.createElement('p'), { textContent: 'Vitrine could not open. Please reload the page. / Vitrine fikk ikke åpnet. Last inn siden på nytt.', style: 'color:#efe6d0;font:1.1rem Georgia,serif;text-align:center;margin:40vh 2rem 0' }));
});
/** The loading screen (src/door, in index.html) fetches the files; the game begins when what it needs has come. Someone who comes through a friend's link should have the friend's version of the game, and not find out at the door. Playing alone waits for nothing. */
async function ahead(): Promise<boolean> {
  if (new URLSearchParams(location.search).has('door')) return false;   // only the loading screen, to look at it
  await window.__door?.core; void window.__door?.work(0.02, 'code', 0.1); return new URLSearchParams(location.search).has('join') ? (await import('./game/release')).freshEnough() : true;
}
