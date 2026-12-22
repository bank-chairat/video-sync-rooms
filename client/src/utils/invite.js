export const inviteLink = (roomId) => `${window.location.origin}/room/${roomId}`;

// accepts a room code or a whole invite link
export const roomIdFrom = (text) => {
  const link = text.trim().match(/\/room\/([\w-]+)/);
  return link ? link[1] : text.trim();
};
