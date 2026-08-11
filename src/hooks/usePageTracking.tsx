import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import ReactGA from 'react-ga4';

export const usePageTracking = () => {
  const location = useLocation();

  useEffect(() => {

    const trackingId = import.meta.env.VITE_GA_TRACKING_ID;


    if (trackingId) {
  
      ReactGA.initialize(trackingId); 
      
     
      ReactGA.send({ 
        hitType: "pageview", 
        page: location.pathname + location.search 
      });
    } else {

      console.warn("Google Analytics no está configurado (falta VITE_GA_TRACKING_ID en .env)");
    }
  }, [location]); 
};