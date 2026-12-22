import { createContext, useContext } from 'react';
import type { AiService } from '../lib/aiService';

/** Who is using the journal: for the header's account button and AI analysis. */
export type Session =
  | { kind: 'guest'; signIn(): void }
  | { kind: 'account'; label: string; signOut(): void; ai?: AiService };

export const SessionContext = createContext<Session | null>(null);
export const useSession = () => useContext(SessionContext);
