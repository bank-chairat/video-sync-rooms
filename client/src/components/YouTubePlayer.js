//Real-time synced YouTube player
import { useEffect, useRef } from 'react';
import { getYouTubeId } from '../utils/getYouTubeId';
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || '';

const YouTubePlayer = ({socket, roomId, setCurrentVideoId}) => {
  const playerRef = useRef(null);         //hold reference to YT playere instance, so we can access it without causing re-renders
  const isRemoteChange = useRef(false);   // to prevent event loop
  const isPlayerReady = useRef(false);
  const isCatchingUp = useRef(false);     // our own first 'playing' after joining: not news to the others

  const changedAt = useRef(0);            // when the room last switched video
  const currentVideoIdRef = useRef(null);
  const currentQueueRef = useRef(null);
    
  const onPlayerReady = (event) => {
    playerRef.current = event.target; // *****save the real YT.Player instance
    isPlayerReady.current = true;

    //someone is already watching: start where they are. Otherwise start the queue
    socket.emit('request-current-video', roomId, (now) => {
      if (!now) return loadFirstVideo();

      isCatchingUp.current = now.playing;
      const start = { videoId: now.videoId, startSeconds: now.time };
      if (now.playing) playerRef.current.loadVideoById(start);
      else playerRef.current.cueVideoById(start);
      setCurrentVideoId(now.videoId);
      currentVideoIdRef.current = now.videoId;
    });
  };

  const loadFirstVideo = async () => {
    if (!isPlayerReady.current || currentVideoIdRef.current) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/video/first/${roomId}`, { cache: 'no-store' });
      if (!res.ok) return; //empty queue
      const videoId = getYouTubeId((await res.json()).video_url);
      if (!videoId || currentVideoIdRef.current) return;

      playerRef.current.loadVideoById(videoId);
      setCurrentVideoId(videoId);     // Update shared state here
      currentVideoIdRef.current = videoId;
      socket.emit('video-start', { roomId, videoId });
    } catch (err) {
      console.error('[CLIENT] Error loading first video:', err);
    }
  };

  //detect state (play/pause) changes
  const onPlayerStateChange = (event) => {
    const player = playerRef.current;
    console.log('Player: ', player)
    if (!player) return;
  
    if (isCatchingUp.current && event.data === window.YT.PlayerState.PLAYING) {
      isCatchingUp.current = false;
      return;
    }

    if (isRemoteChange.current) {
      // console.log('Ignoring remote-triggered state change');
      return;
    }

    const state = event.data;
    // console.log('Player state code:', state);
    const currentTime = player.getCurrentTime(); 

    let type;

    if (state === window.YT.PlayerState.PLAYING) {
      type = 'play';
    } else if (state === window.YT.PlayerState.PAUSED) {
      type = 'pause';
    }
  
    if (type) {
      console.log('Emitting video-event:', { type, time: currentTime, roomId });
      socket.emit('video-event', {
        type,
        time: currentTime,
        roomId,
      });
      // console.log('[SOCKET EMIT] video-event:', { type, time: currentTime, roomId });
    }

    // an 'ended' right after a change belongs to the previous video
    if (state === window.YT.PlayerState.ENDED && Date.now() - changedAt.current > 1500) {
      console.log('[CLIENT] Video ended, getting next in queue...');
      fetchNextVideo();
    }
    
  };
  
  const fetchNextVideo = async () => {
    const videoId = currentVideoIdRef.current;
    if (!videoId) {
      console.warn('No currentVideoId set yet, cannot fetch next video.');
      return;  // exit early to avoid bad fetch
    }

    try {
      const currentVideo = await fetch(`${API_BASE_URL}/api/video/find/${roomId}?videoUrl=https://www.youtube.com/watch?v=${videoId}`);
      const currentData = await currentVideo.json();
      const currentQueue = currentData.queue;            //queue is simply integer
      
      // Update local ref with current queue
      currentQueueRef.current = currentQueue;
      // console.log('room:', roomId, 'q:', videoId)
      // console.log('currentData:', currentQueue)
      // console.log('currentQueue:', currentQueue)
      const res = await fetch(`${API_BASE_URL}/api/video/next/${roomId}/${currentQueue}`);
      if (!res.ok) {
        console.log('[CLIENT] No next video in queue');
        return;
      }
  
      const nextVideo = await res.json();
      const nextVideoId = getYouTubeId(nextVideo.video_url);
  
      // ask only: the server answers everyone (us too) with one 'video-change',
      // and ignores the same request from the other viewers
      socket.emit('video-change', { videoId: nextVideoId, roomId, after: videoId });
    } catch (err) {
      console.error('[CLIENT] Failed to fetch next video:', err);
    }
  };

  //create the player (Room joins and leaves the room)
  useEffect(() => {
    //load YouTube Iframe API & create the player
    const loadPlayer = () => {
      if (!window.YT) {
        console.error('YT API not loaded');
        return;
      }

      playerRef.current = new window.YT.Player('yt-player',{
        // height: '100%',
        // width: '100%',
        videoId: '', 
        events: {
          onReady: onPlayerReady,
          onStateChange: onPlayerStateChange,
        },
      });
    };

    if (!window.YT || !window.YT.Player) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(tag);
      window.onYouTubeIframeAPIReady = loadPlayer;
    } else {
      loadPlayer();
    }
    
  }, [roomId]);

  // a new room is empty: the first video added starts by itself
  useEffect(() => {
    socket.on('queue-updated', loadFirstVideo);
    return () => socket.off('queue-updated', loadFirstVideo);
  }, [roomId, socket]);

  // handleVideoChange
  useEffect(() => {
    const handleVideoChange = ({ videoId, roomId: fromRoom }) => {
      if (fromRoom !== roomId) return;
      const player = playerRef.current;
      if (player && isPlayerReady.current && videoId) {
        console.log('[CLIENT] Received video-change:', videoId);
        player.loadVideoById(videoId);
        setCurrentVideoId(videoId);
        currentVideoIdRef.current = videoId;
        changedAt.current = Date.now();
      }
    };
  
    socket.on('video-change', handleVideoChange);
  
    return () => {
      socket.off('video-change', handleVideoChange);
    };
  }, [roomId]);
  
  //hanle video-events (play/pause) from others users 
  useEffect(()  => {
    const handleVideoEvent = ({ type, time, roomId: fromRoom }) => {
      console.log('Received video-event:', { type, time, fromRoom, currentRoom: roomId });

      if (fromRoom && fromRoom !== roomId) return;

      const player = playerRef.current;
      if (!player) return;

      isRemoteChange.current = true;

      if (type === 'play') {
        player.seekTo(time, true);
        player.playVideo();
      } else if (type === 'pause') {
        player.seekTo(time, true);
        player.pauseVideo();
      }

      // Reset the flag shortly after to allow future local actions
      setTimeout(() => {
        isRemoteChange.current = false;
      }, 500); // tune this delay if needed
    };

    socket.on('video-event', handleVideoEvent);
    return () => socket.off('video-event', handleVideoEvent);
  }, [roomId, socket]);

  // periodically send current time to server (is this the best solution?)
  useEffect(() => {
    console.log('[CLIENT] Starting periodic time sender');
    let intervalId;
  
    const sendCurrentTime = () => {
      const player = playerRef.current;
      if (player && isPlayerReady.current) {
        const state = player.getPlayerState();
        // Send update only if video is playing
        if (state === window.YT.PlayerState.PLAYING) {
          const currentTime = player.getCurrentTime();
          socket.emit('video-time-update', { roomId, time: currentTime });
          console.log('[CLIENT] Sent current time:', currentTime);
        }
      }
    };
  
    intervalId = setInterval(sendCurrentTime, 1500); // every 1.5 seconds
  
    return () => {
      clearInterval(intervalId);
      console.log('[CLIENT] Cleared interval');
    };
  }, [roomId, socket]);

  return (
    <div className="h-full w-full">
      <div id="yt-player" className="w-full h-full"/>
    </div>
  )
};

export default YouTubePlayer;