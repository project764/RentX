# RentX Setup Guide

## Quick Start Steps

### 1. Install Dependencies

```bash
# From project root
npm install

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
cd ..
```

### 2. Start Docker Services (MongoDB + Redis)

```bash
docker-compose up -d
```

Verify services are running:
```bash
docker ps
```

### 3. Configure Environment Variables

**Create `server/.env`:**
```env
PORT=5000
NODE_ENV=development
JWT_SECRET=super-secret-jwt-key-change-this
MONGODB_URI=mongodb://localhost:27017/rentx
REDIS_URL=redis://localhost:6379
RAZORPAY_KEY_ID=rzp_test_placeholder
RAZORPAY_KEY_SECRET=placeholder
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
S3_BUCKET_NAME=rentx-uploads
CLIENT_URL=http://localhost:5173
```

**Create `client/.env.local`:**
```env
VITE_API_URL=http://localhost:5000/api
VITE_MAPBOX_TOKEN=pk.your-mapbox-token-here
```

> **Note:** Get your Mapbox token from https://mapbox.com

### 4. Start Development Servers

**Option 1: Start both together (from root)**
```bash
npm run dev
```

**Option 2: Start separately**

Terminal 1 - Backend:
```bash
cd server
npm run dev
```

Terminal 2 - Frontend:
```bash
cd client
npm run dev
```

### 5. Access the Application

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000
- **Health Check:** http://localhost:5000/health

## Testing the Application

### 1. Register a User
1. Go to http://localhost:5173
2. Click "Register"
3. Fill in the form
4. Submit

### 2. Create a Listing
1. Login with your credentials
2. Click "List Item"
3. Fill in listing details
4. Upload images (optional for testing)
5. Submit

### 3. Search Listings
1. Use the map to select a location
2. Adjust the radius slider
3. Browse listings in the grid

## Troubleshooting

### MongoDB Connection Error
```bash
# Check if MongoDB is running
docker ps | grep mongodb

# Restart if needed
docker-compose restart mongodb
```

### Redis Connection Error
```bash
# Check if Redis is running
docker ps | grep redis

# Restart if needed
docker-compose restart redis
```

### Port Already in Use
```bash
# Kill process on port 5000 (backend)
# Windows:
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Kill process on port 5173 (frontend)
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

### Map Not Loading
- Verify your Mapbox token in `client/.env.local`
- Check browser console for errors
- Ensure token has correct permissions

## Next Steps

1. **Add sample data** - Create test listings manually or via script
2. **Configure payments** - Set up Razorpay test account
3. **Configure AWS S3** - For image uploads
4. **Explore features** - Test booking flow, user profiles, etc.

## Common Commands

```bash
# Stop all services
docker-compose down

# View logs
docker-compose logs -f

# Rebuild containers
docker-compose up -d --build

# Clean up
docker-compose down -v
```

## Need Help?

Check the main README.md for detailed documentation.
