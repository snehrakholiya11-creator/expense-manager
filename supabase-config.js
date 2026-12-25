
const SUPABASE_URL = "PASTE_YOUR_PROJECT_URL";

const SUPABASE_PUBLISHABLE_KEY =
  "PASTE_YOUR_PUBLISHABLE_KEY";

const { createClient } = window.supabase;

window.supabaseClient = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
