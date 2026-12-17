import { execFile } from "node:child_process";

function launch(executable, args, options, run = execFile) {
  return new Promise((resolve) => {
    let child;
    try {
      child = run(executable, args, options);
    } catch {
      resolve(false);
      return;
    }

    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      if (ok) child.unref?.();
      resolve(ok);
    };
    child.once("spawn", () => finish(true));
    child.once("error", () => finish(false));
  });
}

/** Installer text is deliberately not accepted, so renderer-controlled input never becomes a process argument. */
export async function openBlankTerminal(platform = process.platform, run = execFile) {
  if (platform === "darwin") {
    return launch(
      "osascript",
      ["-e", 'tell application "Terminal" to activate'],
      undefined,
      run,
    );
  }
  if (platform === "win32") {
    // A shell started straight from this windowless app inherits its piped stdin, reads that pipe as input and never
    // draws a prompt. Windows Terminal opens the shell in its own tab on a pseudo console; `start` does the same with
    // a console of its own where Windows Terminal is not installed.
    if (await launch("wt.exe", ["new-tab", "powershell.exe"], { windowsHide: true }, run)) return true;
    return launch("cmd.exe", ["/d", "/c", "start", "", "powershell.exe"], undefined, run);
  }
  if (platform === "linux") {
    for (const terminal of ["x-terminal-emulator", "gnome-terminal", "konsole", "xterm"]) {
      if (await launch(terminal, [], undefined, run)) return true;
    }
  }
  return false;
}
