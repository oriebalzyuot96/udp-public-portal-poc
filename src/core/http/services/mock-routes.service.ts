import { loadBilingualJson } from '../../data/services/bilingual-json.service';
import { DecideMode } from '../../authz/enums/decide-mode.enum';
import { Portal } from '../../data/enums/portal.enum';
import { StepResult } from '../../data/enums/step-result.enum';
import { UserPopulation } from '../../data/enums/user-population.enum';
import { ReasonCode } from '../../data/enums/reason-code.enum';
import { MessageAudience } from '../../authz/enums/message-audience.enum';
import { Assurance } from '../../data/enums/assurance.enum';
import { IdentityProvider } from '../../data/enums/identity-provider.enum';
import type { Person } from '../../data/interfaces/person.interface';
import { ISSUER_CUSTOMER, ISSUER_WORKFORCE, PORTAL_CLIENT_ID } from '../constants/http.constants';
import {
  ASSISTED_OTP,
  BREAK_GLASS_HOURS,
  MAX_PASSWORD_ATTEMPTS,
  MIN_PASSWORD_LENGTH,
  OBO_ALLOWED,
  OFFLINE_WINDOW_HOURS,
  PIM_MAX_HOURS,
  RESET_OTP,
  SIGN_IN_OTP,
  WORKLOAD_CLIENTS,
} from '../constants/mock-directory.constants';
import { OtpChannel } from '../enums/otp-channel.enum';
import type { LegacyAccount } from '../interfaces/legacy-account.interface';
import { ApiErrorCode } from '../enums/api-error-code.enum';
import { AssistedMethod } from '../enums/assisted-method.enum';
import { Audience } from '../enums/audience.enum';
import { CustomerClass } from '../enums/customer-class.enum';
import { GrantType } from '../enums/grant-type.enum';
import { HttpMethod } from '../enums/http-method.enum';
import { HttpStatus } from '../enums/http-status.enum';
import { OfflineActionType } from '../enums/offline-action-type.enum';
import { OfflineOutcome } from '../enums/offline-outcome.enum';
import { PimStatus } from '../enums/pim-status.enum';
import type { MockContext } from '../interfaces/mock-context.interface';
import type { MockResult } from '../interfaces/mock-result.interface';
import type { MockRoute } from '../interfaces/mock-route.interface';
import type { TokenClaims } from '../interfaces/token-claims.interface';
import type { TokenSet } from '../interfaces/token-set.interface';
import { DEMO_REJECTED_REFRESH_TOKEN } from './mock-state.service';
import { decodeToken, encodeToken, randomId } from './token.service';

const ok = (body: unknown, status: number = HttpStatus.Ok, headers?: Record<string, string>): MockResult => ({ status, body, headers });
const fail = (status: number, error: string, message?: string, extra: Record<string, unknown> = {}): MockResult => ({
  status,
  body: { error, message, ...extra },
});
const str = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const hoursFrom = (ms: number, hours: number): string => new Date(ms + hours * 3_600_000).toISOString();

const AMR: Record<Assurance, string[]> = {
  [Assurance.Mfa]: ['pwd', 'mfa'],
  [Assurance.Password]: ['pwd'],
  [Assurance.Sop1]: ['uaepass'],
  [Assurance.Sop2]: ['uaepass'],
  [Assurance.Sop3]: ['uaepass'],
  [Assurance.Local]: ['pwd'],
};

/** SRS-SS-IAMAUTH 4.4: the customer type comes from verified attributes, worked out at every sign-in. */
export function classify(attrs: { idp?: string; userType?: string; idn?: string; nationality?: string; uuid?: string }): {
  customerType: CustomerClass;
  checks: string[];
} {
  const checks: string[] = [];
  if (attrs.idp === 'local') return { customerType: CustomerClass.TradePartner, checks: ['idp=local → foreign trade partner'] };
  checks.push(`userType=${attrs.userType ?? '—'}`);
  if (attrs.userType === Assurance.Sop1) return { customerType: CustomerClass.Basic, checks: [...checks, 'SOP1 → basic (browse and drafts only)'] };
  if (!attrs.idn) return { customerType: CustomerClass.Visitor, checks: [...checks, `no Emirates ID, unified number ${attrs.uuid ?? '—'} → visitor`] };
  checks.push(`Emirates ID present → ICP nationality check: ${attrs.nationality ?? '—'}`);
  if (attrs.nationality === 'ARE') return { customerType: CustomerClass.Citizen, checks: [...checks, 'UAE nationality confirmed → citizen'] };
  return { customerType: CustomerClass.Resident, checks: [...checks, 'non-UAE nationality → resident'] };
}

