import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Invite from './Invite';
import Room from './Room';
import { clearSession, getSession, saveSession } from '../utils/session';

// /room/:id is the invite link and the room itself: people already in go straight through
const RoomEntry = () => {
  const { id: roomId } = useParams();
  const [user, setUser] = useState(() => getSession(roomId));

  useEffect(() => setUser(getSession(roomId)), [roomId]);

  const handleJoined = (joined) => {
    saveSession(roomId, joined);
    setUser(getSession(roomId));
  };
  // the server no longer knows this person, for example after a database reset
  const handleRejected = useCallback(() => {
    clearSession(roomId);
    setUser(null);
  }, [roomId]);

  return user
    ? <Room key={roomId} roomId={roomId} userId={user.userId} username={user.username} onRejected={handleRejected} />
    : <Invite key={roomId} roomId={roomId} onJoined={handleJoined} />;
};

export default RoomEntry;
