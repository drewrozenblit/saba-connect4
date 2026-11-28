סבא & אני — Multi-Game Online Arcade (4 Games in 1!)
======================================================

What's inside this package:
- server.js         -> Node.js + WebSocket server supporting 4 real-time games in the same room
- package.json      -> Dependencies (`ws`) and start script
- public/index.html -> Game Arcade UI with game picker & instant game switching

Games included (all work across countries & on one device):
1. Connect 4 (6x7 board with win glow & score tracker)
2. Tic-Tac-Toe (Big X & O buttons for fast rounds)
3. Memory Match (16 kid-friendly cards with Lions, Rockets, Dinos & Ice Cream)
4. Rock Paper Scissors (Secret simultaneous picks, First to 3 points wins)

How to update your existing Render site (saba-connect4):
1. Unzip this file (`saba-game-arcade.zip`) on your computer.
2. Go to your `saba-connect4` repository on GitHub (`github.com/drewrozenblit/saba-connect4`).
3. Click "Add file" -> "Upload files", drag `server.js`, `package.json`, and the `public` folder into GitHub, and click "Commit changes".
4. Render will automatically redeploy your site (`https://saba-connect4.onrender.com`) in ~1 minute with all 4 games!
