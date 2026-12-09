export function normalizeDisplayName(value) {
  const name = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 40) {
    throw new Error('Choose a display name between 2 and 40 characters.');
  }
  return name;
}

export function usesGoogleSignIn(user) {
  const appMetadata = user?.app_metadata || {};
  return appMetadata.provider === 'google' || appMetadata.providers?.includes('google') === true;
}
