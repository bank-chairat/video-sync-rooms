import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || '';

const ChatPanel = ({ socket, username, userId, roomId }) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const listRef = useRef(null);

  // history first, then live messages
  useEffect(() => {
    let current = true;
    fetch(`${API_BASE_URL}/api/message/${roomId}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((history) => { if (current) setMessages(history); })
      .catch((err) => console.error('Failed to fetch messages:', err));

    const handleReceive = (message) => setMessages((prev) => [...prev, message]);
    socket.on('chat:receive', handleReceive);
    return () => { current = false; socket.off('chat:receive', handleReceive); };
  }, [roomId, socket]);

  // keep the newest message in view
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    // the server adds who sent it, from the connection
    socket.emit('chat:send', {
      roomId,
      text: input.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
    });
    setInput('');
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ul ref={listRef} role="log" className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 pt-2 text-[13px]">
        {messages.map((message, i) => {
          const mine = message.userid === userId;
          return (
            <li key={i} className={`mb-1.5 break-words ${i === 0 ? 'mt-auto' : ''} ${mine ? 'text-right' : ''}`}>
              <span className="block text-xs text-mute">{mine ? '' : `${message.user} `}{message.time}</span>
              <span className={mine ? 'inline-block max-w-full rounded-xl bg-soft px-2.5 py-1 text-left' : ''}>{message.text}</span>
            </li>
          );
        })}
      </ul>
      <form onSubmit={handleSend} className="m-1.5 flex flex-none items-stretch rounded-full bg-wash">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Message as ${username}`} aria-label={`Message as ${username}`} autoComplete="off" className="min-w-0 flex-1 bg-transparent py-2 pl-4 text-[13px] outline-none placeholder:text-mute" />
        <button aria-label="Send" className="flex items-center rounded-full pl-2 pr-3.5 text-mute hover:text-ink">
          <Icon name="send" />
        </button>
      </form>
    </div>
  );
};

export default ChatPanel;
