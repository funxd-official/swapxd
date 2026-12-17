import * as vscode from 'vscode';
import { AccountsView, ViewAction } from './accountsView';
import { AutoSwitch } from './autoSwitch';
import * as cswap from './cswap';
import { Account, AccountList, SwitchResult, displayName, needsLogin, shownUsage } from './cswapJson';

let list: AccountList | null = null;
let lastError: string | null = null;

export function activate(context: vscode.ExtensionContext): void {
  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = 'swapxd.switchAccount';
  statusBar.show();

  const view = new AccountsView(context.extensionUri, (action) => void handleViewAction(action));
  const auto = new AutoSwitch((event) => {
    if (event.event === 'switch') {
      void vscode.window.showInformationMessage('swapxd: auto-switch moved to another account.');
    }
    if (event.event === 'switch' || event.event === 'account-quarantined') {
      void refresh();
    }
  });

  const config = () => vscode.workspace.getConfiguration('swapxd');

  function render(): void {
    const active = list?.accounts.find((a) => a.active);
    const autoOn = config().get<boolean>('autoSwitch.enabled', false);
    if (lastError) {
      statusBar.text = '$(warning) swapxd';
      statusBar.tooltip = lastError;
    } else if (active) {
      const pct = shownUsage(active)?.fiveHour?.pct;
      const usage = typeof pct === 'number' ? ` · 5h ${Math.round(pct)}%` : '';
      statusBar.text = `$(arrow-swap) ${displayName(active)}${usage}${autoOn ? ' · auto' : ''}`;
      statusBar.tooltip = 'swapxd: switch Claude account';
    } else {
      statusBar.text = '$(arrow-swap) swapxd';
      statusBar.tooltip = 'swapxd: no active account';
    }
    view.update({
      list,
      error: lastError,
      autoSwitch: {
        enabled: autoOn,
        threshold: config().get<number>('autoSwitch.threshold', 90),
        strategy: config().get<string>('autoSwitch.strategy', 'best'),
      },
    });
  }

  async function refresh(): Promise<void> {
    try {
      list = await cswap.listAccounts();
      lastError = null;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    render();
  }

  async function doSwitch(action: () => Promise<SwitchResult>): Promise<void> {
    try {
      const result = await action();
      await refresh();
      const active = list?.accounts.find((a) => a.active);
      if (result.switched && active) {
        void vscode.window.showInformationMessage(
          `swapxd: switched to ${displayName(active)}. Claude Code picks it up on your next message; reopen its tab to apply now.`
        );
      } else if (!result.switched) {
        void vscode.window.showWarningMessage(`swapxd: did not switch${result.reason ? `: ${result.reason}` : '.'}`);
      }
    } catch (error) {
      void vscode.window.showErrorMessage(`swapxd: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async function pickAccount(): Promise<void> {
    if (!list) {
      await refresh();
    }
    type Item = vscode.QuickPickItem & { run: () => Promise<void> };
    const items: Item[] = (list?.accounts ?? []).map((a) => ({
      label: `${a.number}  ${displayName(a)}`,
      description: describe(a),
      detail: a.alias ? a.email : undefined,
      run: () => (needsLogin(a) ? Promise.resolve(cswap.openLoginTerminal(a.number)) : doSwitch(() => cswap.switchTo(a.number))),
    }));
    items.push(
      { label: 'Rotate to next account', run: () => doSwitch(cswap.rotate) },
      { label: 'Pick the account with the most quota left', run: () => doSwitch(cswap.switchToBest) },
      { label: 'Add account…', run: async () => cswap.openLoginTerminal() }
    );
    const picked = await vscode.window.showQuickPick(items, { placeHolder: 'Switch Claude account' });
    await picked?.run();
  }

  async function handleViewAction(action: ViewAction): Promise<void> {
    switch (action.command) {
      case 'switch':
        return doSwitch(() => cswap.switchTo(action.account!));
      case 'signIn':
        return cswap.openLoginTerminal(action.account);
      case 'setInRotation':
        await cswap.setInRotation(action.account!, action.value === true);
        return refresh();
      case 'rotate':
        return doSwitch(cswap.rotate);
      case 'pickBest':
        return doSwitch(cswap.switchToBest);
      case 'toggleAuto':
        return void vscode.commands.executeCommand('swapxd.toggleAutoSwitch');
      case 'openSettings':
        return void vscode.commands.executeCommand('workbench.action.openSettings', 'swapxd.autoSwitch');
    }
  }

  const timer = setInterval(
    () => void refresh(),
    Math.max(30, config().get<number>('refreshIntervalSeconds', 120)) * 1000
  );

  context.subscriptions.push(
    statusBar,
    auto,
    { dispose: () => clearInterval(timer) },
    vscode.window.registerWebviewViewProvider(AccountsView.viewId, view),
    vscode.commands.registerCommand('swapxd.switchAccount', pickAccount),
    vscode.commands.registerCommand('swapxd.rotate', () => doSwitch(cswap.rotate)),
    vscode.commands.registerCommand('swapxd.pickBest', () => doSwitch(cswap.switchToBest)),
    vscode.commands.registerCommand('swapxd.refresh', refresh),
    vscode.commands.registerCommand('swapxd.addAccount', () => cswap.openLoginTerminal()),
    vscode.commands.registerCommand('swapxd.toggleAutoSwitch', () =>
      config().update('autoSwitch.enabled', !config().get<boolean>('autoSwitch.enabled', false), vscode.ConfigurationTarget.Global)
    ),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration('swapxd.autoSwitch') || event.affectsConfiguration('swapxd.cliPath')) {
        auto.sync();
        render();
      }
    })
  );

  auto.sync();
  void refresh();
}

function describe(account: Account): string {
  if (needsLogin(account)) {
    return 'login expired, sign in again';
  }
  const usage = shownUsage(account);
  const pct = (value: number | null | undefined) => (typeof value === 'number' ? `${Math.round(value)}%` : '?');
  const parts = [account.plan?.label, account.active ? 'active' : undefined, account.disabled ? 'out of rotation' : undefined];
  if (usage) {
    parts.push(`5h ${pct(usage.fiveHour?.pct)} · 7d ${pct(usage.sevenDay?.pct)}`);
  }
  return parts.filter(Boolean).join(' · ');
}

export function deactivate(): void {}
