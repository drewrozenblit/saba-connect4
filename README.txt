Saba & Grandchild Online Checkers (Render Package)
==================================================

Files included:
1. index.html   - High-contrast checkers board matching your offline ring styling (#dc2626 red with white ring, #eab308 yellow with dark ring), clear selection outline, valid-move dots, and live room sync.
2. server.js    - Node.js + WebSocket server with auto-reconnect and keep-alive pings so neither phone nor laptop ever stalls.
3. package.json - Standard Render dependencies ("ws").

How to deploy on Render:
1. Upload index.html, server.js, and package.json to your GitHub repository (or overwrite the existing files).
2. In Render, make sure Build Command is: npm install
   and Start Command is: npm start
3. Open your Render URL on both devices (e.g., https://your-app.onrender.com/?room=SABA) — both devices will stay synced in real time.
