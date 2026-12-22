import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { getYouTubeId } from '../utils/getYouTubeId';
import { openYouTube } from '../utils/openYouTube';

const Queue = ({ queue, currentVideoId, dragging, onAdd, onRemove, onMove, onPlay }) => {
  const [link, setLink] = useState('');
  const [error, setError] = useState('');

  const addLink = async (text) => {
    const problem = await onAdd(text);
    setError(problem);
    if (!problem) setLink('');
  };

  const handlePaste = (e) => {
    const text = e.clipboardData.getData('text');
    if (getYouTubeId(text)) { e.preventDefault(); addLink(text); }
  };
  const handleRemove = async (videoUrl) => {
    try { await onRemove(videoUrl); } catch { setError('Could not remove it. Try again.'); }
  };

  // Drag a video to move it. With a finger, hold first, so scrolling still works.
  const listRef = useRef(null);
  const grab = useRef(null);         // where the drag started
  const justMoved = useRef(false);   // the click that ends a drag must not play the video
  const [moving, setMoving] = useState(null); // { id, from, to, dy, height }
  const queueRef = useRef(queue);
  queueRef.current = queue;

  // videos above the playing one have had their turn; only what comes after it can be arranged
  const playingAt = queue.findIndex((v) => v.videoId === currentVideoId);
  const limit = (from, to) => {
    if (playingAt < 0) return Math.max(0, Math.min(queue.length - 1, to));
    if (from > playingAt) return Math.max(playingAt + 1, Math.min(queue.length - 1, to));
    return to >= playingAt ? Math.min(queue.length - 1, to) : from; // a played one can go back in line
  };

  const moveTo = async (id, wanted) => {
    const ids = queueRef.current.map((v) => v.id);
    const from = ids.indexOf(id);
    if (from < 0 || from === playingAt) return;
    const to = limit(from, wanted);
    if ( to < 0 || to >= ids.length || to === from) return;
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    try { await onMove(ids); } catch { setError('Could not move it. Try again.'); }
  };

  const handleGrab = (e, video, from) => {
    if (e.button || e.target.closest('[data-remove]') || queue.length < 2 || from === playingAt) return;
    const list = listRef.current;
    const height = e.currentTarget.getBoundingClientRect().height;
    const g = { id: video.id, from, height, x: e.clientX, y: e.clientY, scroll: list.scrollTop, on: false, to: from };
    grab.current = g;
    justMoved.current = false;
    if (e.pointerType === 'touch') g.hold = setTimeout(() => { g.on = true; setMoving({ ...g, dy: 0 }); }, 350);

    const stop = (drop) => {
      clearTimeout(g.hold);
      g.end();
      grab.current = null;
      if (!g.on) return;
      justMoved.current = true;
      setTimeout(() => { justMoved.current = false; }, 0);
      setMoving(null);
      if (drop) moveTo(g.id, g.to);
    };
    const onMovePointer = (m) => {
      const far = Math.hypot(m.clientX - g.x, m.clientY - g.y) > 5;
      if (!g.on && far) {
        if (e.pointerType === 'touch') return stop(false); // moved before holding: it's a scroll
        g.on = true;
      }
      if (!g.on) return;
      const box = list.getBoundingClientRect();
      if (m.clientY < box.top + 16) list.scrollTop -= 8;
      if (m.clientY > box.bottom - 16) list.scrollTop += 8;
      let dy = m.clientY - g.y + list.scrollTop - g.scroll;
      g.to = limit(g.from, g.from + Math.round(dy / height));
      if (g.from > playingAt) dy = Math.max(dy, (playingAt + 1 - g.from) * height); // stops at the playing one
      setMoving({ id: g.id, from: g.from, to: g.to, height, dy });
    };
    const onUp = () => stop(true);
    const onCancel = () => stop(false);
    const onKey = (k) => { if (k.key === 'Escape') stop(false); };
    const noScroll = (t) => { if (g.on) t.preventDefault(); };
    window.addEventListener('pointermove', onMovePointer);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onKey);
    window.addEventListener('touchmove', noScroll, { passive: false });
    g.end = () => {
      window.removeEventListener('pointermove', onMovePointer);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchmove', noScroll);
    };
  };
  useEffect(() => () => { clearTimeout(grab.current?.hold); grab.current?.end(); }, []);

  // the held video follows the pointer; the ones it passes step aside
  const shift = (id, i) => {
    if (!moving) return undefined;
    if (id === moving.id) return { transform: `translateY(${moving.dy}px)`, position: 'relative', zIndex: 1, cursor: 'grabbing' };
    const { from, to, height } = moving;
    const step = i > from && i <= to ? -height : i < from && i >= to ? height : 0;
    return { transform: `translateY(${step}px)`, transition: 'transform 120ms' };
  };

  // start the list at the playing video; the ones already played are a scroll up
  const playingRow = useRef(null);
  const playingKey = playingAt < 0 ? null : queue[playingAt].id;
  useEffect(() => {
    if (playingRow.current && listRef.current) listRef.current.scrollTop = playingRow.current.offsetTop - listRef.current.offsetTop;
  }, [playingKey, playingAt]);

  return (
    <div className={`flex h-full min-h-0 flex-col ${dragging ? 'bg-wash' : ''}`}>
      <form className="m-1.5 flex flex-none rounded-full bg-wash" onSubmit={(e) => { e.preventDefault(); addLink(link); }}>
        <input value={link} onChange={(e) => { setLink(e.target.value); setError(''); }} onPaste={handlePaste} placeholder="Drop or paste link" aria-label="Drop or paste a YouTube link" autoComplete="off" className="w-full min-w-0 bg-transparent py-2 pl-4 pr-1 text-[13px] outline-none placeholder:text-mute" />
        {link.trim()
          ? <button className="chip-in">Add</button>
          : <a href="https://www.youtube.com/" target="_blank" rel="noreferrer" onClick={openYouTube} title="Opens YouTube in a new window" className="chip-in">Add videos</a>}
      </form>
      {error && <p role="alert" className="px-5 pb-1 text-xs text-red-700">{error}</p>}

      <ul ref={listRef} className={`min-h-0 flex-1 overflow-y-auto px-1.5 pb-1.5 ${moving ? 'select-none' : ''}`} aria-label="Queue">
        {queue.length === 0 && <li className="px-1.5 py-1 text-[13px] text-mute">Nothing in the queue yet.</li>}
        {queue.map((video, i) => {
          const playing = video.videoId === currentVideoId;
          return (
            <li
              key={video.id}
              ref={playing ? playingRow : null}
              onPointerDown={(e) => handleGrab(e, video, i)}
              onClickCapture={(e) => { if (justMoved.current) { e.preventDefault(); e.stopPropagation(); } }}
              onContextMenu={(e) => { if (grab.current?.on) e.preventDefault(); }}
              style={shift(video.id, i)}
              className={`flex items-center rounded-xl ${playing || moving?.id === video.id ? 'bg-wash' : moving ? 'bg-white' : 'hover:bg-wash'}`}
            >
              <button onClick={() => !playing && onPlay(video.videoId)} title={playing ? video.title : `${video.title}\nClick to play, drag to move`}
                onKeyDown={(e) => {
                  const step = e.altKey && { ArrowUp: -1, ArrowDown: 1 }[e.key];
                  if (step) { e.preventDefault(); moveTo(video.id, i + step); }
                }}
                className={`flex min-w-0 flex-1 items-center gap-2.5 px-1.5 py-1 text-left ${i < playingAt ? 'opacity-50' : ''}`}>
                <img src={video.thumbnail} alt="" draggable={false} className="h-[30px] w-[54px] flex-none rounded-md bg-line object-cover" />
                <span className="min-w-0 text-[13px] leading-tight">
                  <span className="block truncate">{video.title}</span>
                  <span className={`block truncate text-xs ${playing ? '' : 'text-mute'}`}>{playing ? 'Playing now' : i < playingAt ? 'Played' : video.channel}</span>
                </span>
              </button>
              {!playing && (
                <button data-remove onClick={() => handleRemove(video.video_url)} aria-label={`Remove ${video.title}`} className="flex flex-none rounded-full p-1.5 text-mute hover:text-ink">
                  <Icon name="close" size={14} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default Queue;
