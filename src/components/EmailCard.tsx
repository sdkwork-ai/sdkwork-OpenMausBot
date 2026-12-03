import { useCallback, useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { Check, ChevronDown, Loader2, Mail, MoreHorizontal, Plus } from "lucide-react";

import { api } from "@/state/store";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import { EMAIL_PROVIDER_PRESETS, EMAIL_PROVIDER_REGIONS, emailProviderForDomain, serverFieldsFor, type EmailProviderPreset } from "@/lib/email-providers";
import type { EmailConnectAnswer, EmailConnectRequest, EmailServerFields, EmailSignInHint, EmailStatus } from "../../shared/email";
import { EMAIL_FIELD, EMAIL_LINK, EMAIL_PILL, EmailCheckLines, EmailMailbox, EmailSignInNote, OutgoingServerInputs } from "./EmailMailbox";
import { MENU_HEADING, MENU_NOTE, MENU_ROW, MENU_SHEET, SIMPLE_MENU_META } from "./menu-recipe";
import { SidebarPopoverMenu } from "./SidebarPopoverMenu";

export function EmailIcon() {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-[8px] bg-[#2f6f6d] text-white" aria-hidden="true"><Mail size={20} /></span>
  );
}

/** Where a mail server is, for when it can't be found from the address; the outgoing one only behind its own button. */
export function EmailServerInputs({ value, onChange, className = EMAIL_FIELD }: { value: EmailServerFields; onChange: (next: EmailServerFields) => void; className?: string }) {
  const [outgoing, setOutgoing] = useState(Boolean(value.smtpHost));
  const text = (name: "imapHost" | "username", label: string) => (
    <input type="text" autoComplete="off" spellCheck={false} dir="ltr" aria-label={label} placeholder={label} value={value[name] ?? ""} onChange={(event) => onChange({ ...value, [name]: event.target.value })} className={className} />
  );
  return (
    <div data-email-server-fields className="flex flex-col gap-2">
      <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-2">
        {text("imapHost", t("email.incomingServer"))}
        <input type="number" min={1} max={65535} autoComplete="off" dir="ltr" aria-label={t("email.port")} placeholder={t("email.port")} value={value.imapPort ?? ""} onChange={(event) => { const { imapPort: _gone, ...rest } = value; onChange(event.target.value ? { ...rest, imapPort: Number(event.target.value) } : rest); }} className={className} />
        <div className="col-span-2">{text("username", t("email.username"))}</div>
      </div>
      {outgoing ? <OutgoingServerInputs value={value} onChange={onChange} className={className} /> : <button type="button" onClick={() => setOutgoing(true)} className={EMAIL_LINK}>{t("email.outgoing")}</button>}
    </div>
  );
}

/** Why a connect didn't take: in one sentence, with the servers to type when none was found, or a provider's own way in. */
export type EmailConnectRefusal = { error: string; needsServer?: boolean; signIn?: EmailSignInHint };

/** Well-known providers as a searchable list, by name or by the domain of an address; choosing one fills the server
 * fields. */
export function ProviderPicker({ query, onQuery, onPick }: {
  query: string;
  onQuery: (next: string) => void;
  onPick: (preset: EmailProviderPreset) => void;
}) {
  const listId = useId();
  const [active, setActive] = useState(0);
  const needle = query.trim().toLowerCase();
  const matches = EMAIL_PROVIDER_PRESETS.filter((preset) =>
    needle === "" || preset.name.toLowerCase().includes(needle) || preset.domains.some((domain) => domain.includes(needle)));
  const current = Math.min(active, matches.length - 1);
  const pick = (preset: EmailProviderPreset) => { onPick(preset); setActive(0); };
  return (
    <div className={`${MENU_SHEET} absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-y-auto`}>
      <input type="search" autoComplete="off" spellCheck={false} autoFocus aria-label={t("email.searchProvider")} placeholder={t("email.searchProvider")}
        role="combobox" aria-expanded="true" aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={matches.length ? `${listId}-${current}` : undefined}
        value={query} onChange={(event) => { onQuery(event.target.value); setActive(0); }} className={EMAIL_FIELD}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") { event.preventDefault(); if (matches.length) setActive((current + 1) % matches.length); }
          if (event.key === "ArrowUp") { event.preventDefault(); if (matches.length) setActive((current - 1 + matches.length) % matches.length); }
          if (event.key === "Enter" && event.nativeEvent.isComposing === false && matches[current]) { event.preventDefault(); pick(matches[current]); }
          if (event.key === "Escape" || event.key === "Tab") { event.preventDefault(); onQuery(""); }
        }} />
      {/** A popover surface scrolls as a whole: nested in it, the list's own scroll would never take the overflow. */}
      <div id={listId} role="listbox" aria-label={t("email.chooseProvider")} className="flex shrink-0 flex-col">
        {matches.length === 0 && <div className={MENU_NOTE}>{t("email.providerNone")}</div>}
        {EMAIL_PROVIDER_REGIONS.map((region) => {
          const rows = matches.filter((preset) => preset.region === region.id);
          if (rows.length === 0) return null;
          return (
            <div key={region.id} className="flex shrink-0 flex-col">
              <div className={MENU_HEADING}>{t(region.labelKey)}</div>
              {rows.map((preset) => {
                const index = matches.indexOf(preset);
                return (
                  <button key={preset.id} id={`${listId}-${index}`} type="button" role="option" aria-selected={index === current}
                    data-email-provider={preset.id} className={cn(MENU_ROW, index === current && "bg-ink/[0.06]")}
                    onClick={() => pick(preset)} onMouseEnter={() => setActive(index)}>
                    <span className="min-w-0 flex-1 truncate">{preset.name}</span>
                    {preset.noteKey !== undefined && <span className={SIMPLE_MENU_META}>{t(preset.noteKey)}</span>}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** An address that names the provider chosen fills in the username it signs in with, the way picking it did: the whole
 * address, or its part before the @. One the person typed themselves is never replaced. */
function withAddressUsername(server: EmailServerFields, preset: EmailProviderPreset | null, address: string): EmailServerFields {
  if (!preset?.username || server.username?.trim()) return server;
  const mailbox = address.trim();
  if (!mailbox.includes("@") || emailProviderForDomain(mailbox.split("@").at(-1)!)?.id !== preset.id) return server;
  return { ...server, username: preset.username === "address" ? mailbox : mailbox.split("@")[0] };
}

/** The provider's own page for turning client access on, or making the password a mail client uses. */
function SetupNote({ preset, className }: { preset: EmailProviderPreset; className: string }) {
  if (!preset.noteKey) return null;
  const line = preset.noteKey === "email.providerNoteAppPassword" ? t("email.needsAppPassword", { provider: preset.name })
    : preset.setupUrl ? t(`${preset.noteKey}Open` as "email.providerNoteClientAccessOpen" | "email.providerNoteModernAuthOpen", { provider: preset.name })
      : t("email.needsAppPassword", { provider: preset.name });
  return (
    <p className={className}>
      {line}
      {preset.setupUrl && <> <a href={preset.setupUrl} target="_blank" rel="noopener noreferrer" className={EMAIL_LINK}>{t("email.providerOpen")}</a></>}
    </p>
  );
}

/** Which provider the mailbox is on: a well-known one, with its servers filled in, or the person's own mail server. */
function ProviderChoice({ chosen, picking, search, server, busy, onChosen, onPicking, onSearch, onPick, onOwnServer }: {
  chosen: EmailProviderPreset | null;
  picking: boolean;
  /** What is typed in the picker's search while it is open. */
  search: string;
  server: EmailServerFields;
  busy: boolean;
  onChosen: (preset: EmailProviderPreset | null) => void;
  onPicking: (next: boolean) => void;
  onSearch: (next: string) => void;
  onPick: (preset: EmailProviderPreset) => void;
  /** Opens the fields for the person's own mail server. */
  onOwnServer: () => void;
}) {
  const trigger = "flex h-7 w-full items-center gap-1.5 rounded-full border border-hairline/60 bg-inset px-3 text-[13px] leading-5 text-ink disabled:opacity-60 pointer-coarse:h-9";
  if (chosen) {
    return (
      <div data-email-provider-chosen={chosen.id} className="flex flex-nowrap items-center gap-x-3">
        <span className="inline-flex h-7 min-w-0 items-center gap-1.5 rounded-full bg-ink/[0.07] px-3 text-[13px] leading-5 text-ink">
          <Check size={13} strokeWidth={2.5} className="shrink-0 text-success" aria-hidden="true" /><span className="truncate">{chosen.name}</span>
        </span>
        <button type="button" disabled={busy} aria-expanded={false} onClick={() => { onChosen(null); onSearch(""); onPicking(true); }} className="shrink-0 self-center whitespace-nowrap text-[12px] text-ink-secondary underline underline-offset-2 hover:text-ink">{t("email.changeProvider")}</button>
      </div>
    );
  }
  if (!picking) {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="button" disabled={busy} aria-expanded={false} onClick={() => onPicking(true)}
          className={cn(trigger, "shrink-0 justify-between text-start text-ink-secondary hover:text-ink")}>
          <span className="min-w-0 truncate">{t("email.chooseProvider")}</span>
          <ChevronDown size={14} aria-hidden="true" className="shrink-0" />
        </button>
        {!server.imapHost?.trim() && <button type="button" disabled={busy} onClick={onOwnServer} className={cn(EMAIL_LINK, "self-center")}>{t("email.typeServer")}</button>}
      </div>
    );
  }
  return (
    <div className="relative flex flex-col">
      <ProviderPicker query={search} onQuery={onSearch} onPick={onPick} />
    </div>
  );
}

/** Email and password, and Connect: the servers are found from the address. While it checks, "Reading" and "Sending"
 * tick as they pass; `reading` is the incoming server once it took the password. */
export function EmailConnectForm({ initialAddress = "", submit, reading, fieldClassName = EMAIL_FIELD, submitClassName = EMAIL_PILL, submitStyle, footer }: {
  initialAddress?: string;
  /** Connects, or says why not. */
  submit: (request: EmailConnectRequest) => Promise<EmailConnectRefusal | null>;
  reading?: string;
  fieldClassName?: string;
  submitClassName?: string;
  submitStyle?: CSSProperties;
  footer?: ReactNode;
}) {
  const [address, setAddress] = useState(initialAddress);
  const [password, setPassword] = useState("");
  const [server, setServer] = useState<EmailServerFields>({});
  const [chosen, setChosen] = useState<EmailProviderPreset | null>(null);
  /** What the password field asks for: the provider's app password, its password for mail clients, or the mailbox's own. */
  const [passwordKind, setPasswordKind] = useState<"app-password" | "client-password" | undefined>(undefined);
  const [needsServer, setNeedsServer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<EmailConnectRefusal | null>(null);
  const [picking, setPicking] = useState(false);
  const [search, setSearch] = useState("");

  const pick = (preset: EmailProviderPreset) => {
    setChosen(preset);
    const { passwordKind: kind, ...fields } = serverFieldsFor(preset, address);
    setPasswordKind(kind);
    setServer((current) => ({ ...current, ...fields }));
    setSearch("");
    setNeedsServer(true);
    setPicking(false);
  };

  const type = (next: string) => {
    const named = emailProviderForDomain(next.trim().split("@").at(-1) ?? "");
    if (!chosen && named) {
      setChosen(named);
      setNeedsServer(true);
    }
    setAddress(next);
    const found = named && (!chosen || chosen.id === named.id) ? serverFieldsFor(named, next) : null;
    if (found) setPasswordKind(found.passwordKind);
    setServer((current) => {
      const { passwordKind: _kind, ...fields } = found ?? {};
      return withAddressUsername({ ...current, ...fields }, named ?? chosen, next);
    });
  };

  const connect = async () => {
    if (busy || !address.trim() || !password) return;
    setBusy(true);
    setRefusal(null);
    try {
      // A password goes as typed: a mailbox's can begin or end with a space.
      const refused = await submit({ address: address.trim(), password, ...server });
      if (refused) {
        setRefusal(refused);
        if (refused.needsServer) setNeedsServer(true);
      } else setPassword("");
    } finally { setBusy(false); }
  };

  const anyScreenConnecting = busy || Boolean(reading);
  return (
    <form data-email-form className="flex flex-col gap-2" onSubmit={(event) => { event.preventDefault(); void connect(); }}>
      <ProviderChoice chosen={chosen} picking={picking} search={search} server={server} busy={busy}
        onChosen={setChosen} onPicking={setPicking} onSearch={setSearch} onPick={pick} onOwnServer={() => setNeedsServer(true)} />
      <input type="email" autoComplete="off" spellCheck={false} dir="ltr" disabled={busy} aria-label={t("email.address")} placeholder={t("email.address")} value={address} onChange={(event) => type(event.target.value)} className={fieldClassName} />
      <input type="password" autoComplete="new-password" spellCheck={false} dir="ltr" disabled={busy} aria-label={t("email.password")} placeholder={t(passwordKind === "app-password" ? "email.appPassword" : passwordKind === "client-password" ? "email.clientPassword" : "email.password")} value={password} onChange={(event) => setPassword(event.target.value)} className={fieldClassName} />
      {needsServer && <EmailServerInputs value={server} onChange={setServer} className={fieldClassName} />}
      {chosen && <SetupNote preset={chosen} className="text-[12px] leading-[18px] text-ink-secondary" />}
      {anyScreenConnecting && <EmailCheckLines reading={reading ? { state: "done", host: reading } : { state: "waiting" }} sending={{ state: "waiting" }} />}
      {refusal && (refusal.signIn ? <EmailSignInNote hint={refusal.signIn} /> : <p role="alert" className="text-[12px] text-danger">{refusal.error}</p>)}
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={busy || !address.trim() || !password} className={submitClassName} style={submitStyle}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : t("connectors.action.connect")}
        </button>
      </div>
      {footer}
    </form>
  );
}

/** The Email card in Apps: any mailbox on any mail host, connected with an address and a password. */
export function EmailCard({ refreshKey = 0, onConnection }: {
  refreshKey?: number;
  /** true once connected, false otherwise, null until the server has answered */
  onConnection?: (connected: boolean | null) => void;
}) {
  const [status, setStatus] = useState<EmailStatus | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const answer = await api("/api/email") as EmailStatus;
      setStatus(answer);
      setLoadFailed(false);
    } catch { setLoadFailed(true); }
  }, []);
  useEffect(() => { void load(); }, [load, refreshKey]);
  useEffect(() => { onConnection?.(status ? status.state === "connected" : null); }, [status, onConnection]);

  const connect = async (request: EmailConnectRequest): Promise<EmailConnectRefusal | null> => {
    setDone(null);
    try {
      const answer = await api("/api/email/accounts", { method: "POST", body: JSON.stringify(request) }) as EmailConnectAnswer;
      if (!answer.ok) return { error: answer.error, ...(answer.needsServer ? { needsServer: true } : {}), ...(answer.signIn ? { signIn: answer.signIn } : {}) };
      setOpen(false);
      setDone(answer.sending.ok ? t("email.connected", { count: answer.inbox.messages }) : t("email.connectedNoSending", { count: answer.inbox.messages }));
      await load();
      return null;
    } catch (cause) {
      return { error: cause instanceof Error ? cause.message : String(cause) };
    }
  };

  const disconnect = async (mailbox: string) => {
    setDone(null);
    try { setStatus(await api(`/api/email/accounts/${encodeURIComponent(mailbox)}`, { method: "DELETE" }) as EmailStatus); }
    catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
  };

  if (status?.state === "unavailable") return null;
  const accounts = status?.accounts ?? [];
  const connected = accounts.length > 0;
  const description = connected ? accounts.map((account) => account.address).join(", ") : t("email.description");

  return (
    <div data-app-tile="email" data-email-state={status?.state ?? "loading"} className="flex min-w-0 flex-col rounded-xl px-2 py-2 transition-colors hover:bg-raised/40">
      <div className="flex items-center gap-3">
        <EmailIcon />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-[14px] font-semibold leading-5 text-ink">{t("email.title")}</span>
            {connected && <Check size={13} strokeWidth={2.5} className="shrink-0 text-success" aria-label={t("apps.connected")} />}
          </div>
          <p className="truncate text-[13px] leading-[18px] text-ink-secondary" title={description}>{description}</p>
        </div>
        {status === null ? (
          loadFailed
            ? <button type="button" onClick={() => void load()} className={EMAIL_PILL}>{t("connectors.action.retry")}</button>
            : <button type="button" disabled className={EMAIL_PILL} aria-label={t("common.checking")}><Loader2 size={14} className="animate-spin" /></button>
        ) : (
          <div className="flex shrink-0 items-center gap-1.5">
            {(!connected || open) && <button type="button" onClick={() => { setOpen(!open); setError(null); }} className={EMAIL_PILL} aria-expanded={open}>{open ? t("common.cancel") : t("connectors.action.connect")}</button>}
            {connected && (
              <SidebarPopoverMenu
                placement="below"
                ariaLabel={t("email.menu")}
                triggerClassName="shrink-0"
                items={[
                  { key: "email-add", label: t("email.addAnother"), onSelect: () => { setOpen(true); setError(null); } },
                  ...accounts.map((account) => ({ key: `email-remove-${account.address}`, label: t("email.disconnect", { address: account.address }), onSelect: () => void disconnect(account.address) })),
                ]}
                renderTrigger={() => <span className="inline-flex size-7 items-center justify-center rounded-full bg-control/80 text-ink hover:bg-raised-hover"><MoreHorizontal size={15} aria-hidden="true" /></span>}
              />
            )}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-3 ps-[52px]">
        {done && <p role="status" className="mt-1.5 text-[12px] text-ink-secondary">{done}</p>}
        {accounts.map((account) => <EmailMailbox key={`${account.address}:${account.connectedAt}`} compact account={account} onChanged={load} />)}
        {error && <p role="alert" className="text-[12px] text-danger">{error}</p>}
        {open && <EmailConnectForm submit={connect} footer={<p className="text-[12px] leading-relaxed text-ink-secondary">{t("email.help")}</p>} />}
        {connected && !open && (
          <button type="button" onClick={() => { setOpen(true); setError(null); }} className="inline-flex items-center gap-1 self-start text-[12px] text-ink-secondary hover:text-ink">
            <Plus size={12} aria-hidden="true" />{t("email.addAnotherAddress")}
          </button>
        )}
      </div>
    </div>
  );
}
