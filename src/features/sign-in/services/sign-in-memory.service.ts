import type { IdentityProvider } from '../../../core/data/enums/identity-provider.enum';
import type { RememberedSignIn } from '../interfaces/remembered-sign-in.interface';
import type { SignInMemoryData } from '../interfaces/sign-in-memory-data.interface';

const KEY = 'udp-sign-in-memory';
const EMPTY: SignInMemoryData = { links: {}, sessions: {} };

const read = (): SignInMemoryData => {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? (JSON.parse(raw) as Partial<SignInMemoryData>) : {};
    return { links: data.links ?? {}, sessions: data.sessions ?? {} };
  } catch {
    return EMPTY;
  }
};
const write = (data: SignInMemoryData): void => {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage unavailable: the simulation forgets on reload */
  }
};

/**
 * The simulation's memory of what the identity platform would know: which local accounts were linked
 * to UAE PASS, and how each person signed in last (the session carries the loa of the method used).
 */
export const signInMemory = {
  linkOf: (personId: string): string | undefined => read().links[personId],
  link: (personId: string, userType: string): void => {
    const data = read();
    write({ ...data, links: { ...data.links, [personId]: userType } });
  },
  sessionOf: (personId: string): RememberedSignIn | undefined => read().sessions[personId],
  remember: (personId: string, via: IdentityProvider, loa: string): void => {
    const data = read();
    write({ ...data, sessions: { ...data.sessions, [personId]: { via, loa } } });
  },
};
