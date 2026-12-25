const SUPABASE_URL =
  "https://gxrhepqgflakxhvwzmpk.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_6FGESOk5bSFxjkZHFIZK_g_p7-YGkN9";

const { createClient } = window.supabase;

window.supabaseClient = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);