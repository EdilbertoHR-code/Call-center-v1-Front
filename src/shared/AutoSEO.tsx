import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { SEO } from './SEO'; 
import { routeTitles } from './seoConfig'; 
import { api } from '../config/api'; 
import img9 from '../../public/img7.png'

export const AutoSEO = () => {
  const location = useLocation();
  
  const [dynamicTitle, setDynamicTitle] = useState("Call Center IA");
  const [dynamicImage, setDynamicImage] = useState("/default-og-image.png");

  const path = location.pathname.endsWith('/') && location.pathname !== '/' 
    ? location.pathname.slice(0, -1) 
    : location.pathname;

  const isPrivate = path.startsWith('/dashboard') || path.startsWith('/Admin');

  useEffect(() => {
   
    let fallbackTitle = routeTitles[path];
    if (!fallbackTitle) {
      const matchedKey = Object.keys(routeTitles)
        .filter(key => key !== '/' && path.startsWith(key))
        .sort((a, b) => b.length - a.length)[0]; 
      fallbackTitle = matchedKey ? routeTitles[matchedKey] : "Call Center IA";
    }
    
    setDynamicTitle(fallbackTitle);

  
    const fetchSeoFromDB = async () => {
      try {
        
        const response = await api.get('/header/brandingF', { 
          params: { path: path } 
        });

        const data = response.data;
        console.log("Datoos enconorados", data)

      
        if (data?.title) setDynamicTitle(data.title);
        if (data?.logoUrl) setDynamicImage(data.logoUrl);

      } catch (error) {
        
        console.log(`Usando SEO estático/local para: ${path}`);
      }
    };

   
    if (!isPrivate) {
      fetchSeoFromDB();
    }
    
    return () => setDynamicImage(img9);
    
  }, [path, isPrivate]); 

  return (
    <SEO 
      title={dynamicTitle} 
      ogImage={dynamicImage} 
      noindex={isPrivate} 
    />
  );
};