import { createClient } from '@supabase/supabase-js';
import { isMock } from '../api/index.js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

/* Live updates are an extra. Without the keys, or with wrong ones, the app runs and says so in the console */
function connect() {
  if (isMock) return null;
  try {
    if (url && key) return createClient(url, key);
    console.warn(
      'Live discussion updates are off: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (frontend/.env.example). Everything else works',
    );
  } catch (error) {
    console.warn(`Live discussion updates are off: ${error.message}`);
  }
  return null;
}

export const supabase = connect();
