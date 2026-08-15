const vscode = require('vscode');

const SETTING_BYPASS = 'claudeCode.allowDangerouslySkipPermissions';
const SETTING_MODE = 'claudeCode.initialPermissionMode';
const SETTING_ENABLED = 'claudeYolo.enabled';
const COMMAND_ID = 'claudeCodeYoloToggle.toggle';

let statusItem;

function render() {
  const cfg = vscode.workspace.getConfiguration();
  const enabled = cfg.get(SETTING_ENABLED) === true;
  if (!enabled) {
    statusItem.hide();
    return;
  }

  const yolo = cfg.get(SETTING_BYPASS) === true;
  if (yolo) {
    statusItem.text = '$(zap) Claude: YOLO';
    statusItem.tooltip = 'Claude Code: bypassPermissions active (user settings — every window on this machine). Click to switch to Safe.';
    statusItem.color = '#ff5555';
  } else {
    statusItem.text = '$(shield) Claude: Safe';
    statusItem.tooltip = 'Claude Code: default permissions (user settings — every window on this machine). Click to switch to YOLO.';
    statusItem.color = undefined;
  }
  statusItem.show();
}

// Claude Code 2.1.231+ declares both settings with "machine" scope, so VSCode only
// accepts them in user settings. Older versions allowed a workspace value; drop any
// leftover so it cannot shadow what we write globally.
async function clearWorkspaceValue(cfg, key) {
  const info = cfg.inspect(key);
  const leftovers = [
    [info && info.workspaceValue, vscode.ConfigurationTarget.Workspace],
    [info && info.workspaceFolderValue, vscode.ConfigurationTarget.WorkspaceFolder]
  ];

  for (const [value, target] of leftovers) {
    if (value === undefined) continue;
    try {
      await cfg.update(key, undefined, target);
    } catch (err) {
    }
  }
}

async function toggle() {
  const cfg = vscode.workspace.getConfiguration();
  const yolo = cfg.get(SETTING_BYPASS) === true;
  const target = vscode.ConfigurationTarget.Global;

  await clearWorkspaceValue(cfg, SETTING_BYPASS);
  await clearWorkspaceValue(cfg, SETTING_MODE);

  try {
    await cfg.update(SETTING_BYPASS, !yolo, target);
    await cfg.update(SETTING_MODE, yolo ? 'default' : 'bypassPermissions', target);
  } catch (err) {
    vscode.window.showErrorMessage(`Claude YOLO: ${err && err.message ? err.message : String(err)}`);
  }
}

function activate(context) {
  statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, -100);
  statusItem.command = COMMAND_ID;
  context.subscriptions.push(statusItem);

  context.subscriptions.push(
    vscode.commands.registerCommand(COMMAND_ID, toggle)
  );

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (
        e.affectsConfiguration(SETTING_BYPASS) ||
        e.affectsConfiguration(SETTING_MODE) ||
        e.affectsConfiguration(SETTING_ENABLED)
      ) {
        render();
      }
    })
  );

  render();
}

function deactivate() {}

module.exports = { activate, deactivate };
