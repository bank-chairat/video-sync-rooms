import { roomIdFrom } from './utils/invite';
import { getDroppedLink, getYouTubeId } from './utils/getYouTubeId';

test('a room code or a whole invite link both work', () => {
  expect(roomIdFrom(' aB3kL9dE ')).toBe('aB3kL9dE');
  expect(roomIdFrom('https://example.com/room/aB3kL9dE?x=1')).toBe('aB3kL9dE');
});

const drag = (data) => ({ getData: (type) => data[type] || '' });

test('a dropped link, title or thumbnail picture all give the video', () => {
  const id = 'WhWc3b3KhnY';
  expect(getYouTubeId(getDroppedLink(drag({ 'text/uri-list': `https://www.youtube.com/watch?v=${id}&pp=x` })))).toBe(id);
  expect(getYouTubeId(getDroppedLink(drag({ 'text/uri-list': `https://i.ytimg.com/vi/${id}/hq720.jpg?x=1` })))).toBe(id);
  expect(getYouTubeId(getDroppedLink(drag({ 'text/uri-list': `https://i.ytimg.com/an_webp/${id}/mqdefault_6s.webp`, 'text/html': '<img>' })))).toBe(id);
  expect(getYouTubeId(getDroppedLink(drag({ 'text/uri-list': 'https://x.com/a.jpg', 'text/html': `<a href="https://www.youtube.com/shorts/${id}">` })))).toBe(id);
  expect(getDroppedLink(drag({ 'text/plain': 'hello' }))).toBe('');
});
