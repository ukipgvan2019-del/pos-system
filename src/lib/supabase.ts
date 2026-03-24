import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://jsvikzfzdajhykywiiwx.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpzdmlremZ6ZGFqaHlreXdpaXd4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI1ODYyMzIsImV4cCI6MjA4ODE2MjIzMn0.0-hqkjBieA4IMD9DSvqWkvKIvqhSkJ7TlY_M8vnqyAY";

export const supabase = createClient(supabaseUrl, supabaseKey);