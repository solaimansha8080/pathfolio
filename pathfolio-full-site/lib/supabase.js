import { createClient } from "@supabase/supabase-js";

// The project address and the public (anon) key are safe to keep in the website code.
// Security is enforced by the database rules we created in the SQL file.
const url = "https://yfohimbnzrfmcughhhsq.supabase.co";
const publicKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlmb2hpbWJuenJmbWN1Z2hoaHNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxODEwNDIsImV4cCI6MjExMjc1NzA0Mn0.INzIakqINBA6N9j4Q0yzPMTowiRUE80UQriX6ZGlfxY";

export const supabase = createClient(url, publicKey);
