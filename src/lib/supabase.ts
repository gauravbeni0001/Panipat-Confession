import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ixeuujfbamukyalvkyrc.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml4ZXV1amZiYW11a3lhbHZreXJjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2MjI2NzAsImV4cCI6MjA5MTE5ODY3MH0.CgyR01X15WNHFM8NDsgDFdx1Q4_4x9K0XeV0oSao15c';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const getSessionId = () => {
  let sessionId = localStorage.getItem('panipat_unfiltered_session');
  if (!sessionId) {
    sessionId = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    localStorage.setItem('panipat_unfiltered_session', sessionId);
  }
  return sessionId;
};
