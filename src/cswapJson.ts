// Types and parsing for the JSON that `cswap ... --json` prints.
// Contract: https://github.com/realiti4/claude-swap/blob/main/docs/json-output.md
// It is additive, so unknown fields are ignored and every optional field may be absent.
// This file must not import `vscode`, so it can be tested with plain Node.

export const SUPPORTED_SCHEMA_VERSION = 1;

export interface UsageWindow {
  pct: number | null;
  resetsAt?: string;
}

export interface Usage {
  fiveHour?: UsageWindow;
  sevenDay?: UsageWindow;
}

export interface Account {
  number: number;
  email: string;
  alias?: string;
  active: boolean;
  /** "ok", "unavailable", "token_expired", "relogin_required", ... */
  usageStatus: string;
  usage: Usage | null;
  lastGoodUsage?: Usage;
  disabled?: boolean;
  plan?: { label: string };
}

export interface AccountList {
  activeAccountNumber: number | null;
  accounts: Account[];
}

export interface SwitchResult {
  switched: boolean;
  reason?: string;
}

/** One line of `cswap auto --json`. */
export interface AutoEvent {
  event: string;
  [key: string]: unknown;
}

export class CswapError extends Error {}

function parseObject(stdout: string): Record<string, unknown> {
  let data: unknown;
  try {
    data = JSON.parse(stdout);
  } catch {
    throw new CswapError('cswap did not print JSON: ' + stdout.trim().slice(0, 200));
  }
  if (typeof data !== 'object' || data === null) {
    throw new CswapError('cswap printed JSON that is not an object');
  }
  const obj = data as Record<string, unknown>;
  const error = obj.error as { message?: string } | undefined;
  if (error) {
    throw new CswapError(error.message ?? 'cswap reported an error');
  }
  if (obj.schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
    throw new CswapError(
      `cswap JSON schema ${String(obj.schemaVersion)} is not supported (expected ${SUPPORTED_SCHEMA_VERSION})`
    );
  }
  return obj;
}

export function parseAccountList(stdout: string): AccountList {
  const obj = parseObject(stdout);
  const accounts = Array.isArray(obj.accounts) ? (obj.accounts as Account[]) : [];
  const active = typeof obj.activeAccountNumber === 'number' ? obj.activeAccountNumber : null;
  return { activeAccountNumber: active, accounts };
}

export function parseSwitchResult(stdout: string): SwitchResult {
  const obj = parseObject(stdout);
  return {
    switched: obj.switched === true,
    reason: typeof obj.reason === 'string' ? obj.reason : undefined,
  };
}

/** Returns null for a line that is not an event, so a stray line never stops the stream. */
export function parseAutoEventLine(line: string): AutoEvent | null {
  try {
    const obj = JSON.parse(line) as AutoEvent;
    return obj && typeof obj.event === 'string' ? obj : null;
  } catch {
    return null;
  }
}

export function displayName(account: Account): string {
  return account.alias ?? account.email;
}

/** The usage to draw: the trusted reading, else the last known one. */
export function shownUsage(account: Account): Usage | null {
  return account.usage ?? account.lastGoodUsage ?? null;
}

export function needsLogin(account: Account): boolean {
  return account.usageStatus === 'token_expired' || account.usageStatus === 'relogin_required';
}
