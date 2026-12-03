// Well-known mail providers, so a mailbox is set up by picking one instead of
// typing four server fields and two ports. The list is the servers the providers
// publish themselves: IMAP over TLS on 993, submission with TLS on 465 where the
// provider says so and STARTTLS on 587 otherwise. A provider whose sign-in needs
// an app password carries the same hint the discovery table gives, so the card's
// sign-in note matches whichever way the person got here.
import type { EmailSecurity } from "../../shared/email";

export type EmailProviderRegion = "china" | "europe" | "us" | "other";

/** One provider's incoming and outgoing servers. */
export interface EmailProviderPreset {
  /** Stable id, also the React key. */
  id: string;
  /** Name as the provider writes it. */
  name: string;
  region: EmailProviderRegion;
  /** Addresses this provider serves, for matching a typed address. */
  domains: readonly string[];
  imapHost: string;
  imapPort: number;
  smtpHost: string;
  smtpPort: number;
  smtpSecurity: EmailSecurity;
  /** Which name signs in when it isn't the whole address. */
  username?: "address" | "localpart";
  /** Which password signs in: an app password from the account's security settings, or a separate one from the
   * provider's client settings, when the mailbox's own isn't what a mail client uses. */
  password?: "app-password" | "client-password";
  /** A note key shown beside the name, such as an app password's page. */
  noteKey?: "email.providerNoteAppPassword" | "email.providerNoteBridge" | "email.providerNoteClientAccess" | "email.providerNoteModernAuth";
  /** The mail site to open, for enabling client access or creating the password a client needs. */
  setupUrl?: string;
}

const TLS = 993, SUBMISSION_STARTTLS = 587, SMTPS = 465;

