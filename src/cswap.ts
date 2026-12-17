// Runs the swapxd CLI. All account and credential handling stays in the swapxd CLI;
// this extension never reads or writes Claude credentials itself.

import { execFile } from 'node:child_process';
import * as vscode from 'vscode';
import {
  AccountList,
  CswapError,
  SwitchResult,
  parseAccountList,
  parseSwitchResult,
} from './cswapJson';

export function cliPath(): string {
  return vscode.workspace.getConfiguration('swapxd').get<string>('cliPath', 'swapxd');
}

function run(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(cliPath(), args, { timeout: 60_000 }, (error, stdout, stderr) => {
      if (error && (error as NodeJS.ErrnoException).code === 'ENOENT') {
        reject(new CswapError('The swapxd CLI was not found. Install it from the cli/ folder of this repo, or set swapxd.cliPath.'));
        return;
      }
      // With --json a handled error is still JSON on stdout, so let the parser read it.
      if (error && !stdout.trim()) {
        reject(new CswapError(stderr.trim() || error.message));
        return;
      }
      resolve(stdout);
    });
  });
}

export async function listAccounts(): Promise<AccountList> {
  return parseAccountList(await run(['list', '--json']));
}

/** target: a slot number, email or alias. */
export async function switchTo(target: string | number): Promise<SwitchResult> {
  return parseSwitchResult(await run(['switch', String(target), '--json']));
}

export async function rotate(): Promise<SwitchResult> {
  return parseSwitchResult(await run(['switch', '--json']));
}

export async function switchToBest(): Promise<SwitchResult> {
  return parseSwitchResult(await run(['switch', '--strategy', 'best', '--json']));
}

export async function setInRotation(accountNumber: number, inRotation: boolean): Promise<void> {
  await run([inRotation ? 'enable' : 'disable', String(accountNumber)]);
}

/** Sign-in is interactive (a link to open, a code to paste), so it runs in a terminal. */
export function openLoginTerminal(accountNumber?: number): void {
  const terminal = vscode.window.createTerminal('swapxd: sign in');
  terminal.show();
  const slot = accountNumber === undefined ? '' : ` ${accountNumber}`;
  terminal.sendText(`${cliPath()} login${slot}`);
}
