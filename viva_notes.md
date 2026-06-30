# Chess Platform - Project Notes for Viva

Here are comprehensive notes on the architecture, packages, and design patterns used in your real-time multiplayer chess platform. You can use these points to confidently answer questions during your viva!

## 🏗️ Architecture & Monorepo Setup
The project is built as a **Turborepo Monorepo**, allowing code sharing across different services. It consists of `apps` (runnable services) and `packages` (shared code).

**Apps:**
1. **Frontend (`apps/frontend`)**: The React client interface.
2. **Backend (`apps/backend`)**: The REST API handling authentication (login/signup) and user management.
3. **WebSocket Server (`apps/ws`)**: The real-time server handling live chess games and moves.

**Packages:**
1. **DB (`packages/db`)**: Shared Mongoose schemas and database connection logic.
2. **Store (`packages/store`)**: Shared Recoil state management.
3. **UI (`packages/ui`)**: Shared reusable components.

---

## 📦 Key Packages & Technologies

### 1. Frontend (React + Vite)
- **Vite**: Ultra-fast build tool and development server.
- **React & ReactDOM**: The core UI library.
- **Tailwind CSS**: Utility-first CSS framework used for the premium, custom UI design.
- **Recoil**: Global state management (used for storing the logged-in `userAtom` and `chessBoard` moves).
- **React Router DOM**: Handles client-side routing (e.g., `/login`, `/game/random`).
- **Chess.js**: A chess logic library used to generate the board, validate legal moves, detect checkmates, and handle FEN/SAN notation locally on the client.
- **Radix UI**: Unstyled, accessible UI components (used for Dialogs, Accordions, etc.).
- **Lucide React**: Beautiful, clean SVG icons used in the sidebar.

### 2. HTTP Backend (Node.js + Express)
- **Express**: The core web framework for routing (`/auth/login`, `/auth/signup`).
- **JsonWebToken (JWT)**: Used for stateless authentication. When a user logs in, they get a JWT stored in an HTTP-only cookie.
- **Bcrypt.js**: Used for securely hashing user passwords before storing them in the database.
- **Cookie Parser**: Middleware to read JWTs from incoming HTTP cookies.
- **ESBuild**: Used as a blazing-fast bundler to compile TypeScript into JavaScript.

### 3. WebSocket Server (Node.js + WS)
- **ws**: A highly efficient, native WebSocket library for Node.js (lighter and faster than Socket.io). It maintains persistent TCP connections with clients for real-time play.
- **Chess.js**: Used again on the server to act as the "source of truth", preventing users from making illegal moves or hacking the game state.
- **Dotenv**: Loads environment variables (like `JWT_SECRET` and `MONGO_URL`).

### 4. Database (MongoDB + Mongoose)
- **Mongoose**: An Object Data Modeling (ODM) library for MongoDB. We migrated to this from Prisma to better handle document-based data.
- **MongoDB Atlas**: The cloud-hosted NoSQL database where user profiles and game history are persisted.

---

## 💾 Database Schema (Mongoose)
The application has three main collections:

1. **User Schema**:
   - Stores `username`, `email`, `password` (hashed), `rating` (default 1200), and `provider` (EMAIL, GUEST, etc.).
2. **Game Schema**:
   - Stores `_id` (UUID), `whitePlayerId`, `blackPlayerId`, `status` (IN_PROGRESS, COMPLETED, ABANDONED), `result`, and `currentFen` (the current state of the board in FEN notation).
3. **Move Schema**:
   - Stores individual moves with `gameId`, `moveNumber`, `from`, `to`, `san` (Standard Algebraic Notation), `timeTaken`, and the `before`/`after` FEN strings.

---

## 🔄 How the Real-Time Gameplay Works (The Flow)
If the examiner asks how a move travels from one player to another, explain this flow:

1. **Move Initiated**: Player 1 clicks and moves a piece on the React frontend.
2. **Validation**: The frontend uses `chess.js` to immediately verify if the move is legal.
3. **Transmission**: The frontend sends a JSON message over the WebSocket connection to the `apps/ws` server.
4. **Server Verification**: The `GameManager` in the WS server receives the move, uses its own instance of `chess.js` to verify it again (security check), and updates the game timers.
5. **Broadcast**: The WS server broadcasts the move to the opponent over their WebSocket connection.
6. **Persistence**: The WS server asynchronously saves the move to MongoDB using `Mongoose` (`MoveModel.create()`) so that the game history is never lost.

## 🔑 Authentication Flow
1. User submits credentials to the Express backend (`/auth/login`).
2. Express hashes the password, compares it, and signs a JWT if successful.
3. The JWT is returned as an HTTP-only cookie.
4. When connecting to play a game, the frontend extracts the JWT token from the Recoil store and sends it in the connection URL: `ws://localhost:8080?token=...`
5. The WebSocket server parses the token, verifies it using the shared `JWT_SECRET`, and identifies the user.
