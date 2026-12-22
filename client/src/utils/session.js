// Who you are in each room. Kept in this browser tab, never in the link,
// so sharing the address can't let someone in as you.
const key = (roomId) => `wetube:${roomId}`;
const memory = {}; // used when the browser blocks storage

export const getSession = (roomId) => {
  try {
    return JSON.parse(sessionStorage.getItem(key(roomId))) || memory[roomId] || null;
  } catch {
    return memory[roomId] || null;
  }
};

export const saveSession = (roomId, user) => {
  memory[roomId] = { userId: user.id, username: user.username };
  try { sessionStorage.setItem(key(roomId), JSON.stringify(memory[roomId])); } catch { /* memory is enough */ }
};

export const clearSession = (roomId) => {
  delete memory[roomId];
  try { sessionStorage.removeItem(key(roomId)); } catch { /* nothing stored */ }
};

// the two cities on the main page, remembered in this browser
export const getCities = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('wetube:cities'));
    saved.forEach(({ name, timeZone }) => { if (!name) throw new Error(); new Intl.DateTimeFormat('en-US', { timeZone }); });
    return saved.length === 2 ? saved : null;
  } catch {
    return null;
  }
};

export const saveCities = (cities) => {
  try { localStorage.setItem('wetube:cities', JSON.stringify(cities)); } catch { /* back to the usual two next time */ }
};
