import { useCallback, useEffect, useState } from 'react';
import { getYouTubeId } from './getYouTubeId';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || '';
const details = new Map(); // each title is looked up once

// title, channel and thumbnail. An error with a status means YouTube refused this video
const getVideoDetails = async (videoId) => {
  if (details.has(videoId)) return details.get(videoId);
  const res = await fetch(`${API_BASE_URL}/api/video/info/${videoId}`);
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status });
  details.set(videoId, data);
  return data;
};
const plain = (videoId) => ({ title: 'YouTube video', channel: '', thumbnail: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg` });

const send = (method, body, path = '') => fetch(`${API_BASE_URL}/api/video${path}`, {
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
}).then((res) => { if (!res.ok) throw new Error('Request failed'); });

// the room's queue, kept up to date for everyone
export const useQueue = (roomId, socket) => {
  const [queue, setQueue] = useState([]);

  useEffect(() => {
    let latest = 0;
    const load = async () => {
      const turn = ++latest;
      try {
        const res = await fetch(`${API_BASE_URL}/api/video/${roomId}`);
        const rows = await res.json();
        const videos = await Promise.all((Array.isArray(rows) ? rows : []).map(async (row) => {
          const videoId = getYouTubeId(row.video_url);
          return { ...row, videoId, ...(await getVideoDetails(videoId).catch(() => plain(videoId))) };
        }));
        if (turn === latest) setQueue(videos); // an older, slower answer must not win
      } catch (error) {
        console.error('Failed to fetch queue:', error);
      }
    };
    load();
    socket.on('queue-updated', load);
    socket.on('connect', load);
    return () => { latest = -1; socket.off('queue-updated', load); socket.off('connect', load); };
  }, [roomId, socket]);

  // adds a pasted or dropped link; answers with what went wrong, or nothing
  const addLink = useCallback(async (text) => {
    const videoId = getYouTubeId(text);
    if (!videoId) return 'No YouTube video in that link';
    if (queue.some((v) => v.videoId === videoId)) return 'Already in the queue';
    try {
      await getVideoDetails(videoId);
    } catch (error) {
      if (error.status === 422) return error.message; // private, missing or not allowed outside YouTube
    }
    try {
      await send('POST', { roomId, videoUrl: `https://www.youtube.com/watch?v=${videoId}` });
      return '';
    } catch {
      return 'Could not add it. Try again.';
    }
  }, [roomId, queue]);
  const remove = useCallback((videoUrl) => send('DELETE', { roomId, videoUrl }), [roomId]);

  // shows the new order at once; the server then tells everyone, or we go back if it failed
  const move = useCallback(async (ids) => {
    let before;
    setQueue((now) => { before = now; return ids.map((id) => now.find((v) => v.id === id)).filter(Boolean); });
    try { await send('PUT', { roomId, ids }, '/order'); } catch (error) { setQueue(before); throw error; }
  }, [roomId]);

  return { queue, addLink, remove, move };
};
