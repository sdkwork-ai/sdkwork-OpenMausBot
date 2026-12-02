import { describe, expect, it } from "vitest";
import { EMAIL_PROVIDER_PRESETS, EMAIL_PROVIDER_REGIONS, presetForAddress, serverFieldsFor } from "./email-providers";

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
      expect(preset.domains.length).toBeGreaterThan(0);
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
  });
});
