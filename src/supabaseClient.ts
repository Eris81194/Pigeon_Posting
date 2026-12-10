// 1. Get createClient from the supabase-js package
import { createClient } from '@supabase/supabase-js'
 
// 2-3. Read the URL and key from .env
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
 
// 4. Create the client and export it. Any other file
//    can then use the database with one line:
//    import { supabase } from './supabaseClient'
export const supabase = createClient(url, key)