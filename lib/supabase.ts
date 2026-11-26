import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { localSupabase } from './localDb';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const isPlaceholder =
  !supabaseUrl ||
  !supabaseServiceRoleKey ||
  supabaseUrl.includes('placeholder') ||
  supabaseUrl.includes('your-project');

export const supabase: SupabaseClient = isPlaceholder
  ? (localSupabase as unknown as SupabaseClient)
  : createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
