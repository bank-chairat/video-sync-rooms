const express = require('express');
const app = express();
const http = require('http').createServer(app);
require('dotenv').config();

const corsOrigin = process.env.FRONTEND_URL || 'https://2gether-zeta.vercel.app'; //will use later 
const cors = require('cors');
app.use(cors({
  origin: corsOrigin,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));


const io = require('socket.io')(http, {               //create socket.io server instance and attaches it to heep node.js server
  cors: {                                             //deal with differnent ports of frontend and backend
    origin: corsOrigin,                                     //allow all domain, fix in production
    methods: ['GET', 'POST']  ,                         //specified methods allowed
    credentials: true                   //****** */
  }
});
const socketHandler = require('./socket');
socketHandler(io);

app.use(express.json());


app.get('/', (req, res, next) => {
  if (process.env.CLIENT_BUILD) return next();
  console.log('hi from backend');
  res.send('Backend is working!');
});

app.post('/api/test', (req, res) => {
  console.log('Test route request body:', req.body);
  res.json({ received: req.body });
});

//Room API routes
const roomRoutes = require('./routes/room')(io);
app.use('/api/room', roomRoutes);

//Video API routes
const videoRoutes = require('./routes/video')(io);
app.use('/api/video', videoRoutes)

//Message API routes
const messageRoutes = require('./routes/message');
app.use('/api/message', messageRoutes)

// Room-User API routes
const roomUserRoutes = require('./routes/roomUser');
app.use('/api/room_user', roomUserRoutes)



//`npm run try` also serves the built client from here
if (process.env.CLIENT_BUILD) {
  const path = require('path');
  app.use(express.static(process.env.CLIENT_BUILD));
  app.use((req, res) => res.sendFile(path.join(process.env.CLIENT_BUILD, 'index.html')));
}

//Start server using http
const PORT = process.env.PORT || 3001;
http.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
