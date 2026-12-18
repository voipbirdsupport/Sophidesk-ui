import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  Inbox,
  LoaderCircle,
  RefreshCw,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";
import { label } from "../utils/format";
import { errorText } from "../utils/errors";
const variants = {
  primary: "bg-brand-700 text-white hover:bg-brand-800 border-brand-700",
  secondary: "bg-white text-slate-700 hover:bg-slate-50 border-slate-200",
  danger: "bg-red-600 text-white hover:bg-red-700 border-red-600",
  ghost: "bg-transparent border-transparent text-slate-600 hover:bg-slate-100",
};
export const Button = ({
  variant = "primary",
  icon: Icon,
  children,
  busy = false,
  className = "",
  type = "button",
  disabled,
  ...props
}) => (
  <button
    type={type}
    className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-semibold leading-5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
    disabled={busy || disabled}
    {...props}
  >
    {busy ? (
      <LoaderCircle size={16} className="animate-spin" />
    ) : Icon ? (
      <Icon size={16} />
    ) : null}
    {children}
  </button>
);
export const IconButton = ({
  icon: Icon,
  title,
  variant = "ghost",
  ...props
}) => (
  <Button
    variant={variant}
    className="!p-2"
    aria-label={title}
    title={title}
    {...props}
  >
    <Icon size={16} />
  </Button>
);
export const Panel = ({ children, className = "" }) => (
  <section
    className={`rounded-xl border border-slate-200/90 bg-white shadow-panel ${className}`}
  >
    {children}
  </section>
);
export const PageHeader = ({
  title,
  description,
  eyebrow = "Workspace",
  children,
  back,
}) => (
  <div className="flex flex-wrap items-end justify-between gap-4 pb-1">
    <div className="min-w-0">
      {back && (
        <Link
          to={back}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-700 hover:underline"
        >
          <ArrowLeft size={15} />
          Back
        </Link>
      )}
      <div className="mb-1 text-[10px] font-bold uppercase tracking-[.16em] text-brand-700">
        {eyebrow}
      </div>
      <h1 className="break-words text-xl font-bold tracking-tight text-ink [overflow-wrap:anywhere] sm:text-2xl">
        {title}
      </h1>
      {description && (
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-500">
          {description}
        </p>
      )}
    </div>
    <div className="flex flex-wrap items-center gap-2">{children}</div>
  </div>
);
export const SectionTitle = ({ title, description, children }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
    <div>
      <h2 className="font-semibold text-ink">{title}</h2>
      {description && (
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      )}
    </div>
    {children}
  </div>
);
export const Spinner = ({ label: message = "Loading" }) => (
  <div
    role="status"
    className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500"
  >
    <LoaderCircle size={18} className="animate-spin text-brand-700" />
    {message}
  </div>
);
export const EmptyState = ({
  icon: Icon = Inbox,
  title = "Nothing here yet",
  detail,
  children,
}) => (
  <div className="flex min-h-[170px] flex-col items-center justify-center px-6 py-10 text-center">
    <div className="mb-3 rounded-2xl bg-slate-100 p-3 text-slate-400">
      <Icon size={24} />
    </div>
    <h3 className="font-semibold text-slate-800">{title}</h3>
    {detail && <p className="mt-1 max-w-md text-sm text-slate-500">{detail}</p>}
    {children && (
      <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>
    )}
  </div>
);
export const ErrorState = ({ error, onRetry }) => (
  <div
    role="alert"
    className="flex flex-wrap items-start gap-3 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800"
  >
    <AlertCircle size={18} className="mt-0.5 shrink-0" />
    <span className="min-w-0 flex-1 break-words">{errorText(error)}</span>
    {onRetry && (
      <Button
        variant="secondary"
        icon={RefreshCw}
        onClick={onRetry}
        className="!py-1.5"
      >
        Retry
      </Button>
    )}
  </div>
);
export const QueryState = ({ query, children }) =>
  query.error ? (
    <ErrorState error={query.error} onRetry={query.reload} />
  ) : query.loading && !query.data ? (
    <Spinner />
  ) : (
    children
  );
