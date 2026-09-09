import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://iyymeyhusoxmaabawuxt.supabase.co';
const supabaseKey = 'sb_publishable_7U7dvozIXZc2Tvg2M2hMDg_I8J6wlap';

export const supabase = createClient(supabaseUrl, supabaseKey);
