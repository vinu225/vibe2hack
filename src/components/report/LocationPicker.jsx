import React, { useState, useImperativeHandle, forwardRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default marker icons under Webpack/CRA asset loading
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

const LocationPicker = forwardRef(({ onLocationChange }, ref) => {
  const [status, setStatus] = useState('');
  const [coords, setCoords] = useState(null);

  // Wrap browser Geolocation in a Promise to handle async/await flow
  const getCoordinates = () => {
    setStatus('Acquiring location...');
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const error = new Error('Geolocation is not supported by your browser.');
        setStatus(error.message);
        reject(error);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          setCoords(loc);
          setStatus(`Location captured: ${loc.latitude.toFixed(6)}, ${loc.longitude.toFixed(6)}`);
          if (onLocationChange) {
            onLocationChange(loc);
          }
          resolve(loc);
        },
        (error) => {
          let errorMsg = 'Error obtaining location.';
          if (error.code === error.PERMISSION_DENIED) {
            errorMsg = 'Location permission was denied. Geolocation is required to submit a report.';
          } else if (error.message) {
            errorMsg = error.message;
          }
          setStatus(errorMsg);
          if (onLocationChange) {
            onLocationChange(null);
          }
          reject(new Error(errorMsg));
        }
      );
    });
  };

  // Expose the async coordinate retrieval method to parent components
  useImperativeHandle(ref, () => ({
    getCoordinates
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          Location Coordinates
        </label>
        <div>
          <button
            type="button"
            onClick={getCoordinates}
            className="inline-flex items-center gap-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-md hover:shadow-lg active:scale-[0.98] transition-all shadow-blue-100"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
            </svg>
            <span>Capture Current Location</span>
          </button>
        </div>
      </div>

      {status && (
        <div className={`text-xs font-semibold px-3 py-2 rounded-lg border inline-block ${
          coords
            ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
            : status.includes('denied') || status.includes('Error')
              ? 'bg-rose-50 border-rose-100 text-rose-700'
              : 'bg-slate-50 border-slate-200 text-slate-600'
        }`}>
          {status}
        </div>
      )}

      {coords && (
        <div className="h-64 w-full rounded-xl overflow-hidden border border-slate-200 shadow-inner relative z-0">
          <MapContainer
            key={`${coords.latitude}-${coords.longitude}`}
            center={[coords.latitude, coords.longitude]}
            zoom={16}
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={[coords.latitude, coords.longitude]}>
              <Popup>
                <div className="text-xs font-bold text-slate-800">
                  Reported Location<br/>
                  <span className="text-[10px] text-slate-500 font-medium">
                    ({coords.latitude.toFixed(6)}, {coords.longitude.toFixed(6)})
                  </span>
                </div>
              </Popup>
            </Marker>
          </MapContainer>
        </div>
      )}
    </div>
  );
});

LocationPicker.displayName = 'LocationPicker';

export default LocationPicker;
