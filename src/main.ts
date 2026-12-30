// `?page=ui` (dev server only) shows the interface alone; the engine module is never loaded.
if (import.meta.env.DEV && new URLSearchParams(location.search).get('page') === 'ui') void import('./ui/dev').then((m) => m.openUiPage());
else import('./app').then((m) => m.boot()).catch((e) => {
  console.error(e); const ui = document.getElementById('ui')!; if (ui.textContent) return;   // the interface has already put up its own sign
  ui.append(Object.assign(document.createElement('p'), { textContent: 'Vitrine could not open. Please reload the page. / Vitrine fikk ikke åpnet. Last inn siden på nytt.', style: 'color:#efe6d0;font:1.1rem Georgia,serif;text-align:center;margin:40vh 2rem 0' }));
});
