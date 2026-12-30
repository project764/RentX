import { useState, useCallback, useEffect } from 'react';
import { GoogleMap, useJsApiLoader, Marker, Circle } from '@react-google-maps/api';

const containerStyle = {
  width: '100%',
  height: '600px'
};

const defaultCenter = {
  lat: 19.0760,
  lng: 72.8777
};

export default function GoogleMapSearch({ onLocationSelect, listings = [] }) {
  const [center, setCenter] = useState(defaultCenter);
  const [radius, setRadius] = useState(10000); // 10km in meters
  const [markers, setMarkers] = useState([]);

  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyA_placeholder_key'
  });

  const onLoad = useCallback(function callback(map) {
    console.log('Map loaded successfully');
  }, []);

  const onUnmount = useCallback(function callback(map) {
    console.log('Map unmounted');
  }, []);

  const onMapClick = useCallback((event) => {
    const lat = event.latLng.lat();
    const lng = event.latLng.lng();
    const newCenter = { lat, lng };
    
    setCenter(newCenter);
    onLocationSelect({ 
      lat, 
      lng, 
      radius: Math.round(radius / 1000) // Convert to km
    });
  }, [radius, onLocationSelect]);

  const onRadiusChange = (newRadiusKm) => {
    const newRadiusMeters = newRadiusKm * 1000;
    setRadius(newRadiusMeters);
    onLocationSelect({ 
      lat: center.lat, 
      lng: center.lng, 
      radius: newRadiusKm 
    });
  };

  // Update markers when listings change
  useEffect(() => {
    if (listings && listings.length > 0) {
      const newMarkers = listings
        .filter(listing => listing.location && listing.location.coordinates)
        .map(listing => ({
          id: listing._id,
          position: {
            lat: listing.location.coordinates[1], // MongoDB stores [lng, lat]
            lng: listing.location.coordinates[0]
          },
          title: listing.title,
          price: listing.pricePerDay
        }));
      setMarkers(newMarkers);
    } else {
      setMarkers([]);
    }
  }, [listings]);

  if (!isLoaded) {
    return (
      <div className="h-[600px] w-full bg-gray-200 flex items-center justify-center rounded-lg">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading Google Maps...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={center}
        zoom={12}
        onLoad={onLoad}
        onUnmount={onUnmount}
        onClick={onMapClick}
        options={{
          styles: [
            {
              featureType: 'poi',
              elementType: 'labels',
              stylers: [{ visibility: 'off' }]
            }
          ],
          mapTypeControl: true,
          streetViewControl: true,
          fullscreenControl: true,
        }}
      >
        {/* Radius circle */}
        <Circle
          center={center}
          radius={radius}
          options={{
            fillColor: '#3B82F6',
            fillOpacity: 0.2,
            strokeColor: '#3B82F6',
            strokeOpacity: 0.8,
            strokeWeight: 2,
          }}
        />

        {/* Listing markers */}
        {markers.map((marker) => (
          <Marker
            key={marker.id}
            position={marker.position}
            title={marker.title}
            onClick={() => {
              // You can add popup or navigate to listing detail
              console.log('Clicked marker:', marker.title);
            }}
          />
        ))}
      </GoogleMap>

      {/* Radius control */}
      <div className="absolute top-4 right-4 bg-white p-4 rounded-lg shadow-lg z-10">
        <label className="block text-sm font-medium mb-2">
          Search Radius: {Math.round(radius / 1000)}km
        </label>
        <input
          type="range"
          min="1"
          max="50"
          value={Math.round(radius / 1000)}
          onChange={(e) => onRadiusChange(parseInt(e.target.value))}
          className="w-full"
        />
      </div>
    </div>
  );
}
