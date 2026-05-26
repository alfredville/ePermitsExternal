import { createAdminClient } from "../lib/supabase-admin";

async function main() {
  const supabase = createAdminClient();

  const { data: users, error: usersErr } = await supabase.auth.admin.listUsers();
  if (usersErr) {
    console.error("Users Error:", usersErr);
    return;
  }
  
  const { data: profiles, error: profErr } = await supabase.from("profiles").select("*");
  if (profErr) {
    console.error("Profiles Error:", profErr);
    return;
  }

  console.log(`Users count: ${users.users.length}`);
  console.log(`Profiles count: ${profiles.length}`);

  const profileIds = new Set(profiles.map(p => p.id));
  
  users.users.forEach(u => {
    if (!profileIds.has(u.id)) {
      console.log(`User ${u.email} (${u.id}) is MISSING a profile!`);
    } else {
      console.log(`User ${u.email} (${u.id}) has a profile.`);
    }
  });
}

main();
