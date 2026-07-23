# ♟️ Chess.com Clone — Full-Stack Real-Time Chess Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/Frontend-React_18_%2B_Vite-blue)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js_%2B_Express-green)](https://nodejs.org/)
[![Socket.IO](https://img.shields.io/badge/RealTime-Socket.IO-black)](https://socket.io/)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB-emerald)](https://www.mongodb.com/)

A feature-complete, modern full-stack web application inspired by **Chess.com**. Includes real-time online multiplayer, Stockfish Wasm AI integration, interactive tactics puzzles, comprehensive post-match game review with centipawn evaluation graphs, customizable board themes, and Web Audio API synthesized sound effects.

---

## 🌟 Key Features

### ⚔️ Real-Time Online Multiplayer
- **Matchmaking & Private Rooms**: Create or join custom rooms with time controls (`1+0`, `3+2`, `5+0`, `10+0`) or join global matchmaking queue.
- **Socket.IO Synchronization**: Low-latency move synchronization, live clocks, draw offers, resignations, and in-game chat.
- **Server-Validated Checkmate & Draw Detection**: Instant checkmate detection, freeze board, winner overlay animation, and victory sounds.

### 🤖 Stockfish Wasm AI
- Challenge **Stockfish 16 (WebAssembly)** running directly in your browser.
- Multiple difficulty levels: **Easy**, **Medium**, **Hard**, and **Expert**.
- Instant local positional evaluation with zero server latency.

### 📊 Game Review & Evaluation Graph
- **Post-Game Analysis**: Deep evaluation of every move played in online or AI matches.
- **Centipawn Advantage Graph**: SVG interactive evaluation curve over move history; click any point to jump to that move.
- **Move Classifications**: Categorizes moves into **Best Move 🎯**, **Good Move 👍**, **Inaccuracy ⚠️**, **Mistake ❌**, and **Blunder 💀**.
- **Accuracy Percentage**: Dynamic calculation comparing white vs. black move quality.
- **PGN & FEN**: Export full PGN files or load FEN strings into the reviewer.

### 🧩 Interactive Tactics Puzzles
- Dedicated `/puzzle` section featuring tactical motifs (**Back Rank Mate**, **Fork**, **Pin**, **Smothered Mate**, **Discovered Check**, **Skewer**).
- Progressive tracking with local storage status and solved checkmarks.
- Hint system and visual flash feedback (Green for correct, Red for incorrect).

### 🎨 Custom Chessboard Themes
- Switch board themes on the fly across all play modes:
  - 🌲 **Green (Forest)** (Classic Chess.com style)
  - 🪵 **Wood (Classic)**
  - 🌊 **Blue (Ocean)**
  - 🌑 **Slate (Dark)**

### 🔊 Dynamic Web Audio API Sound Effects
- Offline synthesized sound effects (zero audio assets to fetch):
  - **Move**: Crisp wooden click.
  - **Capture**: Snap thud sound.
  - **Check**: Alert chime.
  - **Checkmate**: Victory sequence.

### 🏆 Rating & Leaderboard System
- ELO rating calculations: `+8` for victory, `-8` for loss, `0` for draw.
- Global Leaderboard ranking top players with win/loss/draw stats and win percentage.

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: React 18 + Vite
- **Styling**: Tailwind CSS + Lucide Icons + Framer Motion
- **Chess Engine**: `chess.js` + `react-chessboard`
- **AI Engine**: Stockfish WebAssembly (`stockfish.js`)
- **Sound**: Web Audio API (Offline Synthesizer)

### Backend
- **Server**: Node.js + Express
- **Real-Time Communication**: Socket.IO
- **Database**: MongoDB + Mongoose ORM
- **Authentication**: JWT (JSON Web Tokens) + bcryptjs password hashing

---

## 📁 Folder Structure

```
chess/
├── client/                 # React + Vite Frontend
│   ├── src/
│   │   ├── components/     # UI Components (Chessboard, Modals, Navbar)
│   │   ├── context/        # Auth & Socket Contexts
│   │   ├── hooks/          # useChessGame, useStockfish, useAudio Hooks
│   │   ├── layouts/        # Main Layout & Sidebar Navigation
│   │   ├── pages/          # Dashboard, GameRoom, PlayAI, PuzzlePage, GameAnalysis, Leaderboard, History
│   │   ├── services/       # API Axios instance, Sound generator
│   │   └── App.jsx         # App Routes
│   ├── index.html
│   └── package.json
│
├── server/                 # Node.js + Express + Socket.IO Backend
│   ├── config/             # DB Connection (MongoDB)
│   ├── controllers/        # Auth, User, Game controllers
│   ├── middleware/         # Auth verification middleware
│   ├── models/             # Mongoose Schemas (User, Game, Room)
│   ├── routes/             # REST API Routes
│   ├── socket/             # Socket.IO Event Handlers
│   ├── server.js           # Server Entry Point
│   └── package.json
│
├── .gitignore
├── LICENSE
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [MongoDB](https://www.mongodb.com/) (Running locally or a MongoDB Atlas URI)

### 1. Clone the Repository
```bash
git clone https://github.com/pankaj9088/-Chess.git
cd -Chess
```

### 2. Setup & Run Backend Server
```bash
cd server
npm install
node --experimental-vm-modules server.js
```
The server will run at `http://localhost:5000`.

### 3. Setup & Run Frontend Client
```bash
cd ../client
npm install
npm run dev
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser!

---

## 📜 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for more information.

---

## 👤 Author

**Pankaj Kumar Sah**
- GitHub: [@pankaj9088](https://github.com/pankaj9088)
