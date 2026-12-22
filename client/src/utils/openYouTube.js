// The real YouTube, in its own window on the left so the queue on the right stays visible.
// Used on a normal link: if pop-ups are blocked, the link opens a tab instead.
export const openYouTube = (e) => {
  const width = Math.min(1100, Math.round(window.screen.availWidth * 0.55));
  const opened = window.open('https://www.youtube.com/', 'youtube', `popup,width=${width},height=${window.screen.availHeight},left=0,top=0`);
  if (opened) e.preventDefault();
};