function claimsFor(ctx: MockContext, person: Person, aud: Audience, scp: string): TokenClaims {
  const iat = Math.floor(ctx.now() / 1000);
  const customer = person.population === UserPopulation.Customer;
  return {
    iss: customer ? ISSUER_CUSTOMER : ISSUER_WORKFORCE,
    sub: person.id,
    aud,
    azp: PORTAL_CLIENT_ID,
    tid: customer ? 'adafsa-external-id' : 'dge',
    idp: person.provider,
    name: person.name.en,
    amr: AMR[person.assurance],
    acr: person.assurance,
    scp,
    iat,
    exp: iat + ctx.settings.api.tokenLifetimeMinutes * 60,
    jti: randomId('jti'),
    oid: customer ? undefined : person.oid,
    udp_cid: person.udpCid,
    customer_type: person.customerType,
    loa: customer ? person.assurance : undefined,
  };
}

function issue(ctx: MockContext, claims: TokenClaims, family: string | null, withId: boolean): TokenSet {
  const set: TokenSet = { token_type: 'Bearer', access_token: encodeToken(claims), expires_in: claims.exp - claims.iat, scope: claims.scp };
  if (withId) set.id_token = encodeToken({ ...claims, aud: PORTAL_CLIENT_ID, scp: 'openid profile', jti: randomId('id') });
  if (family) {
    const refresh = randomId('rt');
    ctx.state.refreshTokens.set(refresh, { family, claims });
    set.refresh_token = refresh;
  }
  return set;
}

function tokenEndpoint(ctx: MockContext): MockResult {
  const grant = str(ctx.body.grant_type);
  const now = ctx.now();

  if (grant === GrantType.AuthorizationCode) {
    if (!str(ctx.body.code_verifier)) return fail(HttpStatus.BadRequest, ApiErrorCode.PkceRequired, 'PKCE with S256 is required');
    const person = ctx.sel.findPerson(str(ctx.body.subject));
    if (!person) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidGrant, 'Unknown or expired authorization code');
    const claims = claimsFor(ctx, person, Audience.Udp, 'openid profile offline_access udp.access');
    return ok(issue(ctx, claims, randomId('fam'), true));
  }

  if (grant === GrantType.RefreshToken) {
    // FR-TOK-05: Entra ID does not revoke a refresh token on use, so the BFF keeps only the latest one (the MSAL cache
    // overwrites it at every renewal). A rejected refresh token ends the session and sends the person back to sign in.
    const token = str(ctx.body.refresh_token);
    if (token === DEMO_REJECTED_REFRESH_TOKEN) {
      return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidGrant, 'Refresh token rejected (revoked sessions, password reset or account disabled): the BFF ends the session', { session_ended: true });
    }
    const entry = ctx.state.refreshTokens.get(token);
    if (!entry || ctx.state.revokedFamilies.has(entry.family)) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidGrant, 'Refresh token unknown or revoked: the BFF ends the session', { session_ended: true });
    // The BFF overwrites its cache: the token just used is no longer held anywhere on the UDP side.
    ctx.state.refreshTokens.delete(token);
    const person = ctx.sel.findPerson(entry.claims.sub);
    if (!person) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidGrant, 'Account disabled');
    // Roles and account state are read again at each renewal (SRS-SS-IAMAUTH 4.1).
    return ok(issue(ctx, claimsFor(ctx, person, entry.claims.aud as Audience, entry.claims.scp), entry.family, false));
  }

  if (grant === GrantType.OnBehalfOf) {
    const incoming = decodeToken(str(ctx.body.assertion));
    if (!incoming || incoming.exp * 1000 < now) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidGrant, 'Assertion invalid or expired');
    const [audience = '', wanted = ''] = str(ctx.body.scope).split('/');
    const allowed = OBO_ALLOWED[incoming.aud]?.[audience];
    if (!allowed) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidScope, `${incoming.aud} may not call ${audience || '—'} on behalf of the user`);
    if (!allowed.includes(wanted)) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidScope, `Scope ${wanted} is wider than allowed (${allowed.join(', ')}): no privilege growth`);
    const iat = Math.floor(now / 1000);
    const claims: TokenClaims = { ...incoming, aud: audience, azp: incoming.aud, scp: wanted, iat, exp: Math.min(incoming.exp, iat + ctx.settings.api.tokenLifetimeMinutes * 60), jti: randomId('jti') };
    return ok(issue(ctx, claims, null, false));
  }

  if (grant === GrantType.ClientCredentials) {
    if (ctx.body.client_secret) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidRequest, 'Client secrets are not accepted: use workload identity federation');
    const client = WORKLOAD_CLIENTS.find((c) => c.clientId === str(ctx.body.client_id));
    if (!client || !str(ctx.body.client_assertion)) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidGrant, 'Unknown workload or missing federated assertion');
    const iat = Math.floor(now / 1000);
    const claims: TokenClaims = {
      iss: ISSUER_WORKFORCE, sub: client.clientId, aud: client.audience, azp: client.clientId, tid: 'dge', idp: 'workload-identity',
      name: client.clientId, amr: ['fed'], acr: 'app', scp: '', roles: client.roles, iat, exp: iat + ctx.settings.api.tokenLifetimeMinutes * 60, jti: randomId('jti'),
    };
    return ok(issue(ctx, claims, null, false));
  }

  return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidRequest, 'Unsupported grant_type');
}

