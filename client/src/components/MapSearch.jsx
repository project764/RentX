import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || 'pk.placeholder';

export default function MapSearch({ onLocationSelect, listings = [] }) {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const [lng, setLng] = useState(72.8777);
  const [lat, setLat] = useState(19.0760);
  const [zoom, setZoom] = useState(12);
  const [radius, setRadius] = useState(10);

  useEffect(() => {
    if (map.current) return;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [lng, lat],
      zoom: zoom
    });

    map.current.addControl(new mapboxgl.NavigationControl());

    // Handle map click
    map.current.on('click', (e) => {
      const { lng, lat } = e.lngLat;
      setLng(lng);
      setLat(lat);
      onLocationSelect({ lng, lat, radius });
    });

    // Add listing markers
    const markers = [];
    listings.forEach(listing => {
      if (listing.location && listing.location.coordinates) {
        const el = document.createElement('div');
        el.className = 'marker';
        el.style.backgroundImage = 'url(https://docs.mapbox.com/mapbox-gl-js/assets/custom_marker.png)';
        el.style.width = '30px';
        el.style.height = '30px';
        el.style.backgroundSize = 'cover';
        el.style.cursor = 'pointer';

        const marker = new mapboxgl.Marker(el)
          .setLngLat(listing.location.coordinates)
          .setPopup(
            new mapboxgl.Popup({ offset: 25 }).setHTML(`
              <h3 class="font-bold">${listing.title}</h3>
              <p>₹${listing.pricePerDay}/day</p>
            `)
          )
          .addTo(map.current);
        
        markers.push(marker);
      }
    });

    return () => {
      markers.forEach(marker => marker.remove());
    };
  }, [listings]);

  // Update radius circle
  useEffect(() => {
    if (!map.current) return;

    if (map.current.getSource('radius')) {
      map.current.removeLayer('radius-circle');
      map.current.removeSource('radius');
    }

    map.current.addSource('radius', {
      type: 'geojson',
      data: {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        }
      }
    });

    map.current.addLayer({
      id: 'radius-circle',
      type: 'circle',
      source: 'radius',
      paint: {
        'circle-radius': radius * 50,
        'circle-color': '#3B82F6',
        'circle-opacity': 0.2,
        'circle-stroke-width': 2,
        'circle-stroke-color': '#3B82F6'
      }
    });
  }, [lng, lat, radius]);

  return (
    <div className="relative h-[600px] w-full rounded-lg overflow-hidden shadow-lg">
      <div ref={mapContainer} className="absolute inset-0" />
      
      <div className="absolute top-4 right-4 bg-white p-4 rounded-lg shadow-lg z-10">
        <label className="block text-sm font-medium mb-2">
          Search Radius: {radius}km
        </label>
        <input
          type="range"
          min="1"
          max="50"
          value={radius}
          onChange={(e) => {
            const newRadius = parseInt(e.target.value);
            setRadius(newRadius);
            onLocationSelect({ lng, lat, radius: newRadius });
          }}
          className="w-full"
        />
      </div>
    </div>
  );
}
