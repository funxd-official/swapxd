// Runs inside the sidebar webview. Receives a ViewState (see src/accountsView.ts)
// and posts a ViewAction for each click.
(function () {
  const vscode = acquireVsCodeApi();
  const root = document.getElementById('root');

  function el(tag, props, children) {
    const node = document.createElement(tag);
    Object.assign(node, props || {});
    for (const child of children || []) {
      if (child) node.append(child);
    }
    return node;
  }

  function button(label, action, className) {
    return el('button', { textContent: label, className: className || '', onclick: () => vscode.postMessage(action) });
  }

  function bar(label, win) {
    const known = win && typeof win.pct === 'number';
    const pct = known ? Math.max(0, Math.min(100, win.pct)) : 0;
    const fill = el('div', { className: 'fill' + (pct >= 90 ? ' full' : pct >= 70 ? ' high' : '') });
    fill.style.width = pct + '%';
    return el('div', { className: 'usage' }, [
      el('span', { className: 'muted', textContent: label }),
      el('div', { className: 'track' }, [fill]),
      el('span', { className: 'pct', textContent: known ? Math.round(pct) + '%' : '?' }),
    ]);
  }

  function card(account) {
    const usage = account.usage || account.lastGoodUsage;
    const expired = account.usageStatus === 'token_expired' || account.usageStatus === 'relogin_required';
    const head = el('div', { className: 'head' }, [
      el('span', { className: 'slot', textContent: String(account.number) }),
      el('div', { className: 'who' }, [
        el('div', { className: 'name', textContent: account.alias || account.email }),
        account.alias ? el('div', { className: 'muted', textContent: account.email }) : null,
      ]),
      account.plan ? el('span', { className: 'plan', textContent: account.plan.label }) : null,
    ]);

    let action;
    if (expired) action = button('Sign in', { command: 'signIn', account: account.number });
    else if (account.active) action = el('span', { className: 'active-mark', textContent: 'Active' });
    else action = button('Switch', { command: 'switch', account: account.number });

    const rotation = el('label', { className: 'muted rotation' }, [
      el('input', {
        type: 'checkbox',
        checked: !account.disabled,
        disabled: expired,
        onchange: (event) =>
          vscode.postMessage({ command: 'setInRotation', account: account.number, value: event.target.checked }),
      }),
      'In rotation',
    ]);

    return el('section', { className: 'card' + (account.active ? ' active' : '') }, [
      head,
      expired ? el('p', { className: 'warn', textContent: 'Login expired' }) : null,
      !expired && usage ? bar('5h', usage.fiveHour) : null,
      !expired && usage ? bar('7d', usage.sevenDay) : null,
      el('div', { className: 'foot' }, [rotation, action]),
    ]);
  }

  function render(state) {
    root.replaceChildren();
    if (state.error) {
      root.append(el('p', { className: 'warn', textContent: state.error }));
    }
    const accounts = state.list ? state.list.accounts : [];
    if (!state.error && accounts.length === 0) {
      root.append(el('p', { className: 'muted', textContent: 'No accounts yet. Add the first one with the + button above.' }));
    }
    for (const account of accounts) {
      root.append(card(account));
    }
    if (accounts.length > 1) {
      root.append(
        el('div', { className: 'row' }, [
          button('Rotate to next', { command: 'rotate' }, 'primary'),
          button('Pick best quota', { command: 'pickBest' }),
        ])
      );
    }
    const auto = state.autoSwitch;
    root.append(
      el('section', { className: 'auto' }, [
        el('label', {}, [
          el('input', { type: 'checkbox', checked: auto.enabled, onchange: () => vscode.postMessage({ command: 'toggleAuto' }) }),
          'Auto-switch',
        ]),
        el('p', {
          className: 'muted',
          textContent: auto.enabled
            ? 'On. Switches away at ' + auto.threshold + '% using the ' + auto.strategy + ' strategy.'
            : 'Off. Accounts change only when you switch.',
        }),
        button('Configure threshold and strategy', { command: 'openSettings' }, 'link'),
      ])
    );
  }

  window.addEventListener('message', (event) => render(event.data));
})();
