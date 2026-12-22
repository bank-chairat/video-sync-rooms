import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import YouTubePlayer from '../components/YouTubePlayer';
import ChatPanel from '../components/ChatPanel';
import Icon from '../components/Icon';
import Logo from '../components/Logo';
import Queue from '../components/Queue';
import { useQueue } from '../utils/useQueue';
import { openYouTube } from '../utils/openYouTube';
import { getDroppedLink } from '../utils/getYouTubeId';
import { inviteLink } from '../utils/invite';

//socket initialization,
//create outside component = share across all instances of the component
import { io } from 'socket.io-client';
const socket = io(process.env.REACT_APP_API_BASE_URL || undefined); // empty: the server that sent this page
//or 'http://localhost:3001'

const NARROW = '(max-width: 559px)'; // too narrow for a side panel
const useNarrow = () => {
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches);
  useEffect(() => {
    const query = window.matchMedia(NARROW);
    const update = () => setNarrow(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return narrow;
};

const IconButton = ({ icon, label, on, onClick }) => (
  <button onClick={onClick} aria-label={label} title={label} aria-pressed={on} className={`flex rounded-full p-1.5 hover:text-ink ${on ? 'text-ink' : 'text-[#9A9A95]'}`}>
    <Icon name={icon} />
  </button>
);

const Room = ({ roomId, userId, username, onRejected }) => {
  const [open, setOpen] = useState({ queue: true, chat: true });
  const narrow = useNarrow();
  const { queue, addLink, remove, move } = useQueue(roomId, socket);
  const [currentVideoId, setCurrentVideoId] = useState(null);
  const [people, setPeople] = useState([]);
  const [note, setNote] = useState('');
  const [dragging, setDragging] = useState(false);
  const [behind, setBehind] = useState(false); // another window is in front
  const [copied, setCopied] = useState(false);
  const [showLink, setShowLink] = useState(false); // when the browser won't let us copy
  const noteTimer = useRef(null);

  // on a narrow screen there is room for one panel at a time
  const showChat = open.chat;
  const showQueue = open.queue && !(narrow && open.chat);
  const toggle = (panel) => {
    const shown = panel === 'chat' ? showChat : showQueue;
    const other = panel === 'chat' ? 'queue' : 'chat';
    setOpen(narrow ? { [panel]: !shown, [other]: false } : { ...open, [panel]: !shown });
  };
  const play = useCallback((videoId) => socket.emit('video-change', { roomId, videoId }), [roomId]);

  const say = useCallback((text) => {
    setNote(text);
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(''), 4000);
  }, []);

  // a video dropped anywhere on the page joins the queue
  useEffect(() => {
    let timer;
    const over = (e) => {
      e.preventDefault();
      setDragging(true);
      clearTimeout(timer);
      timer = setTimeout(() => setDragging(false), 200); // no more 'dragover': they left or let go
    };
    const drop = async (e) => {
      e.preventDefault();
      setDragging(false);
      const link = getDroppedLink(e.dataTransfer);
      if (!link) return say('That was not a video. Drag it by its title instead.');
      say('Adding…');
      say((await addLink(link)) || 'Added to the queue');
    };
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    return () => { clearTimeout(timer); window.removeEventListener('dragover', over); window.removeEventListener('drop', drop); };
  }, [addLink, say]);

  // YouTube's player swallows anything dragged over it. While another window is in front
  // (such as YouTube, where drags start) let the page itself receive the drag.
  useEffect(() => {
    const check = setInterval(() => setBehind(!document.hasFocus()), 250);
    return () => clearInterval(check);
  }, []);

  //join/leave effect
  useEffect(() => {
    // runs again after a lost connection, so you come back by yourself
    const join = () => socket.emit('join-room', { userId, roomId }, ({ ok, retry }) => {
      if (!ok && !retry) onRejected();
    });
    const handleJoined = (person) => say(`${person.username} joined`);
    const handleLeft = (person) => say(`${person.username} left`);

    socket.on('connect', join);
    socket.on('room-users', setPeople);
    socket.on('user-joined', handleJoined);
    socket.on('user-left', handleLeft);
    if (socket.connected) join();

    return () => {
      socket.off('connect', join);
      socket.off('room-users', setPeople);
      socket.off('user-joined', handleJoined);
      socket.off('user-left', handleLeft);
      clearTimeout(noteTimer.current);
      socket.emit('leave-room');
    };
  }, [roomId, userId, onRejected, say]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink(roomId));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setShowLink(true);
    }
  };

  const others = people.filter((p) => p.userId !== userId).map((p) => p.username);
  const watching = queue.find((v) => v.videoId === currentVideoId);

  const side = showQueue || showChat;

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <header className="flex h-12 flex-none items-center gap-1.5 px-3 text-sm">
        <Link to="/" className="mr-1.5 text-lg"><Logo /></Link>
        <p role="status" className="min-w-0 flex-1 truncate text-mute">{dragging ? 'Let go to add it to the queue' : note || (others.length ? `with ${others.join(', ')}` : 'Only you so far')}</p>
        {showLink ? (
          <input readOnly autoFocus aria-label="Invite link" className="mr-1 w-52 min-w-0 rounded-full border border-line px-4 py-1.5 tabular-nums text-xs outline-none" value={inviteLink(roomId)} onFocus={(e) => e.target.select()} onBlur={() => setShowLink(false)} />
        ) : (
          <button onClick={handleCopy} className="chip mr-1">
            {copied ? 'Link copied' : 'Copy invite link'}
          </button>
        )}
        <IconButton icon="queue" label={showQueue ? 'Close queue' : 'Open queue'} on={showQueue} onClick={() => toggle('queue')} />
        <IconButton icon="chat" label={showChat ? 'Close chat' : 'Open chat'} on={showChat} onClick={() => toggle('chat')} />
      </header>

      {/* video on the left, queue above chat on the right; stacked on a narrow screen */}
      <div className={`room-grid min-h-0 flex-1 ${side ? '' : 'room-wide'}`}>
        <div className="flex min-h-0 min-w-0 flex-col">
          <div className={`room-video relative overflow-hidden rounded-2xl ${currentVideoId ? 'bg-black' : 'bg-wash'} ${behind || dragging ? '[&_iframe]:pointer-events-none' : ''}`}>
            <YouTubePlayer socket={socket} roomId={roomId} setCurrentVideoId={setCurrentVideoId} />
            {!currentVideoId && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-wash px-6 text-center [text-wrap:balance]">
                <p className="text-mute">Find something on YouTube, then drag it here or paste its link in the queue.</p>
                <a href="https://www.youtube.com/" target="_blank" rel="noreferrer" onClick={openYouTube} className="chip bg-white">Open YouTube</a>
              </div>
            )}
          </div>
          <p className="flex h-[50px] flex-none items-center gap-2 truncate px-2 text-[13px]">
            <span className="truncate">{watching?.title || 'Nothing playing yet'}</span>
            <span className="flex-none text-mute">{watching?.channel}</span>
          </p>
        </div>

        {side && (
          <aside className={`room-side ${showQueue && showChat ? 'room-both' : ''}`}>
            {showQueue && <section aria-label="Queue panel" className="card"><Queue queue={queue} currentVideoId={currentVideoId} dragging={dragging} onAdd={addLink} onRemove={remove} onMove={move} onPlay={play} /></section>}
            {showChat && <section aria-label="Chat" className="card"><ChatPanel socket={socket} userId={userId} username={username} roomId={roomId} /></section>}
          </aside>
        )}
      </div>
    </div>
  );
};

export default Room;