/** Every provider the picker offers, in the order it shows them. */
export const EMAIL_PROVIDER_PRESETS: readonly EmailProviderPreset[] = [
  // China
  { id: "qq", name: "QQ 邮箱 / Foxmail", region: "china", domains: ["qq.com", "foxmail.com", "vip.qq.com"],
    imapHost: "imap.qq.com", imapPort: TLS, smtpHost: "smtp.qq.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address", noteKey: "email.providerNoteAppPassword" },
  { id: "huawei", name: "华为邮箱", region: "china", domains: ["huawei.com", "petalmail.com"],
    imapHost: "imap.huawei.com", imapPort: TLS, smtpHost: "smtp.huawei.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address" },
  { id: "exmail", name: "腾讯企业邮", region: "china", domains: ["exmail.qq.com"],
    imapHost: "imap.exmail.qq.com", imapPort: TLS, smtpHost: "smtp.exmail.qq.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address" },
  { id: "163", name: "网易 163 邮箱", region: "china", domains: ["163.com"],
    imapHost: "imap.163.com", imapPort: TLS, smtpHost: "smtp.163.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address", noteKey: "email.providerNoteAppPassword" },
  { id: "126", name: "网易 126 邮箱", region: "china", domains: ["126.com"],
    imapHost: "imap.126.com", imapPort: TLS, smtpHost: "smtp.126.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address", noteKey: "email.providerNoteAppPassword" },
  { id: "yeah", name: "网易 yeah.net", region: "china", domains: ["yeah.net"],
    imapHost: "imap.yeah.net", imapPort: TLS, smtpHost: "smtp.yeah.net", smtpPort: SMTPS, smtpSecurity: "tls", username: "address", noteKey: "email.providerNoteAppPassword" },
  { id: "qiye163", name: "网易免费企业邮", region: "china", domains: ["qiye.163.com"],
    imapHost: "imap.qiye.163.com", imapPort: TLS, smtpHost: "smtp.qiye.163.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address" },
  { id: "aliyun", name: "阿里邮箱", region: "china", domains: ["aliyun.com", "aliyun.cn"],
    imapHost: "imap.aliyun.com", imapPort: TLS, smtpHost: "smtp.aliyun.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address" },
  { id: "sina", name: "新浪邮箱", region: "china", domains: ["sina.com", "sina.cn", "vip.sina.com"],
    imapHost: "imap.sina.com", imapPort: TLS, smtpHost: "smtp.sina.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address" },
  { id: "139", name: "中国移动 139 邮箱", region: "china", domains: ["139.com"],
    imapHost: "imap.139.com", imapPort: TLS, smtpHost: "smtp.139.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address" },
  { id: "189", name: "中国电信 189 邮箱", region: "china", domains: ["189.cn"],
    imapHost: "imap.189.cn", imapPort: TLS, smtpHost: "smtp.189.cn", smtpPort: SMTPS, smtpSecurity: "tls", username: "address" },
  // Europe
  { id: "gmx", name: "GMX", region: "europe", domains: ["gmx.de", "gmx.net", "gmx.com"],
    imapHost: "imap.gmx.net", imapPort: TLS, smtpHost: "mail.gmx.net", smtpPort: SUBMISSION_STARTTLS, smtpSecurity: "starttls", username: "address", noteKey: "email.providerNoteClientAccess", setupUrl: "https://www.gmx.net" },
  { id: "webde", name: "WEB.DE", region: "europe", domains: ["web.de"],
    imapHost: "imap.web.de", imapPort: TLS, smtpHost: "smtp.web.de", smtpPort: SUBMISSION_STARTTLS, smtpSecurity: "starttls", username: "address", noteKey: "email.providerNoteClientAccess", setupUrl: "https://www.web.de" },
  { id: "tonline", name: "T-Online", region: "europe", domains: ["t-online.de"],
    imapHost: "secureimap.t-online.de", imapPort: TLS, smtpHost: "securesmtp.t-online.de", smtpPort: SUBMISSION_STARTTLS, smtpSecurity: "starttls", username: "address", password: "client-password", noteKey: "email.providerNoteClientAccess", setupUrl: "https://www.t-online.de" },
  { id: "orange", name: "Orange", region: "europe", domains: ["orange.fr", "wanadoo.fr"],
    imapHost: "imap.orange.fr", imapPort: TLS, smtpHost: "smtp.orange.fr", smtpPort: SMTPS, smtpSecurity: "tls", username: "address" },
  { id: "free", name: "Free.fr", region: "europe", domains: ["free.fr"],
    imapHost: "imap.free.fr", imapPort: TLS, smtpHost: "smtp.free.fr", smtpPort: SUBMISSION_STARTTLS, smtpSecurity: "starttls", username: "address" },
  { id: "libero", name: "Libero Mail", region: "europe", domains: ["libero.it", "inwind.it", "iol.it", "blu.it"],
    imapHost: "imapmail.libero.it", imapPort: TLS, smtpHost: "smtp.libero.it", smtpPort: SMTPS, smtpSecurity: "tls", username: "address" },
  { id: "ionos", name: "IONOS (1&1)", region: "europe", domains: ["ionos.de", "ionos.com", "1und1.de"],
    imapHost: "imap.ionos.de", imapPort: TLS, smtpHost: "smtp.ionos.de", smtpPort: SUBMISSION_STARTTLS, smtpSecurity: "starttls", username: "address" },
  { id: "strato", name: "STRATO", region: "europe", domains: ["strato.de"],
    imapHost: "imap.strato.de", imapPort: TLS, smtpHost: "smtp.strato.de", smtpPort: SMTPS, smtpSecurity: "tls" },
  { id: "mailboxorg", name: "mailbox.org", region: "europe", domains: ["mailbox.org"],
    imapHost: "imap.mailbox.org", imapPort: TLS, smtpHost: "smtp.mailbox.org", smtpPort: SMTPS, smtpSecurity: "tls", username: "address" },
  { id: "posteo", name: "Posteo", region: "europe", domains: ["posteo.de", "posteo.net"],
    imapHost: "posteo.de", imapPort: TLS, smtpHost: "posteo.de", smtpPort: SMTPS, smtpSecurity: "tls" },
  { id: "proton", name: "Proton Mail Bridge", region: "europe", domains: ["proton.me", "protonmail.com", "pm.me"],
    imapHost: "127.0.0.1", imapPort: 1143, smtpHost: "127.0.0.1", smtpPort: 1025, smtpSecurity: "starttls", noteKey: "email.providerNoteBridge" },
  { id: "yandex", name: "Yandex Mail", region: "europe", domains: ["yandex.ru", "yandex.com", "ya.ru"],
    imapHost: "imap.yandex.com", imapPort: TLS, smtpHost: "smtp.yandex.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address", password: "app-password", noteKey: "email.providerNoteAppPassword", setupUrl: "https://id.yandex.com/security/app-passwords" },
  { id: "mailru", name: "Mail.ru / VK Mail", region: "europe", domains: ["mail.ru", "bk.ru", "inbox.ru", "list.ru", "internet.ru"],
    imapHost: "imap.mail.ru", imapPort: TLS, smtpHost: "smtp.mail.ru", smtpPort: SMTPS, smtpSecurity: "tls", username: "address", password: "app-password", noteKey: "email.providerNoteAppPassword", setupUrl: "https://id.vk.com" },
  { id: "rambler", name: "Rambler Mail", region: "europe", domains: ["rambler.ru", "lenta.ru", "ro.ru", "autorambler.ru"],
    imapHost: "imap.rambler.ru", imapPort: TLS, smtpHost: "smtp.rambler.ru", smtpPort: SMTPS, smtpSecurity: "tls", username: "address", noteKey: "email.providerNoteClientAccess", setupUrl: "https://mail.rambler.ru" },
  { id: "seznam", name: "Seznam Email", region: "europe", domains: ["seznam.cz", "email.cz"],
    imapHost: "imap.seznam.cz", imapPort: TLS, smtpHost: "smtp.seznam.cz", smtpPort: SMTPS, smtpSecurity: "tls" },
  { id: "fastmail", name: "Fastmail", region: "europe", domains: ["fastmail.com", "fastmail.fm"],
    imapHost: "imap.fastmail.com", imapPort: TLS, smtpHost: "smtp.fastmail.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address", password: "app-password", noteKey: "email.providerNoteAppPassword", setupUrl: "https://app.fastmail.com/settings/security/apppasswords" },
  { id: "zoho", name: "Zoho Mail", region: "europe", domains: ["zoho.com", "zohomail.com"],
    imapHost: "imap.zoho.com", imapPort: TLS, smtpHost: "smtp.zoho.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address" },
  // United States
  { id: "gmail", name: "Gmail", region: "us", domains: ["gmail.com", "googlemail.com"],
    imapHost: "imap.gmail.com", imapPort: TLS, smtpHost: "smtp.gmail.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address", password: "app-password", noteKey: "email.providerNoteAppPassword", setupUrl: "https://myaccount.google.com/apppasswords" },
  { id: "ms365", name: "Microsoft 365", region: "us", domains: [],
    imapHost: "outlook.office365.com", imapPort: TLS, smtpHost: "smtp.office365.com", smtpPort: SUBMISSION_STARTTLS, smtpSecurity: "starttls", username: "address", noteKey: "email.providerNoteModernAuth" },
  { id: "outlook", name: "Outlook.com", region: "us", domains: ["outlook.com", "hotmail.com", "live.com", "msn.com"],
    imapHost: "outlook.office365.com", imapPort: TLS, smtpHost: "smtp-mail.outlook.com", smtpPort: SUBMISSION_STARTTLS, smtpSecurity: "starttls", username: "address", noteKey: "email.providerNoteModernAuth", setupUrl: "https://account.microsoft.com" },
  { id: "icloud", name: "iCloud Mail", region: "us", domains: ["icloud.com", "me.com", "mac.com"],
    imapHost: "imap.mail.me.com", imapPort: TLS, smtpHost: "smtp.mail.me.com", smtpPort: SUBMISSION_STARTTLS, smtpSecurity: "starttls", username: "localpart", password: "app-password", noteKey: "email.providerNoteAppPassword", setupUrl: "https://account.apple.com/account/manage" },
  { id: "yahoo", name: "Yahoo Mail", region: "us", domains: ["yahoo.com", "ymail.com", "yahoo.co.uk", "yahoo.de", "yahoo.fr", "yahoo.ca", "yahoo.com.au", "yahoo.co.jp"],
    imapHost: "imap.mail.yahoo.com", imapPort: TLS, smtpHost: "smtp.mail.yahoo.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address", password: "app-password", noteKey: "email.providerNoteAppPassword", setupUrl: "https://login.yahoo.com/account/security" },
  { id: "aol", name: "AOL Mail", region: "us", domains: ["aol.com"],
    imapHost: "imap.aol.com", imapPort: TLS, smtpHost: "smtp.aol.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address", password: "app-password", noteKey: "email.providerNoteAppPassword", setupUrl: "https://login.aol.com/account/security" },
  // Elsewhere
  { id: "naver", name: "Naver Mail", region: "other", domains: ["naver.com"],
    imapHost: "imap.naver.com", imapPort: TLS, smtpHost: "smtp.naver.com", smtpPort: SUBMISSION_STARTTLS, smtpSecurity: "starttls", username: "localpart" },
  { id: "daum", name: "Daum Mail", region: "other", domains: ["daum.net", "hanmail.net"],
    imapHost: "imap.daum.net", imapPort: TLS, smtpHost: "smtp.daum.net", smtpPort: SMTPS, smtpSecurity: "tls", username: "address" },
  { id: "rediff", name: "Rediffmail", region: "other", domains: ["rediffmail.com", "rediff.com"],
    imapHost: "imap.rediffmail.com", imapPort: TLS, smtpHost: "smtp.rediffmail.com", smtpPort: SMTPS, smtpSecurity: "tls" },
  { id: "qqen", name: "QQ Mail (international)", region: "other", domains: [],
    imapHost: "imap.qq.com", imapPort: TLS, smtpHost: "smtp.qq.com", smtpPort: SMTPS, smtpSecurity: "tls", username: "address", password: "app-password", noteKey: "email.providerNoteAppPassword", setupUrl: "https://mail.qq.com" },
  { id: "uol", name: "UOL Mail", region: "other", domains: ["uol.com.br", "bol.com.br"],
    imapHost: "imaps.bol.com.br", imapPort: TLS, smtpHost: "smtps.bol.com.br", smtpPort: SMTPS, smtpSecurity: "tls", username: "address" },
  { id: "ukrnet", name: "Ukr.net", region: "other", domains: ["ukr.net"],
    imapHost: "imap.ukr.net", imapPort: TLS, smtpHost: "smtp.ukr.net", smtpPort: SMTPS, smtpSecurity: "tls", username: "address", password: "app-password", noteKey: "email.providerNoteAppPassword", setupUrl: "https://mail.ukr.net" },
];

