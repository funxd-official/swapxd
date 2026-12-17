// Keeps `swapxd auto --json` running while swapxd.autoSwitch.enabled is on,
// and reports each event it prints.

import { ChildProcess, spawn } from 'node:child_process';
import * as readline from 'node:readline';
import * as vscode from 'vscode';
import { cliPath } from './cswap';
import { AutoEvent, parseAutoEventLine } from './cswapJson';

export class AutoSwitch implements vscode.Disposable {
  private child: ChildProcess | undefined;

  constructor(private readonly onEvent: (event: AutoEvent) => void) {}

  get running(): boolean {
    return this.child !== undefined;
  }

  /** Starts, stops or restarts the process so it matches the current settings. */
  sync(): void {
    this.stop();
    const config = vscode.workspace.getConfiguration('swapxd.autoSwitch');
    if (!config.get<boolean>('enabled', false)) {
      return;
    }
    const args = [
      'auto',
      '--json',
      '--threshold',
      String(config.get<number>('threshold', 90)),
      '--strategy',
      config.get<string>('strategy', 'best'),
    ];
    const weekly = config.get<number | null>('weeklyThreshold', null);
    if (typeof weekly === 'number') {
      args.push('--weekly-threshold', String(weekly));
    }

    const child = spawn(cliPath(), args, { stdio: ['ignore', 'pipe', 'ignore'] });
    this.child = child;
    readline.createInterface({ input: child.stdout! }).on('line', (line) => {
      const event = parseAutoEventLine(line);
      if (event) {
        this.onEvent(event);
      }
    });
    child.on('error', (error) => {
      vscode.window.showErrorMessage(`swapxd: auto-switch could not start: ${error.message}`);
    });
    child.on('exit', () => {
      if (this.child === child) {
        this.child = undefined;
      }
    });
  }

  stop(): void {
    this.child?.kill();
    this.child = undefined;
  }

  dispose(): void {
    this.stop();
  }
}