const callerPerson = (ctx: MockContext): Person | undefined => (ctx.caller ? ctx.sel.findPerson(ctx.caller.sub) : undefined);
const portalOf = (person: Person): Portal => (person.population === UserPopulation.Customer ? Portal.Public : Portal.Admin);
const actingForOf = (ctx: MockContext, person: Person): string | null => ctx.request.headers['x-acting-for'] ?? ctx.state.actingFor.get(person.id) ?? null;

/**
 * What a public-portal caller is told when the action is denied (AS-DEC-15): a generic error code and the plain message
 * of the catalogue in the caller's language (Content-Language says so). A record the customer does not own is "not found".
 */
/**
 * The status and AUTH_* code of a denied decision, per the SRS-SS-IAMAUTH error table:
 * VE-001 401 AUTH_UNAUTHENTICATED · VE-003 403 AUTH_FORBIDDEN · VE-004 403 AUTH_LOA_INSUFFICIENT ·
 * VE-005 404 NOT_FOUND · VE-006 403 AUTH_DELEGATION_INVALID · VE-007 503 AUTH_DEPENDENCY_UNAVAILABLE.
 */
function deniedAs(reason: ReasonCode | null): { status: HttpStatus; code: ApiErrorCode } {
  switch (reason) {
    case ReasonCode.StepUpRequired:
    case ReasonCode.UpgradeRequired:
      return { status: HttpStatus.Forbidden, code: ApiErrorCode.LoaInsufficient };
    case ReasonCode.TokenInvalid:
      return { status: HttpStatus.Unauthorized, code: ApiErrorCode.Unauthenticated };
    case ReasonCode.PolicyUnavailable:
      return { status: HttpStatus.Unavailable, code: ApiErrorCode.DependencyUnavailable };
    case ReasonCode.NotOwner:
      return { status: HttpStatus.NotFound, code: ApiErrorCode.NotFound };
    case ReasonCode.EstablishmentNotDelegated:
    case ReasonCode.LicenceInvalid:
      return { status: HttpStatus.Forbidden, code: ApiErrorCode.DelegationInvalid };
    default:
      return { status: HttpStatus.Forbidden, code: ApiErrorCode.Forbidden };
  }
}

/** A 403 AUTH_LOA_INSUFFICIENT also carries a claims challenge, so the portal can send the person back for MFA or a higher level. */
const loaChallenge = (code: ApiErrorCode): Record<string, string> =>
  code === ApiErrorCode.LoaInsufficient ? { 'www-authenticate': 'Bearer error="insufficient_claims", claims="acrs:c1"' } : {};

function publicDenial(reason: ReasonCode, message: string, lang: string | undefined): MockResult {
  const { status, code } = deniedAs(reason);
  // A 401 keeps the one generic body (SDK-AUTH-FR-050); the others carry the plain message of the catalogue.
  if (status === HttpStatus.Unauthorized) return { status, body: { error: code } };
  return { ...fail(status, code, message), headers: { 'content-language': lang || 'en', ...loaChallenge(code) } };
}

/**
 * Maps a denied decision to the answer a domain service gives an admin-portal caller (SRS-SS-AUTHZ 5.4 error contract).
 * Staff callers also get the decision reason and trace, so the portal can name the role that would allow it.
 */
function denial(reason: ReasonCode | null, trace: unknown, nearestRole: string | null = null): MockResult {
  const { status, code } = deniedAs(reason);
  if (status === HttpStatus.Unauthorized) return { status, body: { error: code } };
  return { ...fail(status, code, undefined, { reason: reason ?? ReasonCode.MissingPermission, trace, ...(nearestRole ? { nearestRole } : {}) }), headers: loaChallenge(code) };
}

/** The identifier a legacy call names: username, e-mail or mobile (FR-LOC-02). `email` is still read for older callers. */
const legacyId = (ctx: MockContext): string => str(ctx.body.identifier) || str(ctx.body.email);

