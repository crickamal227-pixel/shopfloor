# Deployment & Setup Guide

Follow this guide to deploy the **Real-Time Shop Floor Labour Tracking & Costing System** in a local development environment or production cloud cluster.

---

## 💻 Prerequisites

Ensure the following tools are installed on your system:
- **Node.js** (v18.0 or higher)
- **npm** (v9.0 or higher)
- **SQLite3** (compiled natively, included in npm packages)
- *Optional (Production)*: **PostgreSQL** (v14.0 or higher)
- *Optional (Mobile)*: **Flutter SDK** (v3.0.0 or higher) & Android Studio

---

## 🛠️ Step 1: Backend Deployment (Node/Express Server)

1. Open a terminal and navigate to the backend directory:
   ```bash
   cd C:/Users/Kamalesh/.gemini/antigravity/scratch/labour-tracking-system/backend
   ```
2. Verify package installations:
   ```bash
   npm install
   ```
3. Run the database seed script to initialize schema and load default credentials:
   ```bash
   npm run seed
   ```
   *This creates a local `database/shop_floor.db` SQLite file containing pre-hashed test passwords.*
4. Start the Express API server:
   ```bash
   npm start
   ```
   *The server starts listening at `http://localhost:5000`.*

---

## 🌐 Step 2: Management Dashboard Deployment (React SPA)

1. Open a new terminal window and navigate to the frontend directory:
   ```bash
   cd C:/Users/Kamalesh/.gemini/antigravity/scratch/labour-tracking-system/frontend
   ```
2. Verify package installations:
   ```bash
   npm install
   ```
3. Launch the Vite hot-reloading development server:
   ```bash
   npm run dev
   ```
   *The local server boots up at `http://localhost:3000`.*
4. Open your web browser and navigate to `http://localhost:3000` to interact with the system.

---

## 🗄️ Step 3: Transitioning from SQLite to PostgreSQL (Production)

The backend code is designed for PostgreSQL compatibility. To deploy to a live Postgres server:

1. Install the `pg` client library in the backend:
   ```bash
   npm install pg
   ```
2. Modify `backend/database/db.js` to replace the SQLite3 import and connection pool with `pg` connection pools:
   ```javascript
   import pg from 'pg';
   const pool = new pg.Pool({
     connectionString: process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/shop_floor'
   });
   
   export const query = (text, params) => pool.query(text, params).then(res => res.rows);
   export const queryOne = (text, params) => pool.query(text, params).then(res => res.rows[0]);
   export const run = (text, params) => pool.query(text, params);
   ```
3. Ensure Postgres is running and create the schema tables using the table strings defined in `initDB()` in `backend/database/db.js`.

---

## 📱 Step 4: Flutter Android App Compilation

To compile and package the Android Mobile Application:

1. Install the Flutter SDK and add it to your system PATH environment variable.
2. Navigate to the mobile project directory:
   ```bash
   cd C:/Users/Kamalesh/.gemini/antigravity/scratch/labour-tracking-system/mobile_flutter
   ```
3. Configure the backend host IP in `mobile_flutter/lib/services/api_service.dart`.
   - For Android Emulator: Use `http://10.0.2.2:5000/api`.
   - For Physical Android Device: Enter your workstation's local IP (e.g. `http://192.168.1.50:5000/api`). Ensure the device is connected to the same Wi-Fi network.
4. Download dependencies:
   ```bash
   flutter pub get
   ```
5. Compile and generate the release Android APK:
   ```bash
   flutter build apk --release
   ```
   *The compiler outputs the installable binary at `build/app/outputs/flutter-apk/app-release.apk`.*
