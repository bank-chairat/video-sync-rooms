import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CityClocks from '../components/CityClocks';
import Logo from '../components/Logo';
import { createRoom } from '../utils/api';
import { saveSession } from '../utils/session';
import { roomIdFrom } from '../utils/invite';

const Home = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [joining, setJoining] = useState(false); // the "I have a code" form
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Enter your name first');
    setBusy(true);
    setError('');
    try {
      const { room, user } = await createRoom(name.trim());
      saveSession(room.id, user);
      navigate(`/room/${room.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  // the room's own page checks the code and asks for a name, exactly as an invite link does
  const handleCode = (e) => {
    e.preventDefault();
    const roomId = roomIdFrom(code);
    if (!roomId) return setError('Enter a room code or paste an invite link');
    navigate(`/room/${encodeURIComponent(roomId)}`);
  };

  const swap = () => { setJoining(!joining); setError(''); };

  return (
    <div className="page">
      <main>
        <div className="flex items-baseline gap-2.5">
          <h1 className="text-[2.6rem]"><Logo /></h1>
          <span className="text-sm text-mute">by Bank</span>
        </div>
        <p className="mt-1 text-lg text-mute">Watch videos together, wherever you both are.</p>

        <div className="gap"><CityClocks /></div>

        {joining ? (
          <form onSubmit={handleCode} noValidate>
            <label htmlFor="code" className="sr-only">Room code or invite link</label>
            <input id="code" className="field" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Room code or invite link" autoComplete="off" autoCapitalize="none" spellCheck="false" autoFocus />
            <button className="btn mt-3">Continue</button>
          </form>
        ) : (
          <form onSubmit={handleCreate} noValidate>
            <label htmlFor="name" className="sr-only">Your name</label>
            <input id="name" placeholder="Your name" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="nickname" />
            <button className="btn mt-3" disabled={busy}>{busy ? 'Creating room…' : 'Create a room'}</button>
          </form>
        )}

        {/* a problem takes the place of the hint, so nothing moves */}
        <p className="mt-3 text-sm text-mute">
          {error && <span role="alert" className="mr-3 text-red-700">{error}</span>}
          {!error && (joining ? 'Starting something new? ' : 'Got a code from a friend? ')}
          <button type="button" className="link text-ink" onClick={swap}>{joining ? 'Create a room' : 'Join a room'}</button>
        </p>
      </main>
    </div>
  );
};

export default Home;
