import { createContext, useContext } from 'react';

/** Who is using the journal, for the header's account button. */
export type Session =
  { kind: 'guest'; signIn(): void } | { kind: 'account'; label: string; signOut(): void };

export const SessionContext = createContext<Session | null>(null);
export const useSession = () => useContext(SessionContext);
