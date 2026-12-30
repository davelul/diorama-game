// `?page=ui` (dev server only) shows the interface alone; the engine module is never loaded.
if (import.meta.env.DEV && new URLSearchParams(location.search).get('page') === 'ui') void import('./ui/dev').then((m) => m.openUiPage());
else void import('./app').then((m) => m.boot());
