import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { useT } from "@/i18n/useT";
import type { Lang } from "@/i18n/translations";
import type { FinancialProfitLoss } from "./AccountingProfitLoss";
import { profitLossContent } from "./profitLossContent";
import ProfitLossReview from "./ProfitLossReview";
import { money } from "./shared";

export default function LocalizedProfitLoss({
  report: provided,
  onAccount,
  onCorrected,
  reviewBase,
}: {
  report: FinancialProfitLoss;
  onAccount?: (id: string) => void;
  onCorrected?: (next: FinancialProfitLoss) => void;
  reviewBase?: string;
}) {
  const { lang, setLang } = useT();
  // Keep standalone report consumers current after a correction too. A changed
  // parent selection remounts the local result using the source object identity.
  const [result, setResult] = useState<{
    source: FinancialProfitLoss;
    report: FinancialProfitLoss;
  } | null>(null);
  const report = result?.source === provided ? result.report : provided;
  const corrected = (next: FinancialProfitLoss) => {
    setResult({ source: provided, report: next });
    onCorrected?.(next);
  };
  const c = profitLossContent[lang],
    t = (key: string) =>
      c.labels[key] ?? profitLossContent.en.labels[key] ?? key;
  const operational = report.basis === "OPERATIONS";
  const sections = [
    { key: "income", rows: report.income, total: report.totalIncome },
    { key: "direct", rows: report.directCosts, total: report.totalDirectCost },
    {
      key: "operating",
      rows: report.operatingExpenses,
      total: report.totalExpense - report.totalDirectCost,
    },
  ];
  const summary = [
    ["totalIncome", report.totalIncome],
    ["direct", report.totalDirectCost],
    ["gross", report.grossProfit],
    ["operating", report.totalExpense - report.totalDirectCost],
    ["expenses", report.totalExpense],
    [report.netProfit < 0 ? "netLoss" : "netProfit", report.netProfit],
  ] as const;
  const sourceLabels: Record<string, string> = {
    "SRC-SALES": "sourceSales",
    "SRC-JOBS": "sourceJobs",
    "SRC-REFUNDS": "sourceRefund",
    "SRC-COGS": "direct",
    "SRC-COURIER": "sourceCourier",
    "SRC-USAGE": "sourceUsage",
    "SRC-LOSS": "stockLoss",
    "SRC-JOB-COST": "jobCost",
    "SRC-RESTOCK": "restockCost",
    "SRC-INSTALLMENTS": "installmentIncome",
  };
  return (
    <Card lang={lang}>
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold">{t("title")}</h3>
            <p className="text-sm text-muted-foreground">
              {t(operational ? "operations" : "ledger")} ·{" "}
              {t(report.dateBasis ?? "activity")} ·{" "}
              {report.from ?? t("allDates")}
              {report.to ? ` ${t("to")} ${report.to}` : ""}
            </p>
            <p className="text-xs text-muted-foreground mt-1">{t("expenseDateNotice")}</p>
          </div>
          <label className="space-y-1 text-sm">
            <span className="block text-xs text-muted-foreground">
              {t("language")}
            </span>
            <select
              aria-label={t("language")}
              className="rounded-md border bg-background p-2"
              value={lang}
              onChange={(event) => setLang(event.target.value as Lang)}
            >
              <option value="en">English</option>
              <option value="si">සිංහල</option>
              <option value="ta">தமிழ்</option>
            </select>
          </label>
        </div>
        <details className="rounded-md border bg-muted/20 p-3">
          <summary className="cursor-pointer font-medium">{t("guide")}</summary>
          <p className="mt-3 text-sm text-muted-foreground">
            {t("guideIntro")}
          </p>
          <div className="mt-3 space-y-3">
            {c.guide.map(([title, body]) => (
              <section key={title}>
                <h4 className="text-sm font-semibold">{title}</h4>
                <p className="mt-1 text-sm leading-relaxed">{body}</p>
              </section>
            ))}
          </div>
        </details>
        {operational && (
          <p className="rounded-md border bg-muted/30 p-3 text-sm">
            {t("operationsNote")}
          </p>
        )}
        {report.dataQuality?.isComplete === false && (
          <p
            role="status"
            className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-950"
          >
            {t("provisional")}
          </p>
        )}
        {report.dataQuality?.isComplete === true && (
          <div
            role="status"
            className="rounded-md border bg-muted/20 p-3 text-sm"
          >
            <p className="font-medium">{t("ready")}</p>
            <p className="mt-1 text-muted-foreground">{t("readyNote")}</p>
          </div>
        )}
        {report.dataQuality?.issues.map((issue) => (
          <div
            key={issue.code}
            className="rounded-md border bg-muted/30 p-3 text-sm"
          >
            <p className="font-medium">
              {issue.count.toLocaleString()} {t("records")}:{" "}
              {c.issues[issue.code]?.title ?? issue.message}
            </p>
            <p className="mt-1 text-muted-foreground">
              {c.issues[issue.code]?.action}
            </p>
          </div>
        ))}
        {!report.dataQuality && !!report.missingCostCount && (
          <p className="text-sm text-amber-950">
            {report.missingCostCount} {c.issues.MISSING_COST.title}.{" "}
            {c.issues.MISSING_COST.action}
          </p>
        )}
        {!!report.unpostedCount && (
          <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
            {report.unpostedCount.toLocaleString()} {t("unposted")}
          </p>
        )}
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {summary.map(([label, value]) => (
            <div className="rounded-md border bg-muted/30 p-3" key={label}>
              <p className="text-xs text-muted-foreground">{t(label)}</p>
              <p
                className={`mt-1 font-semibold tabular-nums ${value < 0 ? "text-red-700" : ""}`}
              >
                {money(value)}
              </p>
            </div>
          ))}
        </div>
        {report.comparison && (
          <div className="flex flex-wrap items-center justify-between gap-1 rounded-md bg-muted/40 p-3 text-sm">
            <span>
              {t("previous")} {report.comparison.from} {t("to")}{" "}
              {report.comparison.to} · {money(report.comparison.netProfit)}
            </span>
            <strong
              className={
                report.comparison.change < 0
                  ? "text-red-700"
                  : "text-emerald-800"
              }
            >
              {report.comparison.change > 0 ? "+" : ""}
              {money(report.comparison.change)} {t("change")}
              {report.comparison.changePercent == null
                ? ""
                : ` (${report.comparison.changePercent.toFixed(2)}%)`}
            </strong>
          </div>
        )}
        {report.comparison?.isComplete === false && (
          <p className="text-sm text-amber-950">{t("comparisonWarning")}</p>
        )}
        {sections.map((section) => (
          <section key={section.key} className="space-y-1">
            <h4 className="text-sm font-semibold">{t(section.key)}</h4>
            {section.rows.length === 0 && (
              <p className="text-xs text-muted-foreground">{t("empty")}</p>
            )}
            {section.rows.map((row) => (
              <div
                key={row.id}
                className="flex items-start justify-between gap-2 text-sm"
              >
                {onAccount && !operational ? (
                  <button
                    type="button"
                    className="text-left underline decoration-muted-foreground/40"
                    onClick={() => onAccount(row.id)}
                  >
                    {row.code} · {row.name}
                  </button>
                ) : (
                  <span>
                    {row.code} ·{" "}
                    {lang !== "en" && sourceLabels[row.code]
                      ? t(sourceLabels[row.code])
                      : row.name}
                  </span>
                )}
                <span className="shrink-0 tabular-nums">
                  {money(row.amount)}
                </span>
              </div>
            ))}
            <div className="flex justify-between border-t pt-1 text-sm font-medium">
              <span>
                {t("total")} {t(section.key).toLowerCase()}
              </span>
              <span className="tabular-nums">{money(section.total)}</span>
            </div>
          </section>
        ))}
        <div className="space-y-2 rounded-md border bg-muted/30 p-3 text-sm">
          <div className="flex justify-between gap-2 font-semibold">
            <span>{t("expenseFormula")}</span>
            <span className="shrink-0 whitespace-nowrap tabular-nums">
              {money(report.totalExpense)}
            </span>
          </div>
          <div className="flex justify-between gap-2 font-semibold">
            <span>
              {t(report.netProfit < 0 ? "netLoss" : "netProfit")} (
              {t("netFormula")})
            </span>
            <span
              className={`shrink-0 whitespace-nowrap tabular-nums ${report.netProfit < 0 ? "text-red-700" : "text-emerald-800"}`}
            >
              {money(report.netProfit)}
            </span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {report.grossMargin == null
            ? t("noMargin")
            : `${t("margin")} ${report.grossMargin.toFixed(2)}%.`}
        </p>
        {report.activity && (
          <section className="space-y-2 border-t pt-3 text-sm">
            <h4 className="font-semibold">{t("payments")}</h4>
            <p className="text-xs text-muted-foreground">{t("paymentsNote")}</p>
            {[
              ["saleReceipts", report.activity.saleReceived],
              ["jobReceipts", report.activity.jobsheetReceived],
              ["outstanding", report.activity.jobsheetOutstanding],
              ["advances", report.activity.jobsheetAdvances],
              ["supplier", report.activity.supplierPaid],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-2">
                <span>{t(String(label))}</span>
                <span className="shrink-0 tabular-nums">
                  {money(Number(value))}
                </span>
              </div>
            ))}
            <p className="text-xs text-muted-foreground">
              {t("supplierScope")}:{" "}
              {t(
                report.activity.supplierScope === "All branches"
                  ? "allBranches"
                  : "organisationPayments",
              )}
              .
            </p>
            {report.activity.methods.length > 0 && (
              <details>
                <summary className="cursor-pointer font-medium">
                  {t("methods")}
                </summary>
                <div className="mt-2 space-y-1">
                  {report.activity.methods.map((row) => (
                    <div
                      key={`${row.source}-${row.method}`}
                      className="flex justify-between gap-2"
                    >
                      <span>
                        {row.source} · {row.method}
                      </span>
                      <span className="tabular-nums">{money(row.amount)}</span>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </section>
        )}
        <ProfitLossReview
          key={`${provided.from}-${provided.to}-${provided.dateBasis}-${provided.locationId}`}
          report={report}
          lang={lang}
          onCorrected={corrected}
          base={reviewBase}
        />
      </CardContent>
    </Card>
  );
}
