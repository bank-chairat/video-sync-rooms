import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import Home from './pages/Home';
import RoomEntry from './pages/RoomEntry';

// old links carried the sender's own id and name: drop them and ask for a name instead
const OldRoomLink = () => <Navigate to={`/room/${useParams().id}`} replace />;

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/room/:id" element={<RoomEntry />} />
      <Route path="/room/:id/:userId/:username" element={<OldRoomLink />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
