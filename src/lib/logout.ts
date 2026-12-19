import { api } from './api';
import { useSession } from './session';

export async function logout() {
  // Signing out of this browser must work even if the server cannot be reached.
  await api.post('/core/signout', {}).catch(() => {});
  useSession.getState().clear();
}
