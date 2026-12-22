import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { getRoom, joinRoom } from '../utils/api';

const list = (names) => (names.length < 3 ? names.join(' and ') : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`);

const Page = ({ children }) => (
  <div className="page">
    <p className="text-xl"><Logo /></p>
    <main>{children}</main>
  </div>
);

const Invite = ({ roomId, onJoined }) => {
  const [room, setRoom] = useState(null);
  const [problem, setProblem] = useState(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    const look = () => getRoom(roomId)
      .then((data) => { if (current) { setRoom(data); setProblem(null); } })
      .catch((err) => { if (current) setProblem(err); });
    look();
    const timer = setInterval(look, 10000); // keeps "is here now" true while they type
    return () => { current = false; clearInterval(timer); };
  }, [roomId]);

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Enter your name first');
    setBusy(true);
    setError('');
    try {
      const { user } = await joinRoom(roomId, name.trim());
      onJoined(user);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (!room && problem) {
    const missing = problem.status === 404;
    return (
      <Page>
        <h1 className="text-3xl font-normal tracking-tight">{missing ? 'This room doesn’t exist' : 'The room didn’t open'}</h1>
        <p className="mt-3 text-mute">
          {missing
            ? <>Nothing was found for <span className="tabular-nums text-ink break-all">{roomId}</span>. Ask your friend to copy the invite link again, or start a room of your own.</>
            : problem.message}
        </p>
        <Link to="/" className="btn mt-8">{missing ? 'Create a room' : 'Back to the start'}</Link>
      </Page>
    );
  }
  if (!room) return <Page><p className="text-mute">Opening the room…</p></Page>;

  const here = room.here;
  const inviter = here[0] || room.host || 'Your friend';

  return (
    <Page>
      <h1 className="text-3xl font-normal tracking-tight">{inviter} invited you to watch together</h1>

      {/* the two of you, joined by a line; your side fills in as you type */}
      <div className="gap flex items-start gap-4">
        <div className="max-w-[42%]">
          <p className="truncate text-xl">{here.length ? list(here) : inviter}</p>
          <p className="mt-1 text-sm text-mute">{here.length ? 'In the room now' : 'Not here yet'}</p>
        </div>
        <div className="mt-3.5 h-px flex-1 bg-line" aria-hidden="true" />
        <div className="max-w-[42%] text-right">
          <p className={`truncate text-xl ${name.trim() ? '' : 'text-mute'}`}>{name.trim() || 'You'}</p>
          <p className="mt-1 text-sm text-mute">{name.trim() ? 'Ready to join' : 'Add your name'}</p>
        </div>
      </div>

      <form onSubmit={handleJoin} noValidate>
        <label htmlFor="name" className="sr-only">Your name</label>
        <input id="name" placeholder="Your name" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="nickname" autoFocus />
        <button className="btn mt-3" disabled={busy}>{busy ? 'Joining…' : 'Join the room'}</button>
        <p role="alert" className="mt-2 h-5 text-sm text-red-700">{error}</p>
      </form>
    </Page>
  );
};

export default Invite;