/** Finds a legacy account by username, e-mail or mobile number (05x…, +9715x… or 9715x…). */
function findLegacy(ctx: MockContext, identifier: string): LegacyAccount | undefined {
  const text = identifier.trim().toLowerCase();
  if (!text) return undefined;
  if (text.includes('@')) return ctx.state.legacy.find((a) => a.email === text);
  let number = text.replace(/[\s()+-]/g, '');
  if (/^\d+$/.test(number)) {
    if (number.startsWith('00')) number = number.slice(2);
    if (number.startsWith('05')) number = `971${number.slice(1)}`;
    return ctx.state.legacy.find((a) => a.mobile === number);
  }
  return ctx.state.legacy.find((a) => a.username?.toLowerCase() === text);
}

/** The verified e-mail and mobile a code can go to, masked as the sign-in page shows them. */
function legacyChannels(account: LegacyAccount): { channel: OtpChannel; destination: string }[] {
  const [name = '', domain = ''] = account.email.split('@');
  const list = [{ channel: OtpChannel.Email, destination: `${name.slice(0, 1)}•••@${domain}` }];
  if (account.mobile) list.push({ channel: OtpChannel.Sms, destination: `+${account.mobile.slice(0, 3)} •• ••• ${account.mobile.slice(-4)}` });
  return list;
}

const staticFile = (file: string) => async (): Promise<MockResult> => {
  try {
    return ok(await loadBilingualJson(file));
  } catch {
    return fail(HttpStatus.NotFound, ApiErrorCode.NotFound);
  }
};

