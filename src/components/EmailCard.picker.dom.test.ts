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

/** Types into the address field the way a person does, one whole value at a time. */
async function typeAddress(address: string): Promise<void> {
  const field = container.querySelector<HTMLInputElement>('input[type="email"]')!;
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    setter.call(field, address);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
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
  it("fills the incoming and outgoing servers, their ports and the username when a provider is picked", async () => {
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
    expect(container.querySelector("[data-email-provider-chosen]")?.getAttribute("data-email-provider-chosen")).toBe("qq");
    expect(container.textContent, "the servers are already filled in, so nothing is asked for").toContain("Change provider");
  });

  it("fills the username from the address once it is typed after the provider is picked", async () => {
    await act(async () => { button("Choose a mail provider")!.click(); });
    await act(async () => { button("网易 163 邮箱")!.click(); });
    const address = container.querySelector<HTMLInputElement>('input[type="email"]')!;
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      setter.call(address, "me@163.com");
      address.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const username = container.querySelector<HTMLInputElement>('input[aria-label="User name, if it isn\'t your address"]')!;
    expect(username.value).toBe("me@163.com");
  });

  it("goes back to the list from Change provider, and drops what was typed there", async () => {
    await act(async () => { button("Choose a mail provider")!.click(); });
    await act(async () => { button("Gmail")!.click(); });
    const change = [...container.querySelectorAll("button")].find((element) => element.textContent?.trim() === "Change provider");
    expect(change).toBeDefined();
    await act(async () => { change!.click(); });
    expect(container.querySelector('input[type="search"]')).not.toBeNull();
    expect(container.querySelector("[data-email-provider-chosen]")).toBeNull();
  });

  it("opens the fields for the person's own mail server, with nothing filled in", async () => {
    await act(async () => { button("Enter the mail server yourself")!.click(); });
    const fields = [...container.querySelectorAll<HTMLInputElement>("[data-email-server-fields] input")].map((input) => input.value);
    expect(fields.length).toBeGreaterThan(0);
    expect(fields.every((value) => value === "")).toBe(true);
    expect(container.querySelector("[data-email-provider-chosen]")).toBeNull();
  });

  it("recognises the provider from the address alone, and fills its servers, username and password kind", async () => {
    await typeAddress("me@outlook.com");
    expect(container.querySelector("[data-email-provider-chosen]")?.getAttribute("data-email-provider-chosen")).toBe("outlook");
    const fields = [...container.querySelectorAll<HTMLInputElement>("[data-email-server-fields] input")].map((input) => [input.getAttribute("aria-label"), input.value]);
    expect(fields).toContainEqual(["Outgoing mail server (SMTP)", "smtp-mail.outlook.com"]);
    expect(fields).toContainEqual(["User name, if it isn't your address", "me@outlook.com"]);
    expect(container.querySelector('input[type="password"]')?.getAttribute("placeholder")).toBe("Mailbox password");
  });

  it("asks for an app password when the provider only accepts one", async () => {
    await typeAddress("me@gmail.com");
    expect(container.querySelector('input[type="password"]')?.getAttribute("placeholder")).toBe("App password, not your sign-in password");
    expect(container.textContent).toContain("Gmail needs an app password here");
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
