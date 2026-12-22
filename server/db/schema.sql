-- Tables used by WeTube, written from the queries in server/models.
-- Set up a new database with:  psql "$DATABASE_URL" -f db/schema.sql

CREATE TABLE IF NOT EXISTS users (
  id         VARCHAR(255) PRIMARY KEY,
  username   VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rooms (
  id         VARCHAR(255) PRIMARY KEY,
  name       VARCHAR(255),
  host_id    VARCHAR(255),
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_users (
  user_id    VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  room_id    VARCHAR(255) NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  role       VARCHAR(20)  NOT NULL DEFAULT 'viewer',
  joined_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, room_id)
);

CREATE TABLE IF NOT EXISTS videos (
  id         SERIAL PRIMARY KEY,
  room_id    VARCHAR(255) NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  video_url  TEXT         NOT NULL,
  queue      INTEGER      NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id         SERIAL PRIMARY KEY,
  room_id    VARCHAR(255) NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id    VARCHAR(255) REFERENCES users(id) ON DELETE SET NULL,
  message    TEXT         NOT NULL,
  sent_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS videos_room_queue ON videos (room_id, queue);
CREATE INDEX IF NOT EXISTS messages_room_time ON messages (room_id, sent_at);
