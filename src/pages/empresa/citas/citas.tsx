import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CalendarCheck, Clock, Phone, User,
  RefreshCw, Loader2, CalendarDays, Sparkles,
  ArrowUpRight, MessageSquare, X, Filter,
  ChevronDown, ChevronLeft, ChevronRight, History
} from 'lucide-react';
import { api } from '../../../config/api';
import { useUser } from '@clerk/clerk-react';

import { CalendarioView } from './CalendarioView';




const ITEMS_PER_PAGE = 9; // Máximo de citas por página

export const CitasAgendadas = () => {
 
  return (
    <div className="space-y-6 animate-in fade-in duration-500">

     

      <CalendarioView></CalendarioView>

     
    </div>
  );
};