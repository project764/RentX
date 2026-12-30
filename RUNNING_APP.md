# RentX - Running Without Docker

## Current Status

✅ **Frontend is RUNNING** at: http://localhost:5173
❌ **Backend needs MongoDB and Redis** to run fully

## What's Working Now

- ✅ React frontend with all UI components
- ✅ Mapbox integration (needs valid token)
- ✅ Navigation and routing
- ✅ Login/Register forms
- ✅ Listing creation form
- ✅ Responsive design

## What Needs Setup

To run the FULL application with backend, you need:

### Option 1: Install MongoDB and Redis Locally (Recommended for Development)

#### Install MongoDB Community Edition
1. Download from: https://www.mongodb.com/try/download/community
2. Install with default settings
3. MongoDB will start automatically on port 27017

#### Install Redis
**For Windows:**
- Option A: Use WSL2 (Windows Subsystem for Linux)
  ```bash
  # In WSL2 terminal
  sudo apt update
  sudo apt install redis-server
  sudo service redis-server start
  ```

- Option B: Use Memurai (Redis for Windows)
  Download from: https://www.memurai.com/get-memurai

- Option C: Use Redis via Chocolatey
  ```powershell
  choco install redis-64
  ```

### Option 2: Use MongoDB Atlas (Cloud - Free Tier)

1. Sign up at: https://www.mongodb.com/cloud/atlas
2. Create a free cluster
3. Get your connection string
4. Update `server/.env`:
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/rentx
   ```

### Option 3: Use Docker Desktop (Easiest)

1. Download Docker Desktop: https://www.docker.com/products/docker-desktop
2. Install and start Docker Desktop
3. Run: `docker-compose up -d`

## Testing the Frontend Only

You can explore the UI right now at http://localhost:5173:

1. **Home Page** - View the landing page with map placeholder
2. **Login/Register** - Test the authentication forms
3. **Create Listing** - Try the listing form (won't save without backend)
4. **Navigation** - Browse all pages and components

Note: API calls will fail since the backend isn't running, but you can see the UI.

## Starting the Backend (After Installing MongoDB + Redis)

Once you have MongoDB and Redis installed:

**Terminal 1 - Backend:**
```powershell
cd server
npm run dev
```

Expected output:
```
MongoDB Connected: localhost
Database indexes created successfully
Server running on port 5000
Environment: development
```

**The frontend is already running in Terminal 2**

## Quick Start Commands

### Check if MongoDB is running:
```powershell
# MongoDB should be accessible at:
mongodb://localhost:27017
```

### Check if Redis is running:
```powershell
redis-cli ping
# Should return: PONG
```

### Start both servers:
```powershell
# From project root
npm run dev
```

This runs both backend (port 5000) and frontend (port 5173) together.

## Troubleshooting

### "MongoDB connection error"
- Make sure MongoDB service is running
- Windows: Check Services → MongoDB Server
- Or start manually: `net start MongoDB`

### "Redis connection error"
- Make sure Redis is running
- Test with: `redis-cli ping`
- Should return: PONG

### Port already in use
```powershell
# Find process using port 5000
netstat -ano | findstr :5000

# Kill it
taskkill /PID <PID> /F
```

## Next Steps

1. **Install MongoDB** (choose one option above)
2. **Install Redis** (choose one option above)
3. **Start backend**: `cd server && npm run dev`
4. **Test full app**: Register, create listings, search on map

## Current Running Services

- ✅ Frontend: http://localhost:5173 (Terminal 2)
- ❌ Backend: Not running (needs MongoDB + Redis)
- ❌ MongoDB: Not installed
- ❌ Redis: Not installed

Need help? Check SETUP.md or README.md for detailed instructions.
