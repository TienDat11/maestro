// scripts/maestro-hook.mjs — handler for `maestro.mjs hook <install|uninstall|status>`.

import { install, uninstall, status } from '../hooks/install.mjs';

function print(o) { process.stdout.write(JSON.stringify(o, null, 2) + '\n'); }

export function hookCmd(args) {
  const sub = args[0];
  switch (sub) {
    case 'install':   print(install());   break;
    case 'uninstall': print(uninstall()); break;
    case 'status':
    default:          print(status());    break;
  }
}