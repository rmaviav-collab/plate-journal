import { useContext } from 'react';
import { JournalContext, type Journal } from './journalContext';

export function useJournal(): Journal {
  const j = useContext(JournalContext);
  if (!j) throw new Error('useJournal must be used inside <JournalProvider>');
  return j;
}