const tones = {
  OPEN: "bg-blue-50 text-blue-700 ring-blue-200/80",
  IN_PROGRESS: "bg-violet-50 text-violet-700 ring-violet-200/80",
  RESOLVED: "bg-brand-50 text-brand-700 ring-brand-200/80",
  CLOSED: "bg-slate-100 text-slate-600 ring-slate-200",
  COMPLETED: "bg-brand-50 text-brand-700 ring-brand-200/80",
  CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
  URGENT: "bg-red-50 text-red-700 ring-red-200/80",
  HIGH: "bg-orange-50 text-orange-700 ring-orange-200/80",
  NORMAL: "bg-blue-50 text-blue-700 ring-blue-200/80",
  LOW: "bg-slate-100 text-slate-600 ring-slate-200",
  ACTIVE: "bg-active-50 text-brand-700 ring-brand-200/80",
  INACTIVE: "bg-slate-100 text-slate-600 ring-slate-200",
  CUSTOMER: "bg-brand-50 text-brand-700 ring-brand-200/80",
  OPPORTUNITY: "bg-violet-50 text-violet-700 ring-violet-200/80",
  LEAD: "bg-blue-50 text-blue-700 ring-blue-200/80",
  PROSPECT: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200/80",
  FAILED: "bg-red-50 text-red-700 ring-red-200/80",
  UNKNOWN: "bg-amber-50 text-amber-700 ring-amber-200/80",
  SENT: "bg-brand-50 text-brand-700 ring-brand-200/80",
  WON: "bg-brand-50 text-brand-700 ring-brand-200/80",
  LOST: "bg-red-50 text-red-700 ring-red-200/80",
  OVERDUE: "bg-red-50 text-red-700 ring-red-200/80",
};
export const StatusBadge = ({ value }) => (
  <span
    className={`inline-flex max-w-full items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold leading-tight ring-1 ring-inset ${tones[value] || "bg-slate-100 text-slate-600 ring-slate-200"}`}
  >
    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
    {label(value)}
  </span>
);
export const inputClass =
  "w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15 disabled:bg-slate-100 disabled:text-slate-500";
export const Field = ({ label: heading, hint, required, children }) => (
  <label className="block min-w-0 space-y-1.5">
    <span className="block text-xs font-semibold text-slate-700">
      {heading}
      {required && <span className="ml-1 text-red-500">*</span>}
    </span>
    {children}
    {hint && (
      <span className="block text-xs leading-relaxed text-slate-500">
        {hint}
      </span>
    )}
  </label>
);
export const Input = (props) => <input className={inputClass} {...props} />;
export const Textarea = (props) => (
  <textarea className={`${inputClass} resize-y`} rows={4} {...props} />
);
export const Select = ({ options = [], placeholder, ...props }) => (
  <div className="relative min-w-0">
    <select className={`${inputClass} appearance-none pr-8`} {...props}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) =>
        typeof o === "string" ? (
          <option key={o} value={o}>
            {label(o)}
          </option>
        ) : (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ),
      )}
    </select>
    <ChevronDown
      size={15}
      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
    />
  </div>
);
export const SearchInput = ({
  value,
  onChange,
  placeholder = "Search...",
  className = "",
}) => (
  <div className={`relative min-w-0 ${className}`}>
    <Search
      size={16}
      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
    />
    <input
      type="search"
      aria-label={placeholder}
      className={`${inputClass} pl-9`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  </div>
);
export const Check = ({ children, checked, onChange, disabled }) => (
  <label className="flex items-center gap-2 text-sm text-slate-700">
    <input
      type="checkbox"
      className="h-4 w-4 shrink-0 rounded accent-brand-700"
      checked={!!checked}
      onChange={(e) => onChange(e.target.checked)}
      disabled={disabled}
    />
    {children}
  </label>
);
export const Detail = ({ name, value }) => (
  <div className="min-w-0">
    <dt className="mb-1 text-xs font-medium text-slate-500">{name}</dt>
    <dd className="break-words text-sm font-medium text-slate-800">
      {value ?? "—"}
    </dd>
  </div>
);
