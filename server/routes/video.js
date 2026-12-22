const express = require('express');
const videoModel = require('../models/videoModel');
const rooms = require('../roomState');

module.exports = function(io) {
  const router = express.Router();

  router.post('/', async (req, res) => {
    let { roomId, videoUrl } = req.body; //change it to const later
    if (!roomId) roomId = 'YrhCpNvw';
    if (!videoUrl) videoUrl = 'https://www.youtube.com/watch?v=wg4D8KnKOVM&list=RDwg4D8KnKOVM&start_radio=1';
  
    try {
      const result = await videoModel.addNewVideo({ roomId, videoUrl });
      console.log('added:', result.room_id, result.video_url)
      
      //update queue real time
      io.to(roomId).emit('queue-updated');

      res.status(201).json({ message: 'Video added successfully', video: result });
    } catch (error) {
      console.log('error happened', error)
      res.status(500).json({ error: error.message });
    }
  })
  
  // title, channel and thumbnail from YouTube's public oEmbed address: no API key needed
  router.get('/info/:videoId', async (req, res) => {
    const { videoId } = req.params;
    if (!/^[\w-]{11}$/.test(videoId)) return res.status(422).json({ error: 'YouTube has no such video' });
    try {
      const url = encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`);
      const answer = await fetch(`https://www.youtube.com/oembed?format=json&url=${url}`, { signal: AbortSignal.timeout(4000) });
      if (answer.status === 401 || answer.status === 403) return res.status(422).json({ error: "Its owner doesn't allow it outside YouTube" });
      if (answer.status === 400 || answer.status === 404) return res.status(422).json({ error: 'YouTube has no such video' });
      if (!answer.ok) throw new Error(`YouTube answered ${answer.status}`);
      const { title, author_name: channel, thumbnail_url: thumbnail } = await answer.json();
      res.json({ title, channel, thumbnail });
    } catch (error) {
      console.error('Could not read video info:', error.message);
      res.status(502).json({ error: 'YouTube is not answering' });
    }
  });

  // move videos around in the queue
  router.put('/order', async (req, res) => {
    const { roomId, ids } = req.body || {};
    if (!roomId || !Array.isArray(ids) || !ids.every(Number.isInteger)) return res.status(400).json({ error: 'roomId and ids are required' });
    try {
      await videoModel.reorderVideos(roomId, ids, rooms[roomId]?.videoId);
      io.to(roomId).emit('queue-updated');
      res.json({ ok: true });
    } catch (error) {
      console.error('Error moving video:', error);
      res.status(500).json({ error: 'Could not move the video' });
    }
  });

  //get all videos
  router.get('/:roomId', async (req, res) => {
    let { roomId } = req.params;
    console.log('Room ID from params:', roomId);
  
    try {
      const videos = await videoModel.getVideos(roomId);
      console.log('Videos:', videos)
      res.json(videos);
    } catch (error) {
      console.log('there is error', error)
      res.status(500).json({ error: error.message });
    }
  })
  
  router.delete('/', async (req, res) => {
    let { roomId, videoUrl } = req.body;
    if (!roomId) roomId = 'YrhCpNvw';
    if (!videoUrl) {
      return res.status(400).json({ error: 'videoUrl is required' });
    }
  
    try {
      const deletedVideo = await videoModel.removeVideo(roomId, videoUrl);
      if (deletedVideo) {
        console.log('Deleted video:', deletedVideo);

        //update queue
        io.to(roomId).emit('queue-updated');

        res.json({ message: 'Video removed successfully', video: deletedVideo });
      } else {
        res.status(404).json({ message: 'Video not found' });
      }
    } catch (error) {
      console.log('Error deleting video:', error);
      res.status(500).json({ error: error.message });
    }
  });

  router.get('/first/:roomId', async (req, res) => {
    let { roomId } = req.params;
    console.log('[BACKEND] GET /first/:roomId', roomId);

    try {
      const firstVideo = await videoModel.getFirstQueue(roomId);
      console.log('[BACKEND] First video:', firstVideo); 
      if (firstVideo) {
        res.json(firstVideo);
      } else {
        res.status(404).json({ message: 'No videos in queue' });
      }
    } catch (error) {
      console.log('Error fetching first video:', error);
      res.status(500).json({ error: error.message });
    }
  });

  router.get('/next/:roomId/:currentQueue', async (req, res) => {
    const { roomId, currentQueue } = req.params;
  
    try {
      const nextVideo = await videoModel.getNextQueue(roomId, parseInt(currentQueue));
      if (nextVideo) {
        res.json(nextVideo);
      } else {
        res.status(404).json({ message: 'No next video in queue' });
      }
    } catch (error) {
      console.error('Error fetching next video:', error);
      res.status(500).json({ error: error.message });
    }
  });

  //get/find video in queue (of each room)
  router.get('/find/:roomId', async (req, res) => {
    const { roomId } = req.params;
    const { videoUrl } = req.query;
  
    if (!videoUrl) {
      return res.status(400).json({ error: 'videoUrl query parameter is required' });
    }
  
    try {
      const video = await videoModel.getVideoInQueue(roomId, videoUrl);
      if (video) {
        res.json(video);
      } else {
        res.status(404).json({ message: 'Video not found in queue' });
      }
    } catch (error) {
      console.error('Error fetching video by URL:', error);
      res.status(500).json({ error: error.message });
    }
  });

  return router;
}


