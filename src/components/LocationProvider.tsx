import React, { createContext, useContext, useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { motion } from 'motion/react';

interface LocationContextType {
  isInPanipat: boolean;
  isLoading: boolean;
  error: string | null;
  userCoords: { lat: number; lng: number } | null;
  checkLocation: () => Promise<void>;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

// Panipat coordinates
const PANIPAT_LAT = 29.3909;
const PANIPAT_LNG = 76.9635;
const ALLOWED_RADIUS_KM = 20; // Slightly generous radius

function getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function deg2rad(deg: number) {
  return deg * (Math.PI / 180);
}

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [isInPanipat, setIsInPanipat] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const checkLocation = async () => {
    setError(null);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        });
      });

      setPermissionDenied(false);
      const { latitude, longitude } = position.coords;
      setUserCoords({ lat: latitude, lng: longitude });
      setIsLoading(false);
    } catch (err: any) {
      console.error('Location error:', err);
      if (err.code === 1) { // PERMISSION_DENIED
        setPermissionDenied(true);
      } else {
        setError(err.message || 'Could not verify location');
      }
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkLocation();
  }, []);

  return (
    <LocationContext.Provider value={{ isInPanipat, isLoading, error, userCoords, checkLocation }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
}