/** Every simulated endpoint. Paths follow SRS-SS-IAMAUTH and SRS-SS-AUTHZ; the catalogue in public/data/{en,ar}/endpoints.json lists them for the API console. */
export const MOCK_ROUTES: MockRoute[] = [
  { method: HttpMethod.Get, path: '/api/scenarios', audience: null, handle: staticFile('scenarios') },
  { method: HttpMethod.Get, path: '/api/actors', audience: null, handle: staticFile('actors') },
  { method: HttpMethod.Get, path: '/api/endpoints', audience: null, handle: staticFile('endpoints') },

  { method: HttpMethod.Post, path: '/oauth2/token', audience: null, handle: tokenEndpoint },
  {
    method: HttpMethod.Post,
    path: '/oauth2/revoke',
    audience: null,
    handle: (ctx) => {
      const entry = ctx.state.refreshTokens.get(str(ctx.body.token));
      if (entry) ctx.state.revokedFamilies.add(entry.family);
      return ok({ revoked: Boolean(entry) });
    },
  },

  {
    method: HttpMethod.Post,
    path: '/api/identity/classify',
    audience: null,
    handle: (ctx) => {
      const result = classify({
        idp: str(ctx.body.idp), userType: str(ctx.body.userType), idn: str(ctx.body.idn), nationality: str(ctx.body.nationality), uuid: str(ctx.body.uuid),
      });
      return ok({ customer_type: result.customerType, checks: result.checks, can_submit: result.customerType !== CustomerClass.Basic });
    },
  },

  {
    method: HttpMethod.Get,
    path: '/api/me',
    audience: Audience.Udp,
    handle: (ctx) => {
      const person = callerPerson(ctx);
      if (!person) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound);
      return ok({ sub: person.id, name: person.name, population: person.population, provider: person.provider, assurance: person.assurance, customer_type: person.customerType, udp_cid: person.udpCid, acting_for: actingForOf(ctx, person) });
    },
  },

  {
    method: HttpMethod.Get,
    path: '/api/establishments',
    audience: Audience.Udp,
    handle: (ctx) => {
      const person = callerPerson(ctx);
      if (!person) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound);
      return ok(
        ctx.sel.delegationsOf(person.id).map((d) => ({
          establishment: d.establishmentId,
          name: ctx.sel.findEstablishment(d.establishmentId)?.name ?? null,
          capacity: d.capacity,
          status: d.status,
          validUntil: d.validUntil,
          usable: Boolean(ctx.sel.activeDelegation(person.id, d.establishmentId)),
        })),
      );
    },
  },

  {
    method: HttpMethod.Put,
    path: '/api/session/acting-for',
    audience: Audience.Udp,
    handle: (ctx) => {
      const person = callerPerson(ctx);
      if (!person) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound);
      const establishment = str(ctx.body.establishmentId) || null;
      if (establishment && !ctx.sel.activeDelegation(person.id, establishment)) {
        return fail(HttpStatus.Forbidden, ApiErrorCode.DelegationInvalid, `No active delegation for ${establishment}`, { reason: ReasonCode.EstablishmentNotDelegated });
      }
      ctx.state.actingFor.set(person.id, establishment);
      return ok({ acting_for: establishment, reauthenticated: false });
    },
  },

  {
    method: HttpMethod.Get,
    path: '/api/records',
    audience: Audience.Udp,
    handle: (ctx) => {
      const person = callerPerson(ctx);
      if (!person) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound);
      const actingFor = actingForOf(ctx, person);
      const items = ctx.data.records.flatMap((record) => {
        const decision = ctx.decide({ person, permissionKey: `${record.resource}:read`, record, portal: portalOf(person), actingFor, staleInputs: false, mode: DecideMode.Service, quiet: true });
        if (!decision.allowed) return [];
        const hidden = new Set(decision.masked.map((f) => f.name));
        return [{ id: record.id, resource: record.resource, title: record.title, fields: Object.fromEntries(Object.entries(record.fields).map(([k, v]) => [k, hidden.has(k) ? '•••' : v])), masked: [...hidden] }];
      });
      return ok({ acting_for: actingFor, count: items.length, items });
    },
  },

  {
    method: HttpMethod.Post,
    path: '/api/records/:id/actions/:action',
    audience: Audience.Udp,
    handle: (ctx) => {
      const person = callerPerson(ctx);
      const record = ctx.data.records.find((r) => r.id === ctx.params.id);
      if (!person || !record) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound);
      const permissionKey = `${record.resource}:${ctx.params.action}`;
      if (!ctx.sel.findPermission(permissionKey)) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound, `No action ${permissionKey}`);
      const decision = ctx.decide({ person, permissionKey, record, portal: portalOf(person), actingFor: actingForOf(ctx, person), staleInputs: Boolean(ctx.body.staleInputs), mode: DecideMode.Service });
      const reason = decision.unavailable
        ? ReasonCode.PolicyUnavailable
        : decision.allowed
          ? null
          : (decision.steps.find((s) => s.result === StepResult.Fail || s.result === StepResult.Refuse)?.reason ?? ReasonCode.MissingPermission);
      // AS-DEC-15: a public-portal caller gets only the plain message of the catalogue, never the reason code or the trace.
      if (portalOf(person) === Portal.Public) {
        const message = ctx.messages.forDecision(decision, MessageAudience.Customer) ?? (reason ? ctx.messages.forFailure({ reason }, MessageAudience.Customer) : null);
        if (reason) return publicDenial(reason, message ?? '', ctx.request.headers['accept-language']);
        return ok({ record: record.id, decision: 'allow', masked: decision.masked.map((f) => f.name), ...(message ? { message } : {}) });
      }
      const trace = decision.steps.map((s) => `${s.step}:${s.result}`);
      if (reason) return denial(reason, trace, decision.nearestRole);
      return ok({ permission: permissionKey, record: record.id, decision: 'allow', masked: decision.masked.map((f) => f.name), trace });
    },
  },

  {
    // VE-008 / AS-REG: a service registers its permissions at start-up. A change that removes or renames a permission
    // that a published role or another operation still uses is breaking: 409 AUTH_REGISTRATION_CONFLICT, the service is not ready.
    method: HttpMethod.Post,
    path: '/authz/v1/registrations',
    audience: null,
    handle: (ctx) => {
      const namespace = str(ctx.body.namespace);
      const declared = Array.isArray(ctx.body.permissions) ? (ctx.body.permissions as unknown[]).map(str).filter(Boolean) : [];
      if (!namespace || declared.length === 0) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidRequest, 'namespace and permissions are required');
      const existing = ctx.data.permissions.filter((perm) => perm.key.startsWith(`${namespace}:`)).map((perm) => perm.key);
      const removed = existing.filter((key) => !declared.includes(key));
      const usedBy = removed.flatMap((key) => ctx.data.roles.filter((r) => ctx.sel.rolePermissions(r).includes(key)).map((r) => `${key} ← ${r.id}`));
      if (usedBy.length) {
        return fail(HttpStatus.Conflict, ApiErrorCode.RegistrationConflict, 'Breaking permission change: the service stays not ready until the roles are changed first', { removed, usedBy });
      }
      return ok({ namespace, registered: declared.length, added: declared.filter((key) => !existing.includes(key)), ready: true });
    },
  },

  {
    method: HttpMethod.Post,
    path: '/authz/v1/decide',
    audience: Audience.Udp,
    handle: (ctx) => {
      const person = ctx.sel.findPerson(str(ctx.body.personId)) ?? callerPerson(ctx);
      const record = ctx.data.records.find((r) => r.id === str(ctx.body.recordId));
      if (!person || !record) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidRequest, 'personId and recordId must exist');
      const decision = ctx.decide({
        person, permissionKey: str(ctx.body.permission), record, portal: portalOf(person),
        actingFor: str(ctx.body.actingFor) || null, staleInputs: Boolean(ctx.body.staleInputs), mode: DecideMode.Explain,
      });
      return ok({ allowed: decision.allowed, unavailable: decision.unavailable, masked: decision.masked.map((f) => f.name), nearestRole: decision.nearestRole, steps: decision.steps, policyBundle: ctx.settings.decision.policyBundle });
    },
  },

  {
    method: HttpMethod.Get,
    path: '/api/fees',
    audience: Audience.Fees,
    handle: (ctx) => ok({ caller: ctx.caller?.sub, via: ctx.caller?.azp, scope: ctx.caller?.scp, fees: [{ service: 'lic:permit', amountAed: 150 }, { service: 'ah:vaccination', amountAed: 0 }] }),
  },

  {
    method: HttpMethod.Post,
    path: '/api/tamm/status',
    audience: Audience.Graph,
    handle: (ctx) =>
      ctx.caller?.roles?.includes('tamm.status.write')
        ? ok({ accepted: true, workload: ctx.caller.sub, onBehalfOfRequester: str(ctx.body.requester) || null }, HttpStatus.Accepted)
        : fail(HttpStatus.Forbidden, ApiErrorCode.Forbidden, 'App role tamm.status.write required'),
  },

  {
    method: HttpMethod.Post,
    path: '/pim/v1/activations',
    audience: Audience.Udp,
    handle: (ctx) => {
      const person = callerPerson(ctx);
      if (!person || person.population !== UserPopulation.Staff) return fail(HttpStatus.Forbidden, ApiErrorCode.Forbidden, 'Only staff can request privileged roles');
      const hours = Number(ctx.body.hours);
      if (!str(ctx.body.role) || !str(ctx.body.reason) || !str(ctx.body.ticket)) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidRequest, 'role, reason and ticket are required');
      if (!(hours > 0 && hours <= PIM_MAX_HOURS)) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidRequest, `hours must be 1–${PIM_MAX_HOURS}`);
      const activation = { id: `pim-${++ctx.state.counter}`, role: str(ctx.body.role), hours, reason: str(ctx.body.reason), ticket: str(ctx.body.ticket), status: PimStatus.PendingApproval, requestedBy: person.id, approvedBy: null, expiresAt: null };
      ctx.state.pimActivations.push(activation);
      return ok({ ...activation, alert: 'logged and sent to the SOC' }, HttpStatus.Accepted);
    },
  },

  {
    method: HttpMethod.Post,
    path: '/pim/v1/activations/:id/approve',
    audience: Audience.Udp,
    handle: (ctx) => {
      const activation = ctx.state.pimActivations.find((a) => a.id === ctx.params.id);
      if (!activation) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound);
      if (activation.requestedBy === ctx.caller?.sub) return fail(HttpStatus.Conflict, ReasonCode.SodViolation, 'The requester cannot approve their own activation');
      activation.status = PimStatus.Active;
      activation.approvedBy = ctx.caller?.sub ?? null;
      activation.expiresAt = hoursFrom(ctx.now(), activation.hours);
      return ok(activation);
    },
  },

  {
    method: HttpMethod.Post,
    path: '/api/break-glass',
    audience: null,
    handle: (ctx) => {
      const approvers = Array.isArray(ctx.body.approvers) ? [...new Set(ctx.body.approvers.map(str).filter(Boolean))] : [];
      if (approvers.length < 2) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidRequest, 'Two different people must open the sealed credentials');
      if (!str(ctx.body.reason)) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidRequest, 'reason is required');
      const now = ctx.now();
      return ok({ account: 'bg-udp-01', approvers, socAlert: 'sent', expiresAt: hoursFrom(now, BREAK_GLASS_HOURS), reviewDue: hoursFrom(now, 24), rotateAfterUse: true }, HttpStatus.Created);
    },
  },

  {
    method: HttpMethod.Post,
    path: '/api/assisted-sessions/otp',
    audience: Audience.Udp,
    handle: (ctx) => {
      const customer = ctx.data.people.find((p) => p.udpCid === str(ctx.body.udpCid));
      if (!customer) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound, 'No customer with this identifier');
      return ok({ sent: true, channel: 'sms', simulatedCode: ASSISTED_OTP }, HttpStatus.Accepted);
    },
  },

  {
    method: HttpMethod.Post,
    path: '/api/assisted-sessions',
    audience: Audience.Udp,
    handle: (ctx) => {
      const agent = callerPerson(ctx);
      if (!agent || agent.population !== UserPopulation.Staff) return fail(HttpStatus.Forbidden, ApiErrorCode.Forbidden, 'Only service-centre staff start assisted sessions');
      const customer = ctx.data.people.find((p) => p.udpCid === str(ctx.body.udpCid));
      if (!customer) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound);
      const method = str(ctx.body.method);
      if (method === AssistedMethod.Otp && str(ctx.body.otp) !== ASSISTED_OTP) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidGrant, 'Wrong one-time code');
      if (method !== AssistedMethod.Otp && method !== AssistedMethod.UaePass) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidRequest, 'method must be uae-pass or otp');
      return ok({ session: `as-${++ctx.state.counter}`, sub: customer.id, act: { sub: agent.id }, scope: 'own records of this customer only', visibleToCustomer: true }, HttpStatus.Created);
    },
  },

  {
    method: HttpMethod.Post,
    path: '/api/offline/sync',
    audience: Audience.Udp,
    handle: (ctx) => {
      const person = callerPerson(ctx);
      if (!person) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound);
      const signedInAt = Number(ctx.body.signedInAt) || ctx.now();
      if (ctx.now() - signedInAt > OFFLINE_WINDOW_HOURS * 3_600_000) return fail(HttpStatus.Unauthorized, ApiErrorCode.Unauthenticated, `Offline window of ${OFFLINE_WINDOW_HOURS} hours ended: sign in again`);
      const actions = Array.isArray(ctx.body.actions) ? (ctx.body.actions as { type?: string; recordId?: string }[]) : [];
      const results = actions.map((action) => {
        const record = ctx.data.records.find((r) => r.id === action.recordId);
        if (!record) return { ...action, outcome: OfflineOutcome.Rejected, reason: ApiErrorCode.NotFound };
        if (action.type === OfflineActionType.SuspendLicence) return { ...action, outcome: OfflineOutcome.NeedsOnlineDecision, reason: 'legal status changes are decided online' };
        const decision = ctx.decide({ person, permissionKey: 'ins:inspection:submit', record, portal: Portal.Admin, actingFor: null, staleInputs: false, mode: DecideMode.Service });
        const reason = decision.steps.find((s) => s.result === StepResult.Fail)?.reason ?? null;
        return { ...action, outcome: decision.allowed ? OfflineOutcome.Accepted : OfflineOutcome.Rejected, reason };
      });
      return ok({ rechecked: results.length, results });
    },
  },

  // ---------- Existing users of the four public applications (FRS-UDP-UM V1.0 section 3, application table, UM-OP-26; UC-15) ----------

  {
    method: HttpMethod.Post,
    path: '/api/legacy/sign-in',
    audience: null,
    handle: (ctx) => {
      // Step 1 of 2: the password. A right password asks for the one-time code (FR-LOC-04); nothing is migrated yet.
      const account = findLegacy(ctx, legacyId(ctx));
      if (!account) return fail(HttpStatus.Unauthorized, ApiErrorCode.InvalidGrant, 'Wrong identifier or password');
      const used = account.failedAttempts ?? 0;
      if (used >= MAX_PASSWORD_ATTEMPTS) return fail(HttpStatus.Forbidden, 'attempts_exceeded', 'Too many wrong passwords: reset with a one-time code', { attempts_left: 0 });
      if (!account.migrated && account.password === null) return fail(HttpStatus.Conflict, 'reset_required', 'No usable password in the legacy store: reset with a one-time code');
      if (account.password !== str(ctx.body.password)) {
        account.failedAttempts = used + 1;
        const left = MAX_PASSWORD_ATTEMPTS - account.failedAttempts;
        if (left <= 0) return fail(HttpStatus.Forbidden, 'attempts_exceeded', 'Too many wrong passwords: reset with a one-time code', { attempts_left: 0 });
        return fail(HttpStatus.Unauthorized, ApiErrorCode.InvalidGrant, 'Wrong identifier or password', { attempts_left: left });
      }
      account.failedAttempts = 0;
      account.otpPending = true;
      return ok({ otp_required: true, channels: legacyChannels(account), checked_against: account.migrated ? 'customer tenant' : 'legacy store (read-only)' });
    },
  },

  {
    method: HttpMethod.Post,
    path: '/api/legacy/otp/send',
    audience: null,
    handle: (ctx) => {
      const account = findLegacy(ctx, legacyId(ctx));
      if (!account) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound);
      const reset = str(ctx.body.purpose) === 'reset';
      if (!reset && !account.otpPending) return fail(HttpStatus.Conflict, ApiErrorCode.InvalidRequest, 'Enter the password first');
      const channel = legacyChannels(account).find((c) => c.channel === str(ctx.body.channel));
      if (!channel) return fail(HttpStatus.BadRequest, ApiErrorCode.InvalidRequest, 'channel must be email or sms');
      return ok({ sent: true, ...channel, simulatedCode: reset ? RESET_OTP : SIGN_IN_OTP }, HttpStatus.Accepted);
    },
  },

  {
    method: HttpMethod.Post,
    path: '/api/legacy/otp/verify',
    audience: null,
    handle: (ctx) => {
      // Step 2 of 2: the code. At the first sign-in after cut-over the password moves to the customer tenant (AC-20).
      const account = findLegacy(ctx, legacyId(ctx));
      if (!account || !account.otpPending) return fail(HttpStatus.Conflict, ApiErrorCode.InvalidRequest, 'Enter the password first');
      if (str(ctx.body.code) !== SIGN_IN_OTP) return fail(HttpStatus.BadRequest, 'invalid_code', 'The one-time code is wrong or has expired');
      account.otpPending = false;
      const firstTime = !account.migrated;
      account.migrated = true;
      return ok({
        migrated: true, first_time: firstTime, person_id: account.personId, provider: IdentityProvider.LocalAccount, app: account.app, udp_cid: account.udpCid,
        customer_type: 'app_user', loa: Assurance.Local, udp_apps: [account.app],
        note: firstTime ? 'Password moved to External ID; the legacy hash is marked migrated' : 'Already moved: External ID checks the password itself now',
      });
    },
  },

  {
    method: HttpMethod.Post,
    path: '/api/legacy/reset/start',
    audience: null,
    handle: (ctx) => {
      const account = findLegacy(ctx, legacyId(ctx));
      if (!account) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound, 'No account with this identifier');
      return ok({ channels: legacyChannels(account) });
    },
  },

  {
    method: HttpMethod.Post,
    path: '/api/legacy/reset/check',
    audience: null,
    handle: (ctx) => {
      const account = findLegacy(ctx, legacyId(ctx));
      if (!account) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound);
      if (str(ctx.body.code) !== RESET_OTP) return fail(HttpStatus.BadRequest, 'invalid_code', 'The one-time code is wrong or has expired');
      return ok({ valid: true });
    },
  },

  {
    method: HttpMethod.Post,
    path: '/api/legacy/reset',
    audience: null,
    handle: (ctx) => {
      const account = findLegacy(ctx, legacyId(ctx));
      if (!account) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound);
      if (str(ctx.body.code) !== RESET_OTP) return fail(HttpStatus.BadRequest, 'invalid_code', 'The one-time code is wrong or has expired');
      if (str(ctx.body.password).length < MIN_PASSWORD_LENGTH) return fail(HttpStatus.BadRequest, 'weak_password', `The new password needs at least ${MIN_PASSWORD_LENGTH} characters`);
      account.password = str(ctx.body.password);
      account.migrated = true;
      account.failedAttempts = 0;
      account.otpPending = false;
      return ok({ migrated: true, first_time: true, person_id: account.personId, provider: IdentityProvider.LocalAccount, app: account.app, udp_cid: account.udpCid, note: 'New password stored in External ID; the legacy account is closed' });
    },
  },

  {
    method: HttpMethod.Post,
    path: '/api/legacy/link',
    audience: null,
    handle: (ctx) => {
      // FR-LOC-07: linked only on proof of both in one session, never on name, mobile or e-mail alone.
      const account = findLegacy(ctx, legacyId(ctx));
      if (!account) return fail(HttpStatus.NotFound, ApiErrorCode.NotFound, 'No local account with this identifier');
      const userType = str(ctx.body.userType);
      if (userType !== Assurance.Sop2 && userType !== Assurance.Sop3) return fail(HttpStatus.Conflict, ReasonCode.UpgradeRequired, 'The UAE PASS account must be verified (SOP2 or SOP3)');
      const idn = str(ctx.body.emiratesId);
      const other = ctx.sel.findPerson(str(ctx.body.uaePassPersonId));
      const eidMismatch = Boolean(account.emiratesId) && account.emiratesId !== idn;
      const otherCustomer = other !== undefined && other.id !== account.personId;
      if (eidMismatch || otherCustomer) {
        return fail(HttpStatus.Conflict, 'identity_mismatch', 'The two identities are not the same person: nothing was linked; the case is logged', {
          checks: [eidMismatch ? 'legacy Emirates ID ≠ UAE PASS Emirates ID' : 'Emirates ID not held or equal', otherCustomer ? `UAE PASS identity already belongs to ${other.udpCid ?? other.id}` : 'UAE PASS identity not used by another customer'],
        });
      }
      account.linkedUaePass = str(ctx.body.uaePassId);
      return ok({
        linked: true, person_id: account.personId, udp_cid: account.udpCid, udp_apps: [account.app], methods: ['local-account', 'uae-pass'],
        loa: { 'local-account': Assurance.Local, 'uae-pass': userType }, audit: `link ${account.udpCid} ↔ ${account.linkedUaePass}`,
      });
    },
  },
];
