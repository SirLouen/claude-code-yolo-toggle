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
    statusItem.tooltip = 'Claude Code: bypassPermissions active in this workspace. Click to switch to Safe.';
    statusItem.color = '#ff5555';
  } else {
    statusItem.text = '$(shield) Claude: Safe';
    statusItem.tooltip = 'Claude Code: default permissions in this workspace. Click to switch to YOLO.';
    statusItem.color = undefined;
  }
  statusItem.show();
}

async function toggle() {
  const cfg = vscode.workspace.getConfiguration();
  const yolo = cfg.get(SETTING_BYPASS) === true;
  const target = vscode.ConfigurationTarget.Workspace;

  await cfg.update(SETTING_BYPASS, !yolo, target);
  await cfg.update(SETTING_MODE, yolo ? 'default' : 'bypassPermissions', target);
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
