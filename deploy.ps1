$env1 = "https://lacvsoqzivufinhspuzh.supabase.co"
$env2 = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxhY3Zzb3F6aXZ1ZmluaHNwdXpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzczMDA0MjYsImV4cCI6MjA5Mjg3NjQyNn0.9MT0UF-JPFGP0E7E5NxpgFlaBWTvhc2NU9jkLaPTIqQ"
$env3 = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxhY3Zzb3F6aXZ1ZmluaHNwdXpoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NzMwMDQyNiwiZXhwIjoyMDkyODc2NDI2fQ.tIgxXcWpZ7yozfxkOrb7q5Vrl2KPY4amifHRQs1t4Zw"

Write-Output $env1 | npx vercel env add NEXT_PUBLIC_SUPABASE_URL production
Write-Output $env1 | npx vercel env add NEXT_PUBLIC_SUPABASE_URL preview
Write-Output $env1 | npx vercel env add NEXT_PUBLIC_SUPABASE_URL development

Write-Output $env2 | npx vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
Write-Output $env2 | npx vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY preview
Write-Output $env2 | npx vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY development

Write-Output $env3 | npx vercel env add SUPABASE_SERVICE_ROLE_KEY production
Write-Output $env3 | npx vercel env add SUPABASE_SERVICE_ROLE_KEY preview
Write-Output $env3 | npx vercel env add SUPABASE_SERVICE_ROLE_KEY development

npx vercel --prod --yes
