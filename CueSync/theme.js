// Popup-only preference. No changes to the player, subtitle colors or file selection.
const cueSyncTheme = (() => {
 'use strict';
 const fallback = 'lagoon';
 const storageKey = 'cueSync.popupTheme';
 const button = document.getElementById('themeButton');
 const menu = document.getElementById('themeMenu');
 const choices = [...menu.querySelectorAll('[data-choice]')];
 const work = document.getElementById('work');
 const tabs = work.querySelector('nav');
 const privateWindow = !!chrome.extension?.inIncognitoContext;
 let saved = fallback;
 let warning = false;
 if (!privateWindow) {
  try { saved = localStorage.getItem(storageKey) || fallback; }
  catch { warning = true; }
 }

 function select(name, persist = false) {
  const active = choices.find(item => item.dataset.choice === name)
    || choices.find(item => item.dataset.choice === fallback);
  const theme = active.dataset.choice;
  document.documentElement.dataset.theme = theme;
  for (const item of choices) item.setAttribute('aria-pressed', String(active === item));
  const title = 'Choose theme · ' + active.querySelector('span').textContent;
  button.title = title;
  button.setAttribute('aria-label', title);
  // Match the reading order to each design without reconstructing any controls.
  if (theme === 'lagoon') work.append(tabs);
  else work.prepend(tabs);

  if (persist && !privateWindow) {
   try {
    if (theme === fallback) localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, theme);
    warning = false;
   } catch { warning = true; }
  }
  document.getElementById('themeHint').textContent = (warning || privateWindow)
    ? 'Theme changes last until this popup closes.'
    : 'Changing themes keeps your subtitles and colors.';
  document.dispatchEvent(new Event('cuesync-theme'));
 }
 for (const choice of choices) {
  choice.addEventListener('click', () => {
   select(choice.dataset.choice, true);
   menu.hidePopover();
   button.focus({preventScroll:true});
  });
 }
 select(saved);
 return {reset: () => select(fallback,true)};
})();
