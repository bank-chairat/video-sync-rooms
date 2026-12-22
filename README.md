# WeTube

Watch YouTube together, in sync, from anywhere. Create a room, send the link, and everyone sees the same video at the same moment, with a shared queue and chat beside it.

I built it for people who are far apart and still want to watch something together, without counting "3, 2, 1, play" over a call.

## What it does

- **Rooms by link:** create a room, copy the invite link, and a friend joins with just a name. No accounts.
- **Synced playback:** play, pause and seek reach everyone in the room, and people who join late start at the right moment.
- **Shared queue:** paste or drag in YouTube links, then drag to reorder. The next video starts by itself.
- **Live chat** beside the video.
- **Two clocks** on the main page, one for each person. Click a clock to change its city.
- **A logo in sync:** its colors follow the clock, so everyone sees the same pair at the same time.

## Built with

React 19, Tailwind CSS, Socket.IO, Node.js, Express 5, PostgreSQL, YouTube IFrame Player API

## Try it on your computer

You need Node.js 20 or newer. No database to set up: this uses a small one that lives in memory and is empty again after you stop it.

```
cd client
npm install
REACT_APP_API_BASE_URL= npm run build
cd ../server
npm install
npm run try
```

Then open http://localhost:3001. To see the syncing, open the invite link in a second window.

## Run it for real

1. Create a PostgreSQL database and run `server/db/schema.sql` in it.
2. Set these on the server, then `npm start` in `server`:

| Name | What it is |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `FRONTEND_URL` | Address of the site, for CORS |
| `PORT` | Optional, 3001 if not set |

3. Set `REACT_APP_API_BASE_URL` to the server's address when building `client`.

Keep these in `.env` files, which git ignores. YouTube titles come from its public oEmbed endpoint, so no YouTube API key is needed.

## How it works

The server keeps what each room is playing and since when. Every play, pause, seek or video change goes through Socket.IO to the others in the room, and each browser moves its own YouTube player to match. Rooms, people, the queue and messages are stored in PostgreSQL.

```
client/   React app
server/   Express API, Socket.IO, database code
demo/     Portfolio demos, one HTML file each, with a pretend server:
          index.html is the full one, mini.html is a short loop that plays by itself
```

The full demo is a small pretend browser: create a room, then open its link in new tabs to join as up to six people. YouTube needs a web address to play, so serve the folder instead of double-clicking the file: `npx serve demo`. Without YouTube it shows drawn sample videos.

WeTube is a personal project and is not affiliated with YouTube.
