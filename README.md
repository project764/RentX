# RentX - Peer-to-Peer Rental Marketplace

A full-stack MERN application implementing a peer-to-peer rental marketplace with geolocation search, secure payment escrow, and real-time booking management.

## Tech Stack

### Backend
- **Node.js 20** + Express.js
- **MongoDB** with Mongoose ODM
- **Redis** for caching and background jobs
- **JWT** authentication
- **Razorpay/Stripe** payment integration
- **AWS S3** for file storage
- **BullMQ** for job queues

### Frontend
- **React 18** with Vite
- **React Router** for navigation
- **TailwindCSS** for styling
- **Mapbox GL JS** for interactive maps
- **Axios** for API calls

## Features

✅ User authentication (register/login)  
✅ Geolocation-based listing search with Mapbox  
✅ Interactive map with radius filtering  
✅ Listing management with image uploads  
✅ Booking system with conflict prevention  
✅ Redis-based atomic slot locking  
✅ Payment integration (Razorpay)  
✅ Background workers for deposits and late fees  
✅ Trust score system  
✅ Responsive UI with TailwindCSS  

## Quick Start

### Prerequisites
- Node.js 20+
- Docker and Docker Compose
- MongoDB (or use Docker)
- Redis (or use Docker)
- Mapbox access token
- Razorpay account (for payments)

### Installation

1. **Clone the repository**
```bash
cd "c:\Users\Admin\Desktop\Sem 2 proj"
```

2. **Start Docker containers (MongoDB + Redis)**
```bash
docker-compose up -d
```

3. **Install dependencies**
```bash
# Install root dependencies
npm install

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

4. **Configure environment variables**

Copy `.env.example` to create environment files:

**Server:** `server/.env`
```env
PORT=5000
NODE_ENV=development
JWT_SECRET=your-secret-key-change-in-production
MONGODB_URI=mongodb://localhost:27017/rentx
REDIS_URL=redis://localhost:6379
RAZORPAY_KEY_ID=rzp_test_your-key
RAZORPAY_KEY_SECRET=your-secret
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
S3_BUCKET_NAME=rentx-uploads
CLIENT_URL=http://localhost:5173
```

**Client:** `client/.env.local`
```env
VITE_API_URL=http://localhost:5000/api
VITE_MAPBOX_TOKEN=pk.your-mapbox-token
```

5. **Start development servers**

From the root directory:
```bash
npm run dev
```

Or start separately:
```bash
# Terminal 1 - Backend
cd server
npm run dev

# Terminal 2 - Frontend
cd client
npm run dev
```

6. **Access the application**
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000
- Health check: http://localhost:5000/health

## Project Structure

```
rentx/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── lib/           # API client, utilities
│   │   └── App.jsx        # Main app component
│   └── package.json
├── server/                # Express backend
│   ├── src/
│   │   ├── config/       # Database, Redis, AWS configs
│   │   ├── models/       # Mongoose schemas
│   │   ├── routes/       # API routes
│   │   ├── middleware/   # Auth, rate limiting
│   │   ├── jobs/         # Background workers
│   │   └── app.js        # Express app
│   └── package.json
├── docker-compose.yml     # MongoDB + Redis
└── package.json          # Root workspace
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Listings
- `GET /api/listings` - Search listings (with geolocation)
- `POST /api/listings` - Create listing (requires auth)
- `GET /api/listings/:id` - Get listing details

### Bookings
- `POST /api/bookings` - Create booking (requires auth)
- `POST /api/bookings/:id/approve` - Approve booking
- `GET /api/bookings/:id` - Get booking details

### Payments
- `POST /api/payments/webhook/razorpay` - Razorpay webhook

## Database Models

- **User** - User accounts with trust scores
- **Listing** - Rental items with geolocation
- **Booking** - Rental bookings with deposit tracking
- **Review** - Post-rental reviews
- **Dispute** - Dispute resolution
- **Payment** - Payment transactions
- **Notification** - User notifications
- **Message** - Booking chat messages
- **AdminUser** - Admin accounts

## Key Features Implementation

### Geolocation Search
Uses MongoDB's `$near` operator with 2dsphere index for radius-based searches.

### Booking Conflict Prevention
Redis atomic locks prevent double-bookings during checkout (10-minute TTL).

### Deposit Escrow System
Deposits are held in escrow and released based on return status via background workers.

### Late Fee Accrual
Cron job runs hourly to calculate and apply late fees for overdue returns.

## Development

### Running Tests
```bash
cd server
npm test
```

### Building for Production
```bash
cd client
npm run build
```

### Docker Deployment
```bash
docker-compose up -d
```

## Environment Variables

See `.env.example` for all required environment variables.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.