/** The regions the picker groups providers by, in display order. */
export const EMAIL_PROVIDER_REGIONS: ReadonlyArray<{ id: EmailProviderRegion; labelKey: `email.providerRegion.${EmailProviderRegion}` }> = [
  { id: "china", labelKey: "email.providerRegion.china" },
  { id: "europe", labelKey: "email.providerRegion.europe" },
  { id: "us", labelKey: "email.providerRegion.us" },
  { id: "other", labelKey: "email.providerRegion.other" },
];

/**
 * The provider whose servers serve an address, from its domain.
 * @param address - the mailbox address, possibly empty or incomplete.
 * @returns the matching preset; a Yahoo account on another country's domain is known by its servers, not its domain;
 *   undefined when none serves that domain.
 */
export function presetForAddress(address: string): EmailProviderPreset | undefined {
  const domain = address.trim().toLowerCase().split("@").at(-1) ?? "";
  if (!domain) return undefined;
  return emailProviderForDomain(domain);
}

/**
 * The provider serving a domain, as typed or chosen: its own domains first, then the family of addresses it carries
 * (`yahoo.com.tr` is Yahoo's, `orange` is the French operator's).
 * @param domain - the part of an address after the @, in any case.
 * @returns the matching preset, or undefined.
 */
export function emailProviderForDomain(domain: string): EmailProviderPreset | undefined {
  const wanted = domain.trim().toLowerCase();
  if (!wanted) return undefined;
  const own = EMAIL_PROVIDER_PRESETS.find((preset) => preset.domains.includes(wanted));
  if (own) return own;
  const family: ReadonlyArray<[RegExp, string]> = [
    [/^yahoo\.[a-z.]{2,}$/u, "yahoo"],
    [/^orange\.[a-z.]{2,}$/u, "orange"],
    [/^rambler\.[a-z.]{2,}$/u, "rambler"],
  ];
  const found = family.find(([pattern]) => pattern.test(wanted))?.[1];
  return found ? EMAIL_PROVIDER_PRESETS.find((preset) => preset.id === found) : undefined;
}

/**
 * The server fields one preset fills in: its servers and ports, the security they take, and the name and password a
 * client signs in with once the address is on that provider's own domains.
 * @param preset - the chosen provider.
 * @param address - the mailbox address.
 * @returns the fields the connect form carries.
 */
export function serverFieldsFor(preset: EmailProviderPreset, address = ""): {
  imapHost: string;
  imapPort: number;
  smtpHost: string;
  smtpPort: number;
  smtpSecurity: EmailSecurity;
  username?: string;
  passwordKind?: "app-password" | "client-password";
} {
  const mailbox = address.trim();
  const ours = emailProviderForDomain(mailbox.split("@").at(-1) ?? "")?.id === preset.id;
  return {
    imapHost: preset.imapHost,
    imapPort: preset.imapPort,
    smtpHost: preset.smtpHost,
    smtpPort: preset.smtpPort,
    smtpSecurity: preset.smtpSecurity,
    ...(preset.username === "address" && mailbox && ours ? { username: mailbox } : {}),
    ...(preset.username === "localpart" && mailbox.includes("@") && ours ? { username: mailbox.split("@")[0] } : {}),
    ...(preset.password && ours ? { passwordKind: preset.password } : {}),
  };
}
