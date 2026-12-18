import { useState } from "react";
import {
  PlugZap,
  PhoneCall,
  Mail,
  MessageCircle,
  Instagram,
  MessagesSquare,
  Building2,
  Plus,
  Pencil,
  RefreshCw,
  KeyRound,
  Trash2,
  Copy,
  Download,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { usePage, useQuery } from "../hooks/useQuery";
import { useDepartments } from "../hooks/useDirectory";
import { useMutation } from "../hooks/useMutation";
import { integrations } from "../services/integrationService";
import {
  PROVIDERS,
  providerDefaults,
  secretLabel,
  settingsPayload,
} from "../utils/providerFields";
import { baseURL } from "../services/apiClient";
import {
  mailFields,
  mailSecretKeys,
  mailHint,
  mailDefaults,
  mailIdentityChanged,
  changeMailSetting,
  mailProviderLabel,
  mailAuthLabel,
  mailMode,
  isGraphMail,
} from "../utils/mailFields";
import {
  PageHeader,
  Panel,
  Button,
  Field,
  Input,
  Select,
  Textarea,
  Check,
  StatusBadge,
  ErrorState,
  QueryState,
  EmptyState,
  Detail,
  IconButton,
  SectionTitle,
} from "../reusable/UI";
import { Pagination } from "../reusable/DataTable";
import RecordEditor from "../reusable/RecordEditor";
import Modal, { ConfirmModal } from "../reusable/Modal";
import { useToast } from "../reusable/Toast";
const icons = {
  THREE_CX: PhoneCall,
  WHATSAPP_CLOUD: MessageCircle,
  EMAIL_SMTP_IMAP: Mail,
  FACEBOOK_MESSENGER: MessagesSquare,
  INSTAGRAM: Instagram,
  ALI_SONS: Building2,
  GENERIC_SOCIAL: PlugZap,
};
const publicOrigin = () => {
  const configured = import.meta.env.VITE_PUBLIC_BACKEND_ORIGIN;
  if (configured) return configured.replace(/\/$/, "");
  try {
    return new URL(baseURL, window.location.origin).origin;
  } catch {
    return window.location.origin;
  }
};
const webhookUrl = (provider, id) =>
  `${publicOrigin()}/api/v1/webhooks/${provider === "THREE_CX" ? `3cx/${id}/calls` : provider === "GENERIC_SOCIAL" ? `relay/${id}/messages` : `meta/${id}`}`;
export default function Integrations() {
  const pager = usePage(25);
  const dept = useDepartments();
  const q = useQuery(
    (s) => integrations.list({ page: pager.page, size: pager.size }, s),
    `integrations:${pager.page}:${pager.size}`,
  );
  const [dialog, setDialog] = useState(null),
    [reveal, setReveal] = useState(null);
  const mutation = useMutation();
  const toast = useToast();
  const close = () => {
    mutation.clear();
    setDialog(null);
  };
  const after = () => q.reload();
  const showKey = (key, id) => {
    if (key) setReveal({ key, id });
  };
  return (
    <>
      <PageHeader
        title="Integrations"
        description="Connect independent communication accounts and route each to a department. Super Admin only."
        eyebrow="Administration"
      >
        <Button variant="secondary" icon={RefreshCw} onClick={q.reload}>
          Refresh
        </Button>
        <Button icon={Plus} onClick={() => setDialog({ type: "edit" })}>
          Connect account
        </Button>
      </PageHeader>
      <Panel className="border-brand-200 bg-brand-50/70">
        <div className="flex gap-3 p-4">
          <ShieldCheck size={22} className="mt-0.5 shrink-0 text-brand-700" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-brand-900">
              Secure account management
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-brand-900/75">
              Provider secrets are write-only and encrypted by the backend.
              Accounts start disabled; save credentials and then edit to enable.
              An enabled status is configuration state, not a live connection
              test.
            </p>
          </div>
        </div>
      </Panel>
      <QueryState query={q}>
        {q.data?.content?.length ? (
          <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {q.data.content.map((r) => {
              const Icon = icons[r.provider] || PlugZap;
              return (
                <Panel key={r.id} className="flex min-w-0 flex-col">
                  <div className="flex items-start justify-between gap-2 p-4">
                    <div className="flex min-w-0 gap-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                        <Icon size={22} />
                      </span>
                      <div className="min-w-0">
                        <h2 className="break-words text-sm font-bold text-ink">
                          {r.name}
                        </h2>
                        <p className="mt-1 text-xs text-slate-500">
                          {PROVIDERS[r.provider]?.name || r.provider}
                        </p>
                      </div>
                    </div>
                    <StatusBadge value={r.active ? "ACTIVE" : "INACTIVE"} />
                  </div>
                  <div className="flex-1 space-y-3 px-4 pb-4">
                    <dl className="grid grid-cols-2 gap-3">
                      <Detail
                        name="Department"
                        value={
                          r.departmentId ? dept.name(r.departmentId) : "Global"
                        }
                      />
                      <Detail
                        name="Saved credentials"
                        value={`${r.configuredCredentialKeys?.length || 0} configured`}
                      />
                    </dl>
                    <p className="text-xs leading-relaxed text-slate-500">
                      {r.provider === "EMAIL_SMTP_IMAP"
                        ? `${mailProviderLabel(r.settings)} · ${mailAuthLabel(r.settings)} · ${r.settings?.mailbox || "Not configured"}`
                        : PROVIDERS[r.provider]?.description}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-1 border-t border-slate-100 px-3 py-2.5">
                    <Button
                      variant="ghost"
                      className="!py-1.5"
                      onClick={() => setDialog({ type: "setup", row: r })}
                    >
                      Setup
                    </Button>
                    <IconButton
                      title="Edit integration"
                      icon={Pencil}
                      onClick={() => setDialog({ type: "edit", row: r })}
                    />
                    {r.provider !== "ALI_SONS" && (
                      <IconButton
                        title="Rotate webhook key"
                        icon={KeyRound}
                        onClick={() => {
                          mutation.clear();
                          setDialog({ type: "rotate", row: r });
                        }}
                      />
                    )}
                    <IconButton
                      title="Disable and clear integration"
                      icon={Trash2}
                      onClick={() => {
                        mutation.clear();
                        setDialog({ type: "delete", row: r });
                      }}
                    />
                  </div>
                </Panel>
              );
            })}
          </div>
        ) : (
          <Panel>
            <EmptyState
              icon={PlugZap}
              title="No integrations connected"
              detail="Connect your first PBX, business messaging account, email mailbox or A&S API."
            >
              <Button icon={Plus} onClick={() => setDialog({ type: "edit" })}>
                Connect account
              </Button>
            </EmptyState>
          </Panel>
        )}
        <Panel>
          <Pagination pager={pager} pageInfo={q.data} />
        </Panel>
      </QueryState>
      {dialog?.type === "edit" && (
        <IntegrationEditor
          row={dialog.row}
          dept={dept}
          onClose={close}
          onDone={(r) => {
            after();
            showKey(r?.webhookKey, r?.integration?.id);
          }}
        />
      )}{" "}
      {dialog?.type === "setup" && (
        <SetupModal row={dialog.row} onClose={close} onRefresh={q.reload} />
      )}{" "}
      {dialog?.type === "delete" && (
        <ConfirmModal
          title="Disable and clear integration"
          detail={`Disable ${dialog.row.name}, erase saved credentials and invalidate its webhook key? Historical ticket events remain. This is not reversible.`}
          confirmText="Disable and clear"
          onClose={close}
          busy={mutation.busy}
          error={mutation.error}
          onConfirm={() =>
            mutation.run(
              () => integrations.remove(dialog.row.id),
              () => {
                close();
                q.reload();
              },
              "Integration disabled and credentials cleared",
            )
          }
        />
      )}{" "}
      {dialog?.type === "rotate" && (
        <ConfirmModal
          title="Rotate webhook key"
          detail="The previous key stops working immediately. Update the 3CX template or trusted relay before resuming traffic."
          confirmText="Rotate key"
          onClose={close}
          busy={mutation.busy}
          error={mutation.error}
          onConfirm={() =>
            mutation.run(
              () => integrations.rotate(dialog.row.id, dialog.row.version),
              (r) => {
                close();
                q.reload();
                showKey(r.webhookKey, r.integrationId);
              },
              "Webhook key rotated",
            )
          }
        />
      )}{" "}
      {reveal && (
        <Modal
          title="New webhook key"
          description="This key is shown once. Store it securely. The application cannot retrieve it again."
          onClose={() => setReveal(null)}
        >
          <div className="space-y-3">
            <Detail name="Integration UUID" value={reveal.id} />
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 font-mono text-xs break-all select-all">
              {reveal.key}
            </div>
            <Button
              icon={Copy}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(reveal.key);
                  toast("Key copied");
                } catch {
                  toast(
                    "Clipboard unavailable; select the key manually.",
                    "error",
                  );
                }
              }}
            >
              Copy key
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
function IntegrationEditor({ row, dept, onClose, onDone }) {
  const provider = row?.provider || "THREE_CX";
  const initial = row
    ? {
        ...row,
        departmentId: row.departmentId || "",
        settings: {
          ...(provider === "EMAIL_SMTP_IMAP" && !isGraphMail(row.settings)
            ? mailDefaults()
            : {}),
          ...row.settings,
        },
        credentials: {},
        removeCredentials: [],
      }
    : {
        provider,
        name: "",
        departmentId: "",
        active: false,
        settings: providerDefaults(provider),
        credentials: {},
        removeCredentials: [],
      };
  return (
    <RecordEditor
      title={row ? "Edit integration" : "Connect integration"}
      description="Configure the provider using its approved settings. No real secrets are prefilled."
      initial={initial}
      wide
      onClose={onClose}
      onDone={onDone}
      saveLabel={row ? "Save settings" : "Create disabled account"}
      onSave={(f) => {
        const isMail = f.provider === "EMAIL_SMTP_IMAP";
        const settings = settingsPayload(f.provider, f.settings);
        if (settings.typeMapping) {
          let parsed;
          try {
            parsed = JSON.parse(settings.typeMapping);
          } catch {
            throw new Error("Classification mapping must be valid JSON.");
          }
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
            throw new Error("Classification mapping must be a JSON object.");
        }
        const allowed = new Set(
          isMail ? mailSecretKeys(settings) : PROVIDERS[f.provider].secrets,
        );
        const credentials = Object.fromEntries(
          Object.entries(f.credentials).filter(
            ([k, v]) => allowed.has(k) && v.trim(),
          ),
        );
        if (isMail && mailMode(settings) === "APP_PASSWORD")
          for (const k of Object.keys(credentials))
            credentials[k] = credentials[k].replace(/\s/g, "");
        const body = {
          name: f.name.trim(),
          departmentId:
            f.provider === "ALI_SONS" ? null : f.departmentId || null,
          settings,
          credentials,
        };
        return row
          ? integrations.update(row.id, {
              ...body,
              active: f.active,
              removeCredentials: f.removeCredentials.filter(
                (k) => !Object.hasOwn(credentials, k),
              ),
              version: f.version,
            })
          : integrations.create({ ...body, provider: f.provider });
      }}
      render={(f, set, setForm) => {
        const config = PROVIDERS[f.provider],
          isMail = f.provider === "EMAIL_SMTP_IMAP";
        const currentFields = isMail ? mailFields(f.settings) : config.settings;
        const secretKeys = isMail ? mailSecretKeys(f.settings) : config.secrets;
        const changed =
          !!row && isMail && mailIdentityChanged(row.settings, f.settings);
        const saved = new Set(
          changed ? [] : row?.configuredCredentialKeys || [],
        );
        const setting = (field) => {
          const value = f.settings[field.key] || "";
          const change = (v) =>
            setForm((prev) => {
              const settings = isMail
                ? changeMailSetting(prev.settings, field.key, v)
                : { ...prev.settings, [field.key]: v };
              const reset =
                isMail &&
                ["mailProvider", "mailAuthMode"].includes(field.key) &&
                prev.settings[field.key] !== v;
              return {
                ...prev,
                settings,
                ...(reset ? { credentials: {}, removeCredentials: [] } : {}),
                ...(isGraphMail(settings) &&
                mailIdentityChanged(prev.settings, settings)
                  ? { active: false }
                  : {}),
              };
            });
          return (
            <Field
              key={field.key}
              label={field.label}
              hint={field.hint}
              required={field.required}
            >
              {field.options ? (
                <Select
                  required={field.required}
                  placeholder="Select / omit"
                  options={field.options}
                  value={value}
                  onChange={(e) => change(e.target.value)}
                />
              ) : field.multiline ? (
                <Textarea
                  maxLength={2000}
                  value={value}
                  onChange={(e) => change(e.target.value)}
                  rows={3}
                />
              ) : (
                <Input
                  type={field.type || "text"}
                  required={field.required}
                  readOnly={field.readOnly}
                  maxLength={2000}
                  value={value}
                  onChange={(e) => change(e.target.value)}
                />
              )}
            </Field>
          );
        };
        return (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Provider" required>
                <Select
                  required
                  disabled={!!row}
                  options={Object.entries(PROVIDERS).map(([value, c]) => ({
                    value,
                    label: c.name,
                  }))}
                  value={f.provider}
                  onChange={(e) => {
                    const provider = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      provider,
                      departmentId:
                        provider === "ALI_SONS" ? "" : prev.departmentId,
                      settings: providerDefaults(provider),
                      credentials: {},
                      removeCredentials: [],
                    }));
                  }}
                />
              </Field>
              <Field label="Display name" required>
                <Input
                  required
                  maxLength={120}
                  value={f.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="e.g. MG Customer Care"
                />
              </Field>
              {f.provider !== "ALI_SONS" && (
                <Field
                  label="Department"
                  required
                  hint={
                    row
                      ? "Routing is fixed. Create a new configuration to change departments."
                      : undefined
                  }
                >
                  <Select
                    required
                    disabled={!!row}
                    placeholder="Select department"
                    options={
                      dept.options.some((x) => x.value === f.departmentId) ||
                      !f.departmentId
                        ? dept.options
                        : [
                            {
                              value: f.departmentId,
                              label: dept.name(f.departmentId),
                            },
                            ...dept.options,
                          ]
                    }
                    value={f.departmentId}
                    onChange={(e) => set("departmentId", e.target.value)}
                  />
                </Field>
              )}
              {row && (
                <Check
                  checked={f.active}
                  onChange={(v) => set("active", v)}
                  disabled={
                    isGraphMail(f.settings) &&
                    (changed || !saved.has("refreshToken"))
                  }
                >
                  Enable integration
                </Check>
              )}
            </div>
            {dept.error && (
              <ErrorState error={dept.error} onRetry={dept.reload} />
            )}
            <div className="rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
              {isMail ? mailHint(f.settings) : config.description}
            </div>
            {isMail && isGraphMail(f.settings) && (
              <div className="rounded-lg border border-brand-200 bg-brand-50 p-3 text-xs leading-relaxed text-brand-900">
                Save the account disabled. Open Setup, register the displayed
                Web redirect URI, and choose Connect with Microsoft. The OAuth
                token is stored securely by the backend, not entered in this
                form.
              </div>
            )}
            {changed && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                The mailbox identity, server or authentication settings changed.
                Previously saved credentials will be cleared; enter replacement
                credentials before enabling.
              </div>
            )}
            {config.groups ? (
              config.groups.map((g) => (
                <section
                  key={g.title}
                  className="space-y-3 border-t border-slate-100 pt-4"
                >
                  <h3 className="text-sm font-semibold text-ink">{g.title}</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {g.keys.map((key) =>
                      setting(currentFields.find((x) => x.key === key)),
                    )}
                  </div>
                </section>
              ))
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {currentFields.map(setting)}
              </div>
            )}
            {!!secretKeys.length && (
              <section className="space-y-3 border-t border-slate-100 pt-4">
                <h3 className="text-sm font-semibold text-ink">
                  Encrypted credentials
                </h3>
                <p className="text-xs text-slate-500">
                  Values are write-only. A blank field retains its saved value
                  unless the mailbox identity or authentication method changes.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {secretKeys.map((key) => {
                    const removed =
                      !changed && f.removeCredentials.includes(key);
                    return (
                      <div key={key} className="space-y-2">
                        <Field
                          label={
                            isMail &&
                            key === "password" &&
                            mailMode(f.settings) === "APP_PASSWORD"
                              ? "Google app password"
                              : secretLabel(key)
                          }
                          hint={saved.has(key) ? "Stored on server" : undefined}
                        >
                          <Input
                            type="password"
                            autoComplete="new-password"
                            disabled={removed}
                            maxLength={8192}
                            placeholder={
                              saved.has(key)
                                ? "•••••••• (unchanged)"
                                : "Enter value"
                            }
                            value={f.credentials[key] || ""}
                            onChange={(e) => {
                              const value = e.target.value;
                              setForm((prev) => ({
                                ...prev,
                                credentials: {
                                  ...prev.credentials,
                                  [key]: value,
                                },
                                removeCredentials:
                                  prev.removeCredentials.filter(
                                    (x) => x !== key,
                                  ),
                              }));
                            }}
                          />
                        </Field>
                        {saved.has(key) && (
                          <Check
                            checked={removed}
                            onChange={(v) =>
                              setForm((prev) => ({
                                ...prev,
                                removeCredentials: v
                                  ? [...prev.removeCredentials, key]
                                  : prev.removeCredentials.filter(
                                      (x) => x !== key,
                                    ),
                                credentials: { ...prev.credentials, [key]: "" },
                              }))
                            }
                          >
                            Remove stored value
                          </Check>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        );
      }}
    />
  );
}
function MailTestPanel({ row, onRefresh }) {
  const mutation = useMutation();
  const [result, setResult] = useState(null);
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 p-4">
      <h3 className="text-sm font-semibold text-ink">Email connection test</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Detail name="Provider" value={mailProviderLabel(row.settings)} />
        <Detail name="Authentication" value={mailAuthLabel(row.settings)} />
        <Detail
          name="Mailbox"
          value={row.settings?.mailbox || "Not configured"}
        />
      </div>
      <p className="text-xs text-slate-600">
        Tests the saved IMAP folder and SMTP authentication separately, even
        when the account is disabled. No email is sent or imported.
      </p>
      <Button
        variant="secondary"
        icon={RefreshCw}
        busy={mutation.busy}
        onClick={() => {
          setResult(null);
          void mutation.run(
            () => integrations.testEmail(row.id),
            (r) => {
              setResult(r);
              onRefresh?.();
            },
            null,
          );
        }}
      >
        Test connection
      </Button>
      {mutation.error && <ErrorState error={mutation.error} />}{" "}
      {result && (
        <div className="grid gap-2 sm:grid-cols-2">
          {["imap", "smtp"].map((k) => (
            <div
              key={k}
              className={`rounded-lg border p-3 text-sm ${result[k]?.ok ? "border-brand-200 bg-brand-50 text-brand-800" : "border-red-200 bg-red-50 text-red-800"}`}
            >
              <div className="font-semibold">
                {k.toUpperCase()} · {result[k]?.ok ? "Connected" : "Failed"}
              </div>
              <div className="mt-1 break-all text-xs">{result[k]?.code}</div>
            </div>
          ))}
        </div>
      )}
      <p className="text-xs leading-relaxed text-slate-500">
        A successful SMTP test confirms login, not final Send As rights or
        message delivery. Enable after verifying the actual mailbox and
        department.
      </p>
    </div>
  );
}
function GraphSetupPanel({ row, onRefresh }) {
  const q = useQuery(
    () =>
      Promise.all([
        integrations.get(row.id),
        integrations.graphSetup(row.id),
      ]).then(([integration, setup]) => ({ integration, setup })),
    `graph-setup:${row.id}`,
    true,
    5000,
  );
  const mutation = useMutation();
  const [result, setResult] = useState(null);
  const toast = useToast();
  const current = q.data?.integration,
    setup = q.data?.setup,
    authorized = !!setup?.authorized;
  const connect = async () => {
    const tab = window.open("about:blank", "_blank");
    if (!tab) {
      toast("Allow pop-ups and try again.", "error");
      return;
    }
    tab.opener = null;
    setResult(null);
    const response = await mutation.run(
      () => integrations.graphAuthorize(row.id),
      null,
      null,
    );
    if (!response) {
      tab.close();
      return;
    }
    try {
      const url = new URL(response.authorizationUrl);
      if (
        url.protocol !== "https:" ||
        url.hostname !== "login.microsoftonline.com"
      )
        throw new Error("Invalid Microsoft authorization URL");
      tab.location.replace(url.href);
    } catch {
      tab.close();
      toast("Microsoft authorization could not be opened.", "error");
    }
  };
  const test = () => {
    setResult(null);
    void mutation.run(
      () => integrations.testEmail(row.id),
      (r) => {
        setResult(r.graph);
        q.reload();
        onRefresh?.();
      },
      null,
    );
  };
  const enable = () =>
    void mutation.run(
      async () => {
        const latest = await integrations.get(row.id);
        return integrations.update(row.id, {
          name: latest.name,
          departmentId: latest.departmentId,
          active: true,
          settings: latest.settings,
          credentials: {},
          removeCredentials: [],
          version: latest.version,
        });
      },
      () => {
        q.reload();
        onRefresh?.();
      },
      "Graph mailbox enabled",
    );
  return (
    <div className="space-y-4 rounded-xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-ink">
            Microsoft Graph connection
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Browser sign-in · delegated mailbox access · HTTPS only
          </p>
        </div>
        <span
          className={`rounded-md border px-2 py-1 text-xs font-medium ${authorized ? "border-brand-200 bg-brand-50 text-brand-800" : "border-slate-200 bg-slate-50 text-slate-600"}`}
        >
          {authorized ? "Authorized" : "Not connected"}
        </span>
      </div>
      {q.error && <ErrorState error={q.error} onRetry={q.reload} />}{" "}
      {setup && (
        <>
          <Field label="Register this Web redirect URI in Microsoft Entra">
            <Input
              value={setup.redirectUri}
              readOnly
              onFocus={(e) => e.target.select()}
            />
          </Field>
          <p className="text-xs leading-relaxed text-slate-600">
            In App registrations → Authentication, add a Web platform and the
            exact URI above. Grant delegated Mail.Read, Mail.Send, User.Read and
            offline_access. For local testing, sign in from the computer running
            Spring Boot. Use HTTPS for a remote callback; a LAN HTTP IP is not a
            valid Microsoft redirect.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Detail name="Mailbox" value={current?.settings?.mailbox} />
            <Detail
              name="Authorization"
              value={authorized ? "Microsoft consent saved" : "Not connected"}
            />
          </div>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          icon={ExternalLink}
          busy={mutation.busy}
          disabled={!setup || current?.active}
          onClick={connect}
        >
          {authorized ? "Reconnect with Microsoft" : "Connect with Microsoft"}
        </Button>
        <Button
          variant="secondary"
          icon={RefreshCw}
          onClick={q.reload}
          disabled={mutation.busy}
        >
          Refresh status
        </Button>
        <Button
          variant="secondary"
          icon={RefreshCw}
          disabled={!authorized || mutation.busy}
          onClick={test}
        >
          Test connection
        </Button>
        {authorized && !current?.active && (
          <Button disabled={!result?.ok || mutation.busy} onClick={enable}>
            Enable mailbox
          </Button>
        )}
      </div>
      {current?.active && (
        <p className="text-xs text-slate-500">
          Disable this account in Edit before reconnecting.
        </p>
      )}
      {mutation.error && <ErrorState error={mutation.error} />}
      {result && (
        <div
          className={`rounded-lg border p-3 text-sm ${result.ok ? "border-brand-200 bg-brand-50 text-brand-800" : "border-red-200 bg-red-50 text-red-800"}`}
        >
          <div className="font-semibold">
            Microsoft Graph · {result.ok ? "Connected" : "Failed"}
          </div>
          <div className="mt-1 break-all text-xs">{result.code}</div>
        </div>
      )}
      <p className="text-xs leading-relaxed text-slate-500">
        After Microsoft sign-in succeeds, close that tab and refresh this
        window. The connection test reads mailbox metadata only; it does not
        import or send mail. Sending is verified by a real ticket reply.
      </p>
    </div>
  );
}
function SetupModal({ row, onClose, onRefresh }) {
  const toast = useToast();
  const p = row.provider;
  const meta = ["WHATSAPP_CLOUD", "FACEBOOK_MESSENGER", "INSTAGRAM"].includes(
    p,
  );
  const url =
    p === "THREE_CX" || meta || p === "GENERIC_SOCIAL"
      ? webhookUrl(p, row.id)
      : null;
  return (
    <Modal title={`Setup · ${row.name}`} onClose={onClose} wide>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Detail
            name="Integration ID"
            value={
              <span className="font-mono text-xs break-all">{row.id}</span>
            }
          />
          <Detail
            name="Configuration state"
            value={<StatusBadge value={row.active ? "ACTIVE" : "INACTIVE"} />}
          />
        </div>
        {url && (
          <div className="space-y-2">
            <Field
              label={
                p === "THREE_CX" ? "Call journaling endpoint" : "Callback URL"
              }
            >
              <Input readOnly value={url} />
            </Field>
            <Button
              variant="secondary"
              icon={Copy}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  toast("URL copied");
                } catch {
                  toast("Clipboard unavailable", "error");
                }
              }}
            >
              Copy URL
            </Button>
            <p className="text-xs text-slate-500">
              {p === "THREE_CX"
                ? "HTTP or HTTPS is accepted by the Sophidesk receiver. Use a reachable LAN address, not localhost unless the PBX shares that host. HTTP is for trusted LAN testing only."
                : "Use a publicly reachable HTTPS endpoint as required by your provider."}{" "}
              Verify the base origin in the frontend configuration.
            </p>
          </div>
        )}
        {p === "THREE_CX" && (
          <div className="space-y-3">
            <a
              className="inline-flex items-center gap-2 rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
              href="/3cx-call-journaling.xml"
              download="Sophidesk-V27.xml"
            >
              <Download size={16} />
              Download Sophidesk V27 XML
            </a>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
              <li>Open 3CX Admin Console → CRM Integration → Add Template.</li>
              <li>Upload the single V27 XML and select SophideskV27.</li>
              <li>
                Set Sophidesk API base URL to{" "}
                <span className="break-all font-mono text-xs">
                  {publicOrigin()}
                </span>{" "}
                (without /api/v1), integration UUID and the generated webhook
                key.
              </li>
              <li>
                Enable call journaling, save, then test answered and unanswered
                inbound/outbound calls.
              </li>
            </ol>
            <p className="text-xs text-amber-700">
              Set CRM UI base URL to the frontend URL for contact matching.
              Disable automatic contact URL launch in the agent’s 3CX Web Client
              settings. Sophidesk polls the logged-in user’s call follow-ups
              after hang-up. Live PBX verification remains required.
            </p>
          </div>
        )}
        {meta && (
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
            <li>
              Configure and approve the matching Meta app and account
              permissions.
            </li>
            <li>
              Set the callback URL above and your saved verify token in the Meta
              webhook settings.
            </li>
            <li>
              Subscribe to the matching account messaging events. Enable the
              integration and test with authorized accounts.
            </li>
            <li>
              Replies are limited to supported plain-text responses inside the
              backend's standard reply window.
            </li>
          </ol>
        )}
        {p === "EMAIL_SMTP_IMAP" &&
          (isGraphMail(row.settings) ? (
            <GraphSetupPanel row={row} onRefresh={onRefresh} />
          ) : (
            <>
              <p className="text-sm leading-relaxed text-slate-600">
                Approve the IMAP and SMTP hosts in backend MAIL_ALLOWED_HOSTS.
                Configure the selected provider and credentials, test the
                connection below, then enable. Incoming mail continues through
                A&S email lookup.
              </p>
              <MailTestPanel row={row} onRefresh={onRefresh} />
            </>
          ))}
        {p === "ALI_SONS" && (
          <p className="text-sm leading-relaxed text-slate-600">
            Confirm phone and email lookup URLs, authentication, exact request
            fields and JSON response pointers with A&S. Allowlist the host using
            ALI_SONS_ALLOWED_HOSTS. Classification and sales opportunity
            processing are asynchronous. The existing backend does not expose a
            live connection-test endpoint.
          </p>
        )}
        {p === "GENERIC_SOCIAL" && (
          <p className="text-sm text-slate-600">
            The external trusted relay sends normalized messages to the above
            endpoint using the X-Integration-Key header. No native provider
            connector is implied.
          </p>
        )}
        <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          Provider passwords, access tokens and webhook keys cannot be retrieved
          from the API. Rotate or replace them if lost.
        </div>
      </div>
    </Modal>
  );
}
