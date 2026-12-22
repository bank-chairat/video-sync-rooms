// the 11-character id from any YouTube link: watch, youtu.be, shorts, live, embed or YouTube Music
export function getYouTubeId(text) {
  const match = String(text).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:shorts\/|live\/|embed\/|v\/|watch\?(?:[^\s#]*&)?v=))([\w-]{11})(?![\w-])/i);
  return match ? match[1] : '';
}

// What was dropped may be the link, the title's text or only the thumbnail picture
// (i.ytimg.com/vi/<id>/…), so look through everything the drag carried.
export function getDroppedLink(dataTransfer) {
  const parts = ['text/uri-list', 'text/plain', 'text/html'].map((type) => dataTransfer.getData(type));
  const link = parts.find(getYouTubeId);
  if (link) return link;
  const picture = parts.join(' ').match(/ytimg\.com\/(?:vi|vi_webp|an_webp)\/([\w-]{11})\//);
  return picture ? `https://youtu.be/${picture[1]}` : '';
}
