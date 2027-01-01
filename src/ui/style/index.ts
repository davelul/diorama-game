/**
 * Every style sheet of the house, in the order in which they lie on each other: what all share first, then a file a page. A page's file holds its
 * small-window rules too. Two pages do not style each other's things, so their order among themselves does not matter; that they come after
 * `screens.css` does.
 */
import '@fontsource/dela-gothic-one/latin-400.css';
import '@fontsource/kaisei-tokumin/latin-400.css';
import '@fontsource/kaisei-tokumin/latin-800.css';
import './fonts.css';
import './base.css';
import './brand.css';
// the run
import './hud.css';
import './sky.css';
import './draft.css';
// the pages
import './screens.css';
import './title.css';
import './map.css';
import './wardens.css';
import './lobby.css';
import './pause.css';
import './report.css';
import './stars.css';
import './hand.css';
import './armoury.css';
import './book.css';
import './settings.css';
import './loading.css';
// what has the last word
import './over.css';
