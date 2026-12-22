const BASE = process.env.REACT_APP_API_BASE_URL || '';

const call = async (path, options) => {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, options);
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || 'Something went wrong. Try again.');
    error.status = res.status;
    throw error;
  }
  return data;
};

const post = (path, body) => call(path, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const getRoom = (roomId) => call(`/api/room/${encodeURIComponent(roomId)}`);
export const createRoom = (username) => post('/api/room', { username });
export const joinRoom = (roomId, username) => post(`/api/room/${encodeURIComponent(roomId)}/join`, { username });
