const localDateTimeInTimezone = (text: string, _timezone: string) => new Date(text + '+05:30');
const getClientRegion = () => ({ timezone: 'Asia/Colombo' });
import { useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import useFetch from "@/hooks/useFetch";
import type { Lang } from "@/i18n/translations";
import { profitLossContent } from "./profitLossContent";
import type { FinancialProfitLoss } from "./AccountingProfitLoss";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Row = {
  code: string;
  sourceType: string;
  sourceId: string;
  documentId: string;
  label: string;
  detail?: string | null;
  field: string | null;
  value: string | null;
  version: string;
  quantity: string | null;
  canCorrect: boolean;
  journalId?: string | null;
};
type Review = {
  rows: Row[];
  total: number;
  page: number;
  limit: number;
  canCorrect: boolean;
  report?: FinancialProfitLoss;
};
export default function ProfitLossReview({
  report,
  lang,
  onCorrected,
  base = "/reports/profit-loss",
}: {
  report: FinancialProfitLoss;
  lang: Lang;
  onCorrected?: (next: FinancialProfitLoss) => void;
  base?: string;
}) {
  const c = profitLossContent[lang],
    t = (key: string) =>
      c.labels[key] ?? profitLossContent.en.labels[key] ?? key;
  const { fetchData, loading } = useFetch();
  const { pathname } = useLocation();
  const root = `/${pathname.split("/").filter(Boolean)[0] || "superadmin"}`;
  const filters = useMemo(
    () => ({
      from: report.from || undefined,
      to: report.to || undefined,
      locationId: report.locationId || undefined,
      dateBasis: report.dateBasis ?? "activity",
    }),
    [report.from, report.to, report.locationId, report.dateBasis],
  );
  const [data, setData] = useState<Review | null>(null),
    [code, setCode] = useState(""),
    [selected, setSelected] = useState<Row | null>(null);
  const [value, setValue] = useState(""),
    [reason, setReason] = useState(""),
    [evidence, setEvidence] = useState(""),
    [confirmZero, setConfirmZero] = useState(false),
    [invoiceDate, setInvoiceDate] = useState("");
  const [notice, setNotice] = useState(""),
    [failure, setFailure] = useState(false);
  const issues = report.dataQuality?.issues ?? [];
  const link = (row: Row) => {
    if (row.journalId || row.sourceType === 'JOURNAL') return root + '/accounting/journals';
    if (row.sourceType.startsWith('JOB')) return root + (root === '/superadmin' ? '/job-sheets/monitor' : '/jobsheets');
    if (row.sourceType === 'PRODUCT_USAGE') return root + '/product-usage';
    return root + '/accounting/mapping';
  };
  const load = async (page = 1, nextCode = code, recheck = false) => {
    setNotice("");
    setFailure(false);
    setSelected(null);
    const query = new URLSearchParams();
    Object.entries({
      ...filters,
      page,
      code: nextCode || undefined,
      ...(recheck ? { refresh: "1" } : {}),
    }).forEach(([k, v]) => {
      if (v !== undefined) query.set(k, String(v));
    });
    const result = await fetchData<Review>({
      endpoint: `${base}/review?${query}`,
      method: "GET",
      silent: true,
      showToastOnError: false,
    });
    if (result?.success && result.data) {
      setData(result.data);
      if (result.data.report) onCorrected?.(result.data.report);
      return true;
    } else {
      setNotice("loadError");
      setFailure(true);
      return false;
    }
  };
  const begin = (row: Row) => {
    setSelected(row);
    setValue(
      row.field?.startsWith("completed")
        ? ""
        : row.value != null && Number.isFinite(Number(row.value))
          ? row.value
          : "",
    );
    setReason("");
    setEvidence("");
    setConfirmZero(false);
    setInvoiceDate("");
    setNotice("");
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    const isDate = selected.field?.startsWith("completed");
    const date = (text: string) => localDateTimeInTimezone(text, getClientRegion().timezone).toISOString();
    setNotice("");
    setFailure(false);
    const result = await fetchData<{ report: FinancialProfitLoss }>({
      endpoint: `${base}/corrections`,
      method: "POST",
      silent: true,
      showToastOnError: false,
      data: {
        sourceType: selected.sourceType,
        sourceId: selected.sourceId,
        field: selected.field,
        value: isDate ? date(value) : Number(value),
        expectedVersion: selected.version,
        confirmZero,
        reason,
        evidence,
        ...(selected.sourceType === "COURIER"
          ? { recognitionDate: date(invoiceDate) }
          : {}),
        filters,
      },
    });
    if (result?.success && result.data) {
      onCorrected?.(result.data.report);
      setSelected(null);
      setCode("");
      if (await load(1, "")) {
        setNotice("saved");
        setFailure(false);
      }
    } else {
      setNotice("saveError");
      setFailure(true);
    }
  };
  const isDate = selected?.field?.startsWith("completed");
  return (
    <section
      className="space-y-3 rounded-md border p-3"
      aria-label={t("review")}
    >
      <div>
        <h4 className="font-semibold">{t("review")}</h4>
        <p className="mt-1 text-sm text-muted-foreground">{t("reviewIntro")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {!!report.unpostedCount && (
          <a
            className="rounded-md border px-3 py-2 text-sm underline"
            href={`${root}/accounting/mapping`}
          >
            {t("openMapping")}
          </a>
        )}
        <Button
          type="button"
          variant="outline"
          disabled={loading}
          onClick={() => void load(1)}
        >
          {loading ? t("loading") : t("reviewButton")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={loading}
          onClick={() => void load(1, code, true)}
        >
          {t("refresh")}
        </Button>
      </div>
      {notice && (
        <p
          role={failure ? "alert" : "status"}
          className={
            failure ? "text-sm text-red-700" : "text-sm text-emerald-800"
          }
        >
          {t(notice)}
        </p>
      )}
      {data && (
        <>
          <div className="space-y-1">
            <Label htmlFor="pnl-review-code">{t("filter")}</Label>
            <select
              id="pnl-review-code"
              className="w-full rounded-md border bg-background p-2 text-sm sm:max-w-lg"
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
                setSelected(null);
                void load(1, event.target.value);
              }}
            >
              <option value="">{t("allIssues")}</option>
              {issues.map((issue) => (
                <option value={issue.code} key={issue.code}>
                  {c.issues[issue.code]?.title ?? issue.message} ({issue.count})
                </option>
              ))}
            </select>
          </div>
          {!data.canCorrect && (
            <p className="text-sm text-muted-foreground">{t("ownerOnly")}</p>
          )}
          {data.rows.length === 0 ? (
            <p role="status" className="text-sm">
              {t("none")}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="p-2">{t("record")}</th>
                    <th className="p-2">{t("problem")}</th>
                    <th className="p-2">{t("current")}</th>
                    <th className="p-2">{t("action")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row) => (
                    <tr
                      key={`${row.code}-${row.sourceType}-${row.sourceId}`}
                      className="border-b align-top"
                    >
                      <td className="p-2">
                        <strong>{row.label}</strong>
                        {row.detail && (
                          <p className="mt-1 text-sm">{row.detail}</p>
                        )}
                        <p className="mt-1 break-all text-xs text-muted-foreground">
                          {row.sourceId}
                        </p>
                        {row.quantity != null && (
                          <p className="text-xs">
                            {t("quantity")}:{" "}
                            {Number.isFinite(Number(row.quantity))
                              ? row.quantity
                              : t("invalid")}
                          </p>
                        )}
                      </td>
                      <td className="max-w-sm p-2">
                        <p>{c.issues[row.code]?.title ?? row.code}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {c.issues[row.code]?.action}
                        </p>
                        {row.journalId && (
                          <p className="mt-1 text-xs text-amber-800">
                            {t("posted")}
                          </p>
                        )}
                      </td>
                      <td className="p-2 tabular-nums">
                        {row.value == null
                          ? t("notRecorded")
                          : row.field?.startsWith("completed")
                            ? row.value
                            : Number.isFinite(Number(row.value))
                              ? row.value
                              : t("invalid")}
                      </td>
                      <td className="space-y-2 p-2">
                        {row.canCorrect && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={loading}
                            onClick={() => begin(row)}
                          >
                            {t("correct")}
                          </Button>
                        )}
                        <a
                          className="block underline"
                          href={link(row)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {t(row.journalId ? "openAccounting" : "openSource")}
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>
              {t("page")} {data.page} · {data.total.toLocaleString()}{" "}
              {t("records")}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading || data.page <= 1}
              onClick={() => void load(data.page - 1)}
            >
              {t("previousPage")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading || data.page * data.limit >= data.total}
              onClick={() => void load(data.page + 1)}
            >
              {t("nextPage")}
            </Button>
          </div>
        </>
      )}
      {selected && (
        <form
          onSubmit={(event) => void save(event)}
          className="space-y-3 rounded-md border bg-muted/20 p-3"
        >
          <h5 className="font-semibold">
            {t("editTitle")} · {selected.label}
          </h5>
          {selected.detail && <p className="text-sm">{selected.detail}</p>}
          <p className="text-sm text-muted-foreground">{t("correctionNote")}</p>
          <div className="space-y-1">
            <Label htmlFor="pnl-correct-value">
              {t(selected.field ?? "current")}
            </Label>
            <Input
              id="pnl-correct-value"
              required
              type={isDate ? "datetime-local" : "number"}
              min={isDate ? undefined : 0}
              step={
                isDate
                  ? 60
                  : ["fifoCostTotal", "restoredCost", "costTotal"].includes(
                        selected.field ?? "",
                      )
                    ? "0.0001"
                    : "0.01"
              }
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                setConfirmZero(false);
              }}
            />
            {isDate && (
              <p className="text-xs text-muted-foreground">{t("dateHint")}</p>
            )}
          </div>
          {!isDate && value !== "" && Number(value) === 0 && (
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                required
                checked={confirmZero}
                onChange={(event) => setConfirmZero(event.target.checked)}
              />
              <span>{t("zero")}</span>
            </label>
          )}
          {selected.sourceType === "COURIER" && (
            <div className="space-y-1">
              <Label htmlFor="pnl-correct-invoice">{t("invoiceDate")}</Label>
              <Input
                id="pnl-correct-invoice"
                required
                type="datetime-local"
                value={invoiceDate}
                onChange={(event) => setInvoiceDate(event.target.value)}
              />
            </div>
          )}
          <div className="space-y-1">
            <Label htmlFor="pnl-correct-evidence">{t("evidence")}</Label>
            <Input
              id="pnl-correct-evidence"
              required
              minLength={6}
              maxLength={1000}
              value={evidence}
              onChange={(event) => setEvidence(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">{t("evidenceHint")}</p>
          </div>
          <div className="space-y-1">
            <Label htmlFor="pnl-correct-reason">{t("reason")}</Label>
            <textarea
              id="pnl-correct-reason"
              className="min-h-20 w-full rounded-md border bg-background p-2 text-sm"
              required
              minLength={10}
              maxLength={1000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">{t("reasonHint")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? t("loading") : t("save")}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={() => setSelected(null)}
            >
              {t("cancel")}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
