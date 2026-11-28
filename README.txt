סבא & אני — Connect 4 (Full-Stack Online Website)
=================================================

Why this works across different countries:
- Unlike PeerJS/WebRTC (which tries to connect two home routers directly and gets blocked by firewalls/NAT), this website includes a real Node.js + WebSocket server (`server.js`).
- Both you and your grandson connect over standard HTTPS/WSS (`443`) to the website server, which relays every move instantly between your devices.

Files included:
- server.js          -> Node.js HTTP + WebSocket game server
- package.json       -> Dependencies (`ws`) and start script
- public/index.html  -> The Connect 4 game webpage

How to deploy online (free / simple options):
Option A — Render.com / Railway.app / Fly.io (Recommended if your current host only serves static HTML):
1. Create a free account on Render.com (or Railway.app).
2. Upload this folder (or push it to a GitHub repo) as a **Web Service**.
3. Set Build Command: `npm install`
   Set Start Command: `npm start`
4. Render gives you a live HTTPS link (for example `https://saba-connect4.onrender.com`) that works immediately across countries on laptops and phones.

Option B — Your own server / VPS with Node.js:
1. Upload the folder to your server.
2. Run:
   npm install
   npm start
3. Point your domain or subdomain (e.g. `games.skyguard.ca`) to port 3000 with HTTPS enabled.
