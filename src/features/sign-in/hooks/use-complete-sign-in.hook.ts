import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { AuditKind } from '../../../core/data/enums/audit-kind.enum';
import { StoreAction } from '../../../core/data/enums/store-action.enum';
import { nowIso, useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { useSession } from '../../../core/session/providers/SessionProvider';
import type { CompleteSignInOptions } from '../interfaces/complete-sign-in-options.interface';
import { signInMemory } from '../services/sign-in-memory.service';
import { useHomeAfterSignIn } from './use-home-after-sign-in.hook';

/** Opens the session for a person, writes the audit event and goes to their home page (or `options.to`). */
export function useCompleteSignIn(): (personId: string, detail: string, options?: CompleteSignInOptions) => void {
  const { signIn } = useSession();
  const { data, dispatch } = useAccessStore();
  const navigate = useNavigate();
  const homeOf = useHomeAfterSignIn();
  return useCallback(
    (personId, detail, options = {}) => {
      const person = data.people.find((p) => p.id === personId);
      if (!person) return;
      signIn(person.id);
      signInMemory.remember(person.id, options.via ?? person.provider, options.loa ?? person.assurance);
      dispatch({ type: StoreAction.Audit, event: { at: nowIso(), kind: AuditKind.SignIn, actorId: person.id, subject: options.via ?? person.provider, detail } });
      navigate(options.to ?? homeOf(person));
    },
    [data.people, signIn, dispatch, navigate, homeOf],
  );
}
