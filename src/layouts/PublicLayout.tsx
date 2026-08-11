import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { PublicHeader } from './Header';
import { PublicFooter } from './Footer';


export const PublicLayout = ({ children }: { children: React.ReactNode }) => {
  
  const location = useLocation();

 
  useEffect(() => {
   
    if (!location.hash) {
      window.scrollTo(0, 0);
    }
  }, [location]); 

  return (
    <div className="min-h-screen bg-public-bg flex flex-col gap-y-12">
    
      
      <PublicHeader />
      
      <main className="flex-1 pb-20">
        {children}
      </main>
      
      <PublicFooter />
    </div>
  );
};