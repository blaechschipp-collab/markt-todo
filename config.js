/* Leitstand – Konfiguration. Der Schlüssel ist der ÖFFENTLICHE Supabase-Schlüssel (publishable).
   Er darf im Browser stehen; geschützt wird über Anmeldung, ls_darf und die Rechte der Funktionen. */
export const SUPABASE_URL = 'https://iexcjfyxujdxnwfcfdim.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_N4jDmA0AazQW3Xihi-DMzw_GYHKie8s';
/* Öffentlicher anon-Schlüssel in JWT-Form (Supabase „Legacy anon“, derselbe wie im Quelltext von meinMarkt und backshop-test.html).
   Nur für die offene Seite „Bild (BETA)“: die Edge Function backempfehlung hat verify_jwt = true und nimmt den
   publishable-Schlüssel oben nicht an. Kein Geheimnis – Rolle anon, dieselben Rechte wie SUPABASE_KEY ohne Anmeldung. */
export const SUPABASE_ANON_JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlleGNqZnl4dWpkeG53ZmNmZGltIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzczMjc1NTIsImV4cCI6MjA5MjkwMzU1Mn0.EDMxLbiloqCAKRJA-gLUOiQiZmpagl1OeOpFjJtT5us';
export const FUNKTION_BENUTZER = 'ls-benutzer';
export const FUNKTION_EINLADUNG = 'ls-einladung';      /* Einladungscode, sieben Tage (29.12.2026) */
export const BAECKEREI_SEITE = 'baeckerei.html';
