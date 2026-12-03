import { describe, expect, it } from "vitest";
import { EMAIL_PROVIDER_PRESETS, EMAIL_PROVIDER_REGIONS, emailProviderForDomain, presetForAddress, serverFieldsFor } from "./email-providers";

const HOST = /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?)+$/u;

describe("the mail provider presets", () => {
  it("names every provider once, with a host, a port and a region", () => {
    const ids = EMAIL_PROVIDER_PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(ids.length);
    const regions = new Set(EMAIL_PROVIDER_REGIONS.map((region) => region.id));
    for (const preset of EMAIL_PROVIDER_PRESETS) {
      expect(preset.name).not.toBe("");
      expect(regions.has(preset.region)).toBe(true);
      expect(preset.imapHost).toMatch(HOST);
      expect(preset.smtpHost).toMatch(HOST);
      for (const port of [preset.imapPort, preset.smtpPort]) {
        expect(Number.isInteger(port) && port >= 1 && port <= 65535).toBe(true);
      }
      // Only a mail service without free addresses of its own (Microsoft 365, Proton behind the Bridge) has none.
      const anyDomain = preset.domains.length > 0;
      expect(anyDomain || ["ms365", "proton", "qqen"].includes(preset.id), `${preset.id} names the addresses it serves`).toBe(true);
    }
  });

  it("serves every region the picker groups by, and China, Europe and the United States among them", () => {
    const covered = new Set(EMAIL_PROVIDER_PRESETS.map((preset) => preset.region));
    expect([...covered].sort()).toEqual(EMAIL_PROVIDER_REGIONS.map((region) => region.id).sort());
    for (const region of ["china", "europe", "us"] as const) expect(covered.has(region)).toBe(true);
  });

  it("does not claim one domain for two providers", () => {
    const claimed = new Map<string, string>();
    for (const preset of EMAIL_PROVIDER_PRESETS) {
      for (const domain of preset.domains) {
        expect(claimed.get(domain) ?? preset.id).toBe(preset.id);
        claimed.set(domain, preset.id);
      }
    }
  });

  it("finds a provider from an address, whatever its case or surroundings", () => {
    expect(presetForAddress("  Someone@QQ.com ")?.id).toBe("qq");
    expect(presetForAddress("a@163.com")?.id).toBe("163");
    expect(presetForAddress("a@web.de")?.id).toBe("webde");
    expect(presetForAddress("a@yahoo.co.uk")?.id).toBe("yahoo");
    expect(presetForAddress("a@naver.com")?.id).toBe("naver");
    expect(presetForAddress("a@example.test")).toBeUndefined();
    expect(presetForAddress("")).toBeUndefined();
  });

  it("fills the servers one provider publishes", () => {
    const qq = EMAIL_PROVIDER_PRESETS.find((preset) => preset.id === "qq")!;
    expect(serverFieldsFor(qq)).toEqual({
      imapHost: "imap.qq.com", imapPort: 993, smtpHost: "smtp.qq.com", smtpPort: 465, smtpSecurity: "tls",
    });
    expect(serverFieldsFor(qq, " someone@qq.com ").username).toBe("someone@qq.com");
    expect(serverFieldsFor(qq, "").username, "no address yet, so nothing to fill in").toBeUndefined();
    expect(serverFieldsFor(qq, "someone@example.test").username, "another domain's mailbox is not this provider's name").toBeUndefined();
  });

  it("offers the well-known mailboxes people in China use, each on its published servers", () => {
    for (const [id, imapHost, smtpHost] of [["huawei", "imap.huawei.com", "smtp.huawei.com"], ["qiye163", "imap.qiye.163.com", "smtp.qiye.163.com"], ["exmail", "imap.exmail.qq.com", "smtp.exmail.qq.com"]]) {
      expect(EMAIL_PROVIDER_PRESETS.find((preset) => preset.id === id)).toMatchObject({ imapHost, smtpHost, imapPort: 993, smtpPort: 465 });
    }
    expect(presetForAddress("me@petalmail.com")?.id).toBe("huawei");
  });

  it("offers the world's mail services, each on the servers it publishes", () => {
    for (const [id, imapHost, imapPort, smtpHost, smtpPort, security] of [
      ["gmail", "imap.gmail.com", 993, "smtp.gmail.com", 465, "tls"],
      ["outlook", "outlook.office365.com", 993, "smtp-mail.outlook.com", 587, "starttls"],
      ["ms365", "outlook.office365.com", 993, "smtp.office365.com", 587, "starttls"],
      ["icloud", "imap.mail.me.com", 993, "smtp.mail.me.com", 587, "starttls"],
      ["yahoo", "imap.mail.yahoo.com", 993, "smtp.mail.yahoo.com", 465, "tls"],
      ["libero", "imapmail.libero.it", 993, "smtp.libero.it", 465, "tls"],
      ["orange", "imap.orange.fr", 993, "smtp.orange.fr", 465, "tls"],
      ["rambler", "imap.rambler.ru", 993, "smtp.rambler.ru", 465, "tls"],
      ["mailru", "imap.mail.ru", 993, "smtp.mail.ru", 465, "tls"],
    ] as const) {
      expect(EMAIL_PROVIDER_PRESETS.find((preset) => preset.id === id), id).toMatchObject({ imapHost, imapPort, smtpHost, smtpPort, smtpSecurity: security });
    }
  });

  it("knows a provider's other country domains by the family the address belongs to", () => {
    expect(emailProviderForDomain("yahoo.com.tr")?.id).toBe("yahoo");
    expect(emailProviderForDomain("orange")?.id).toBeUndefined();
    expect(emailProviderForDomain("orange.es")?.id).toBe("orange");
    expect(emailProviderForDomain("rambler.ru")?.id).toBe("rambler");
    expect(emailProviderForDomain("example.test")).toBeUndefined();
    expect(presetForAddress("me@outlook.com")?.id).toBe("outlook");
    expect(presetForAddress("me@hotmail.com")?.id).toBe("outlook");
  });

  it("signs in with the name and the password the provider asks for", () => {
    const icloud = EMAIL_PROVIDER_PRESETS.find((preset) => preset.id === "icloud")!;
    expect(serverFieldsFor(icloud, "me@icloud.com").username, "iCloud's name is the part before the @").toBe("me");
    expect(serverFieldsFor(icloud, "me@icloud.com").passwordKind).toBe("app-password");
    const orange = EMAIL_PROVIDER_PRESETS.find((preset) => preset.id === "orange")!;
    expect(serverFieldsFor(orange, "me@orange.fr").passwordKind, "Orange takes the mailbox password itself").toBeUndefined();
    const tonline = EMAIL_PROVIDER_PRESETS.find((preset) => preset.id === "tonline")!;
    expect(serverFieldsFor(tonline, "me@t-online.de").passwordKind).toBe("client-password");
  });
});
