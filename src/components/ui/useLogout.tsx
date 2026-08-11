import { useClerk } from '@clerk/clerk-react';
import { toast } from 'sonner'; 

export const useLogout = () => {
  const { signOut } = useClerk();
  
  const handleLogout = async () => {
    try {
      await signOut({ redirectUrl: '/sign-in' });

    } catch (error) {
      console.error("Error al cerrar sesión:", error);
      toast.error('Hubo un problema al cerrar tu sesión.');
    }
  };

  return { handleLogout };
};