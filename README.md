# 🎮 Tic-Tac-Toe Online Multiplayer

A modern, high-performance, real-time online multiplayer Tic-Tac-Toe gaming web application. Play against unbeatable Minimax AI or battle friends live across the internet on separate devices and browsers using shareable room codes and direct invitation links.

![Tic-Tac-Toe Online Banner](https://raw.githubusercontent.com/Chiragj2003/TIC-TAC-TOE-ONLINE-/main/public/favicon.svg)

---

## 🌟 Key Features

### 👤 1. Frictionless Entry – Zero Login
- No email, password, signup, or login barriers.
- Fast onboarding: enter a display name on first visit (validated, trimmed, max 20 chars).
- Persisted securely in `localStorage`; change nickname anytime from the header profile pill.

### 🤖 2. Play with AI
- **Easy Mode**: Casual, random moves for quick warm-ups.
- **Medium Mode**: Realistic balance of strategic opportunistic moves, win blocks, and human-like mistakes.
- **Hard Mode (Minimax)**: Mathematically unbeatable decision tree algorithm with alpha-beta pruning.

### 🌐 3. Real Online Multiplayer (Dual Engine: WebRTC Cloud + WebSockets)
- **Zero-Server Cloud Multiplayer**: Built-in WebRTC cloud peer-to-peer data channels (`peerjs`) allow two players on different devices anywhere in the world to connect and play live on Vercel with **zero server setup and zero timeouts**.
- **Create Room**: Generates a unique, readable 6-character room code (e.g., `ABC123`). Creator is assigned Player X.
- **Join Room**: Join via room code or instant URL (`/?room=ABC123` or `/room/ABC123`). Second player assigned Player O.
- **Live Synchronization**: Real-time bidirectional WebSockets via Socket.io when local/dedicated server is active, with seamless automatic fallback to Cloud WebRTC on static Vercel hosting.
- **Disconnection Handling**: Connection status indicators (`Friend is connected` / `Friend disconnected. Waiting for reconnection...`) with session recovery.
- **Rematch Handshake**: Mutual agreement required (`[Player] wants to play again!`) — no unilateral board resets.

### 📲 4. Social Sharing & Invitations
- Direct copy for Room Code and Invitation Link.
- **WhatsApp Share**: One-click sharing with pre-filled invitation message and join link.
- **Telegram Share**: One-click sharing to Telegram chats and groups.
- **Native Web Share API**: Opens the device's native share drawer on mobile browsers.

### 🎨 5. Premium Gaming UI/UX & Custom Themes
- **Custom Background Picture**: Simple option to upload any photo/picture from your device (JPG, PNG, WebP) as the game board background with adjustable dimming opacity, or pick from cyberpunk presets (Cyber Grid, Deep Nebula, Carbon Tech, Retro Sunset).
- **Custom Player Colors**: Pick your custom neon colors for Player X and Player O right when creating a room or from the dashboard theme customizer.
- **Explicit Turn Indicators**: Prominent, animated turn status alert (*"IT'S YOUR TURN — Tap any open square"* vs *"OPPONENT'S TURN — Please wait for move"*) with instant client turn locking to prevent accidental out-of-turn taps.
- **Ultra-Fast Room Creation**: Direct WebSocket connection protocol eliminating proxy overhead for sub-10ms room creation and move synchronization.
- **Server Connection Status**: Dynamic status indicator in header (*"Server Online"* / *"Reconnecting..."*) with one-click reconnect retry.
- Modern dark neon gaming theme (`#0B1020`, `#151C32`, glowing `#7C5CFC` for X and `#20D6C7` for O).
- Light mode toggle.
- **Web Audio API**: Low-latency synthesized sound effects for clicks, X move, O move, victory fanfare, and draw tones (zero broken external assets).
- Sound ON/OFF mute toggle.
- Victory celebrations powered by `canvas-confetti`.
- Career statistics tracking: total games, wins, losses, draws, win percentage, recent match history, and reset confirmation.
- Active game leave confirmation modal.
- Custom 404 page.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite 5, TypeScript, Tailwind CSS, Lucide React, Canvas Confetti
- **Audio**: Web Audio API (Synthesizer Engine)
- **Backend**: Node.js, Express, Socket.io (Authoritative Server)
- **Database / Cloud Realtime**: Supabase Realtime schema included (`supabase/schema.sql`)
- **Tooling & Build**: TypeScript (`tsc`), PostCSS, Autoprefixer, TSX, Concurrently

---

## 🚀 Getting Started Locally

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [npm](https://www.npmjs.com/) (v9 or higher)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Chiragj2003/TIC-TAC-TOE-ONLINE-.git
   cd TIC-TAC-TOE-ONLINE-
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables (Optional):**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   *(By default, everything runs locally out of the box with zero external configuration needed!)*

4. **Start the application:**
   ```bash
   npm run dev
   ```
   This runs both the Express/Socket.io backend server (on `http://localhost:3001`) and the Vite client (on `http://localhost:5173`) concurrently.

5. Open your browser at **`http://localhost:5173`**.

---

## 🧪 Testing

The repository includes a comprehensive automated test suite verifying:
- Unbeatable Minimax AI logic and block detection.
- Full board draw and win evaluations.
- HTTP `/api/health` and `/api/room/:code` endpoints.
- Real-time Socket.io room creation and join flow.
- Server-side move validation (rejecting out-of-turn and occupied cell moves).
- Rematch handshake protocols.

Run the test suite with:
```bash
npm run build
npx tsx scripts/test-multiplayer.ts
```

---

## 🗄️ Supabase Cloud Setup (Optional)

If you prefer using Supabase Realtime for serverless database hosting:

1. Create a free project at [supabase.com](https://supabase.com).
2. Go to the **SQL Editor** in your Supabase dashboard.
3. Paste the contents of [`supabase/schema.sql`](./supabase/schema.sql) and click **Run**.
4. In your `.env` file, set:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```

---

## 🌐 Production Deployment

### Option 1: Render / Railway / Fly.io (Full-Stack 1-Click)
Deploy the full-stack app (where Express serves the static React build and handles WebSockets on the same port):

1. Link your GitHub repository (`https://github.com/Chiragj2003/TIC-TAC-TOE-ONLINE-`) to [Render](https://render.com) or [Railway](https://railway.app).
2. Set Build Command: `npm install && npm run build`
3. Set Start Command: `npm start`
4. Set Environment Variable:
   - `NODE_ENV=production`

### Option 2: Vercel (Frontend Static)
1. Import the repository on [Vercel](https://vercel.com).
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Set `VITE_BACKEND_URL` to your deployed backend server URL.

---

## 👥 How to Play with Friends

1. Open the website on your phone or PC.
2. Enter your nickname and click **Play With Friend**.
3. Click **CREATE A ROOM**.
4. Click **WhatsApp**, **Telegram**, or **Copy Link** to send the invitation to your friend.
5. Your friend clicks the link on their phone or browser.
6. The room connects automatically and the game begins!

---

## 📜 License

MIT License. Created by [Chirag](https://github.com/Chiragj2003).
