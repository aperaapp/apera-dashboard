import type { Database } from "~/types/supabase.types";

// Every /dashboard page needs a signed-in user with a dashboard_users row.
export default defineNuxtRouteMiddleware(async (to) => {
  if (!to.matched.some((record) => record.path.startsWith("/dashboard"))) {
    return;
  }

  const client = useSupabaseClient<Database>();
  const user = useSupabaseUser();
  const userStore = useUserStore();

  // Sign-in happens on the server (/api/signin), so right after it the browser
  // has the session cookie but useSupabaseUser() is still empty.
  if (import.meta.client && !user.value) {
    const { data } = await client.auth.getSession();
    user.value = data.session?.user ?? null;
  }

  if (!user.value) {
    userStore.profile = null;
    return navigateTo("/");
  }

  // Mobile app accounts share the same Supabase auth, so being signed in
  // is not enough: the user must also be a dashboard admin.
  if (userStore.profile?.id !== user.value.id) {
    const { data: profile } = await client
      .from("dashboard_users")
      .select()
      .eq("id", user.value.id)
      .maybeSingle();
    userStore.profile = profile;
  }

  if (!userStore.profile) {
    return navigateTo("/");
  }
});
