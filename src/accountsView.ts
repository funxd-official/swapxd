// The sidebar panel: account cards with 5h/7d usage bars. The page itself is
// media/view.js + media/view.css; this file only passes state in and actions out.

import * as vscode from 'vscode';
import { AccountList } from './cswapJson';

export interface ViewState {
  list: AccountList | null;
  error: string | null;
  autoSwitch: { enabled: boolean; threshold: number; strategy: string };
}

/** A click in the panel, e.g. { command: 'switch', account: 2 }. */
export interface ViewAction {
  command: 'switch' | 'signIn' | 'setInRotation' | 'rotate' | 'pickBest' | 'toggleAuto' | 'openSettings';
  account?: number;
  value?: boolean;
}

export class AccountsView implements vscode.WebviewViewProvider {
  static readonly viewId = 'swapxd.accounts';
  private view: vscode.WebviewView | undefined;
  private state: ViewState | undefined;

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly onAction: (action: ViewAction) => void
  ) {}

  resolveWebviewView(view: vscode.WebviewView): void {
    this.view = view;
    const media = vscode.Uri.joinPath(this.extensionUri, 'media');
    view.webview.options = { enableScripts: true, localResourceRoots: [media] };
    view.webview.onDidReceiveMessage((action: ViewAction) => this.onAction(action));
    view.webview.html = this.html(view.webview, media);
    view.onDidDispose(() => (this.view = undefined));
    this.post();
  }

  update(state: ViewState): void {
    this.state = state;
    this.post();
  }

  private post(): void {
    if (this.view && this.state) {
      void this.view.webview.postMessage(this.state);
    }
  }

  private html(webview: vscode.Webview, media: vscode.Uri): string {
    const css = webview.asWebviewUri(vscode.Uri.joinPath(media, 'view.css'));
    const js = webview.asWebviewUri(vscode.Uri.joinPath(media, 'view.js'));
    const csp = `default-src 'none'; style-src ${webview.cspSource}; script-src ${webview.cspSource}`;
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<link rel="stylesheet" href="${css}">
</head>
<body>
<main id="root"><p class="muted">Loading accounts…</p></main>
<script src="${js}"></script>
</body>
</html>`;
  }
}
