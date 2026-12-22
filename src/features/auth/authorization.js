// UI visibility uses the authenticated /Auth/me profile, never local role edits.
// The backend authorizes every company operation.
export const isSuperAdmin = (profile) => {
  if (typeof profile?.isSuperAdmin === 'boolean') return profile.isSuperAdmin;
  return (
    Array.isArray(profile?.roles) &&
    profile.roles.some(
      (role) =>
        typeof role === 'string' &&
        role
          .trim()
          .replace(/[\s_-]/g, '')
          .toLowerCase() === 'superadmin'
    )
  );
};
