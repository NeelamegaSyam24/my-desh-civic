import { useState, useCallback } from 'react';

export function useGeolocation() {
  const [coords, setCoords] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | locating | success | error
  const [error, setError] = useState('');
  const [errorType, setErrorType] = useState(null); // permission | timeout | unavailable | other

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus('error');
      setErrorType('unavailable');
      setError('Location is not supported on this device. Please enter the address manually.');
      return;
    }

    setStatus('locating');
    setError('');
    setErrorType(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setStatus('success');
        setErrorType(null);
      },
      (err) => {
        setStatus('error');
        if (err.code === 1) { // PERMISSION_DENIED
          setErrorType('permission');
          setError('Location permission denied. Check the lock icon in your address bar to grant access, or enter the address manually.');
        } else if (err.code === 3) { // TIMEOUT
          setErrorType('timeout');
          setError('Location detection timed out. Please try again or enter the address manually.');
        } else if (err.code === 2) { // POSITION_UNAVAILABLE
          setErrorType('unavailable');
          setError('Location information not available. Please enter the address manually.');
        } else {
          setErrorType('other');
          setError('Could not detect location. Please enter the address manually.');
        }
      },
      { 
        enableHighAccuracy: false, // Set to false for faster, more reliable results on most devices
        timeout: 15000, // Increased timeout to 15 seconds
        maximumAge: 0 // Don't use cached position
      }
    );
  }, []);

  const clearError = useCallback(() => {
    setError('');
    setErrorType(null);
  }, []);

  return { coords, status, error, errorType, locate, clearError };
}
