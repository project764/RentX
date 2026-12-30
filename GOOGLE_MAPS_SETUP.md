# Google Maps Setup Guide for RentX

## Overview

RentX now uses **Google Maps** instead of Mapbox for geolocation features.

## Getting Your Google Maps API Key

### Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Sign in with your Google account
3. Click on the project dropdown at the top
4. Click "NEW PROJECT"
5. Name it "RentX" (or your preferred name)
6. Click "CREATE"

### Step 2: Enable Required APIs

1. In your project dashboard, go to **APIs & Services** > **Library**
2. Search for and enable these APIs:
   - **Maps JavaScript API** (required)
   - **Places API** (optional, for autocomplete)
   - **Geocoding API** (optional, for address lookup)

### Step 3: Create API Key

1. Go to **APIs & Services** > **Credentials**
2. Click **+ CREATE CREDENTIALS** > **API key**
3. Copy your API key (it starts with `AIzaSy...`)
4. Click **RESTRICT KEY** to secure it

### Step 4: Restrict Your API Key (Recommended)

1. Under **Application restrictions**, select **HTTP referrers**
2. Add these referrers:
   ```
   http://localhost:5173/*
   http://localhost:3000/*
   ```
3. Under **API restrictions**, select **Restrict key**
4. Select these APIs:
   - Maps JavaScript API
   - Places API (if enabled)
   - Geocoding API (if enabled)
5. Click **SAVE**

### Step 5: Configure Environment Variables

Update your `client/.env.local` file:

```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_MAPS_API_KEY=AIzaSyA_your_actual_key_here
```

Replace `AIzaSyA_your_actual_key_here` with your actual API key.

## Features Implemented

✅ Interactive Google Map with click-to-select location  
✅ Radius filter with visual circle overlay  
✅ Markers for listing locations  
✅ Map controls (zoom, street view, fullscreen)  
✅ Responsive map container  
✅ Loading state while map initializes  

## Map Features

### Click to Select Location
- Click anywhere on the map to set the search center
- The blue circle shows your search radius
- Listings within the radius will be displayed

### Radius Control
- Use the slider in the top-right corner
- Adjust from 1km to 50km
- Circle updates in real-time

### Listing Markers
- Markers show available listings
- Click markers to see listing details
- Markers update when listings change

## Pricing

Google Maps offers a generous free tier:
- **Maps JavaScript API**: $7.00 per 1000 loads (first $200/month free)
- **Estimated usage**: ~28,000 map loads per month free

For development and testing, you'll likely stay within the free tier.

## Troubleshooting

### "Google Maps not loading"
- Check that your API key is correct in `.env.local`
- Verify the API key is not restricted incorrectly
- Check browser console for error messages

### "This page can't load Google Maps correctly"
- Your API key might be invalid or restricted
- Check Google Cloud Console for error details
- Make sure Maps JavaScript API is enabled

### "Billing required"
- Google requires a billing account even for free tier
- Add a billing account in Google Cloud Console
- You won't be charged until you exceed the free tier

## Billing Setup (Required)

1. Go to [Google Cloud Billing](https://console.cloud.google.com/billing)
2. Link a billing account to your project
3. Add your payment method
4. Set up billing alerts to monitor usage

**Note**: You won't be charged unless you exceed the $200 monthly credit.

## Testing

To test if Google Maps is working:

1. Start the frontend: `npm run dev`
2. Go to http://localhost:5173
3. You should see an interactive map centered on Mumbai
4. Click on the map to change location
5. Adjust the radius slider
6. The blue circle should update

## Migration from Mapbox

All Mapbox dependencies have been removed:
- ❌ Removed: `mapbox-gl`
- ❌ Removed: `@mapbox/mapbox-gl-geocoder`
- ✅ Added: `@react-google-maps/api`

No other changes needed - the rest of the app works the same way!

## Support

For Google Maps API issues:
- [Google Maps Documentation](https://developers.google.com/maps/documentation/javascript)
- [Google Maps JavaScript API Reference](https://developers.google.com/maps/documentation/javascript/reference)
- [Stack Overflow - Google Maps](https://stackoverflow.com/questions/tagged/google-maps)
