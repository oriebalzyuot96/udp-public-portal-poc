import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { StorageKey } from '../../appearance/enums/storage-key.enum';
import { storage } from '../../appearance/services/storage.service';
import { useAccessStore } from '../../data/providers/AccessStoreProvider';
import { UserTypeEnum } from '../../authz/enums/user-type.enum';
import type { Person } from '../../data/interfaces/person.interface';
import type { SessionValue } from '../interfaces/session-value.interface';
import type { SavedSession } from '../interfaces/saved-session.interface';

const SessionContext = createContext<SessionValue | null>(null);

/**
 * This project is the public portal. Both portals are served from the same origin and share the saved session, so a
 * staff member saved by the private portal is not signed in here.
 */
const publicOnly = (person: Person | undefined): Person | null => (person && person.userTypeId !== UserTypeEnum.Internal ? person : null);

/** Sits inside AccessStoreProvider: the people come from public/data/{en,ar}/people.json.
 * A pretend sign-in for the POC: no identity provider is called and nothing is sent anywhere. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<SavedSession>(
    () => storage.read<SavedSession>(StorageKey.Session) ?? { personId: null, actingFor: null },
  );

  const { sel } = useAccessStore();
  const value = useMemo<SessionValue>(() => {
    const save = (next: SavedSession): void => {
      setSaved(next);
      storage.write(StorageKey.Session, next);
    };
    return {
      person: publicOnly(sel.findPerson(saved.personId)),
      actingFor: saved.actingFor,
      signIn: (personId) => save({ personId, actingFor: null }),
      signOut: () => save({ personId: null, actingFor: null }),
      setActingFor: (actingFor) => save({ ...saved, actingFor }),
    };
  }, [saved, sel]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession needs SessionProvider');
  return value;
}
