import { supabase } from '../../../lib/supabase';
import { normalizeDisplayName } from '../utils/displayName';

export async function saveDisplayName(userId, value) {
  const displayName = normalizeDisplayName(value);
  const { data, error } = await supabase
    .from('users')
    .update({ display_name: displayName })
    .eq('id', userId)
    .select('display_name')
    .single();

  if (error) throw new Error('Unable to save your display name. Please try again.');
  return data.display_name;
}
