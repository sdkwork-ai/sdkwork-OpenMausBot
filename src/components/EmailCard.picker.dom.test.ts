// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "@/lib/i18n";

vi.mock("@/state/store", async (original) => ({
  ...await original<typeof import("@/state/store")>(),
  api: async () => ({ state: "signed-out" }),
}));

import { EmailConnectForm } from "./EmailCard";

let container: HTMLDivElement;
let root: Root;

/** The first button whose text starts with `label` (a row may trail its note). */
function button(label: string): HTMLButtonElement | undefined {
  return [...container.querySelectorAll("button")].find((element) => element.textContent?.trim().startsWith(label));
}

beforeEach(async () => {
  setLocale("en");
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => { root.render(createElement(EmailConnectForm, { submit: async () => null })); });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("choosing a mail provider", () => {
  it("fills the incoming and outgoing servers when a provider is picked", async () => {
    const open = button("Choose a mail provider");
    expect(open).toBeDefined();
    await act(async () => { open!.click(); });

    const qq = button("QQ 邮箱 / Foxmail");
    expect(qq).toBeDefined();
    await act(async () => { qq!.click(); });

    const fields = [...container.querySelectorAll("input")].map((input) => input.value);
    expect(fields).toContain("imap.qq.com");
    expect(fields).toContain("993");
    expect(fields).toContain("smtp.qq.com");
    expect(fields).toContain("465");
  });

  it("narrows the list as the search narrows", async () => {
    await act(async () => { button("Choose a mail provider")!.click(); });
    const search = container.querySelector<HTMLInputElement>('input[type="search"]')!;
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      setter.call(search, "163");
      search.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(button("网易 163 邮箱")).toBeDefined();
    expect(button("Gmail")).toBeUndefined();
  });
});
