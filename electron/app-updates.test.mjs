import { EventEmitter } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { APP_UPDATES_ENABLED } from "./app-updates.mjs";

const fixture = vi.hoisted(() => ({ autoUpdater: null, handlers: new Map(), home: "", appListeners: new Map() }));

vi.mock("electron", () => ({
  app: {
    isPackaged: true,
    getPath: () => fixture.home,
    getVersion: () => "1.0.0",
    hide: vi.fn(),
    on: (event, listener) => fixture.appListeners.set(event, listener),
  },
  powerMonitor: { on: () => {}, isOnBatteryPower: () => false },
  powerSaveBlocker: { start: vi.fn(() => 1), stop: vi.fn() },
  clipboard: { writeText: vi.fn() },
  ipcMain: { handle: (name, handler) => fixture.handlers.set(name, handler) },
}));
vi.mock("node:module", () => ({
  createRequire: () => () => ({ autoUpdater: fixture.autoUpdater }),
}));
vi.mock("./terminal-launch.mjs", () => ({ openBlankTerminal: vi.fn(async () => true) }));

const settle = async () => {
  for (let index = 0; index < 10; index += 1) await Promise.resolve();
};

beforeEach(() => {
  fixture.home = mkdtempSync(join(tmpdir(), "omb-app-updates-home-"));
  // The packaged layout the upstream updater acts on: an app-update feed and the vendored electron-updater.
  writeFileSync(join(fixture.home, "app-update.yml"), "provider: github\n");
  process.resourcesPath = fixture.home;
  fixture.handlers.clear();
  const autoUpdater = new EventEmitter();
  autoUpdater.checkForUpdates = vi.fn(async () => {
    autoUpdater.emit("update-available", { version: "9.9.9" });
    return { isUpdateAvailable: true };
  });
  autoUpdater.downloadUpdate = vi.fn(async () => []);
  autoUpdater.quitAndInstall = vi.fn();
  fixture.autoUpdater = autoUpdater;
  vi.useFakeTimers();
});

const releasedResources = process.resourcesPath;
afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  rmSync(fixture.home, { recursive: true, force: true });
  if (releasedResources !== undefined) process.resourcesPath = releasedResources;
});

it("ships with the app's own update service off", () => {
  expect(APP_UPDATES_ENABLED).toBe(false);
});

it("never checks, downloads, installs or opens a terminal for an update", async () => {
  vi.resetModules();
  const updater = await import("./updater.mjs");
  const { openBlankTerminal } = await import("./terminal-launch.mjs");
  updater.registerUpdaterIpc({ pageAllowed: () => true });
  updater.startUpdater();

  await vi.advanceTimersByTimeAsync(3 * 60 * 60 * 1000);
  await fixture.handlers.get("update:check")({});
  await settle();

  expect(fixture.autoUpdater.checkForUpdates).not.toHaveBeenCalled();
  expect(fixture.autoUpdater.downloadUpdate).not.toHaveBeenCalled();
  expect(fixture.autoUpdater.quitAndInstall).not.toHaveBeenCalled();
  expect(openBlankTerminal).not.toHaveBeenCalled();
  expect(fixture.autoUpdater.autoInstallOnAppQuit).toBeUndefined();
});

it("reports the disabled state and answers update requests without touching the feed", async () => {
  vi.resetModules();
  const updater = await import("./updater.mjs");
  updater.registerUpdaterIpc({ pageAllowed: () => true });
  updater.startUpdater();

  expect(await fixture.handlers.get("update:get-state")({})).toMatchObject({ status: "idle", disabled: true });
  expect(updater.appUpdater().state()).toBeNull();
  expect(updater.unattendedUpdates()).toBe("none");
  expect(await updater.updateForServerPage(async () => true, "https://example.test")).toBe("unavailable");
  await fixture.handlers.get("update:install")({});
  expect(fixture.autoUpdater.downloadUpdate).not.toHaveBeenCalled();
  expect(fixture.autoUpdater.checkForUpdates).not.toHaveBeenCalled();
});
