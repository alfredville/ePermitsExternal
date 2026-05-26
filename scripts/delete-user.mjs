import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in your env.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function deleteUser(emailToFind) {
  console.log(`🔍 Looking for user with email: ${emailToFind}...`);
  
  // 1. Fetch all users (works for small to medium projects)
  const { data, error: listError } = await supabase.auth.admin.listUsers();
  
  if (listError) {
    console.error("❌ Error listing users:", listError.message);
    process.exit(1);
  }
  
  // 2. Find the target user
  const user = data.users.find(u => u.email === emailToFind);
  
  if (!user) {
    console.log(`⚠️ User with email "${emailToFind}" not found in Supabase Auth.`);
    process.exit(0);
  }
  
  console.log(`🗑️ Found user (ID: ${user.id}). Attempting to delete...`);
  
  // 3. Delete the user
  const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
  
  if (deleteError) {
    console.error(`❌ Failed to delete user:`, deleteError.message);
    console.error("💡 Hint: If you see a foreign key constraint error, it means this user exists in your public tables. You must delete their data from the public tables first.");
  } else {
    console.log(`✅ Successfully deleted user: ${emailToFind}`);
  }
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Usage: node --env-file=.env.local scripts/delete-user.mjs <user_email>");
  process.exit(1);
}

deleteUser(args[0]);
