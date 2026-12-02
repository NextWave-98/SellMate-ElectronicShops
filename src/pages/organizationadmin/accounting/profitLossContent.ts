const getCurrencyCode = () => 'LKR';
import type { Lang } from "@/i18n/translations";

type IssueCopy = { title: string; action: string };
type Content = {
  labels: Record<string, string>;
  issues: Record<string, IssueCopy>;
  guide: [string, string][];
};
export const profitLossContent: Record<Lang, Content> = {
  en: {
    labels: {
      costTotal: 'Original total parts acquisition cost',
      openMapping: "Open Transaction Mapping",
      stockLoss: "Inventory loss",
      jobCost: "Jobsheet parts and product cost",
      restockCost: "Returned stock cost",
      installmentIncome: "Installment interest and late fees",
      title: "Profit & Loss",
      language: "Report language",
      operations: "Operational records (accrual)",
      ledger: "Posted ledger activity",
      created: "Created date",
      updated: "Updated date",
      activity: "Activity / accounting date",
      expenseDateNotice: "Expenses use their selected expense date, even when entered or edited later.",
      allDates: "All dates",
      to: "to",
      income: "Income",
      totalIncome: "Total income",
      direct: "Direct costs",
      gross: "Gross profit",
      operating: "Operating expenses",
      expenses: "Total expenses",
      netProfit: "Net profit",
      netLoss: "Net loss",
      operationsNote:
        "Includes completed sales, delivered courier sales and completed jobsheets, recorded product costs, stock usage and posted expenses. Payments are shown separately below. Available without the Accounting module.",
      provisional:
        "Provisional profit / loss — source records need correction before these totals can be confirmed.",
      ready: "Source checks complete for this selection",
      readyNote:
        "All recorded source values required by these checks are available. This status does not replace checking your original business documents.",
      previous: "Previous period",
      change: "change",
      comparisonWarning:
        "The previous period has missing or invalid source data. This comparison is provisional.",
      empty: "No activity in this group.",
      total: "Total",
      expenseFormula: "Total expenses (direct + operating)",
      netFormula: "income − total expenses",
      margin: "Gross margin",
      noMargin: "Gross margin is available when income is positive.",
      unposted:
        "source records in this period are awaiting posting or review. Check Transaction Mapping before relying on these totals.",
      payments: "Payments & balances",
      paymentsNote:
        "These figures explain money received or paid. Income is recognised when the sale or job is completed. Paying a supplier settles stock purchases and does not add another expense.",
      saleReceipts: "Sale receipts in this period",
      jobReceipts: "Jobsheet receipts in this period",
      outstanding: "Outstanding on jobs completed in this period",
      advances: "Advances received for unfinished jobs",
      supplier: "Supplier payments in this period",
      supplierScope: "Supplier payment scope",
      allBranches: "All branches",
      organisationPayments:
        "Organisation payments are available with All branches",
      methods: "Receipts and supplier payments by method",
      guide: "How this report works",
      guideIntro:
        "Examples and correction steps for this Profit & Loss report. Amounts are LKR; reporting dates use Asia/Colombo.",
      review: "Review & correct source data",
      reviewIntro:
        "Open the exact records, enter a documented historical cost or date, and recalculate. A missing value is not a confirmed zero.",
      reviewButton: "Review records",
      refresh: "Refresh & recheck",
      filter: "Issue to review",
      allIssues: "All issues",
      loading: "Loading…",
      record: "Record",
      type: "Source",
      problem: "What needs attention",
      current: "Recorded value",
      quantity: "Quantity",
      action: "Action",
      notRecorded: "Not recorded",
      invalid: "Invalid value",
      correct: "Enter correction",
      openSource: "Open source module",
      openAccounting: "Open Accounting journals",
      posted: "Already posted: use an accounting adjustment.",
      ownerOnly:
        "An organisation administrator can save corrections. You can review and open the source records.",
      none: "No matching source issues remain. Recheck the report status above.",
      previousPage: "Previous",
      nextPage: "Next",
      page: "Page",
      records: "records",
      editTitle: "Confirm the original source value",
      costPrice: "Original unit cost",
      fifoCostTotal: "Original total stock cost",
      totalCost: "Original total cost",
      totalPrice: "Recorded parts cost",
      restoredCost: "Cost of stock actually returned",
      actualShippingCost: "Confirmed carrier charge",
      completedAt: "Confirmed sale completion date",
      completedDate: "Confirmed job completion date",
      evidence: "Evidence / original document reference",
      evidenceHint:
        "For example: supplier invoice number and line, stock return note, or carrier invoice. Minimum 6 characters.",
      reason: "Reason for this correction",
      reasonHint:
        "Explain what was wrong and how you verified the value. Minimum 10 characters.",
      zero: "I verified from the original documents that this cost really is zero.",
      invoiceDate: "Carrier invoice / confirmed charge date (Sri Lanka time)",
      dateHint: "Enter the confirmed date and time in Sri Lanka time.",
      correctionNote:
        "This corrects the historical source value and records who changed it, the reason and evidence. It does not change current product prices or stock quantities. Posted sources and closed periods require their accounting workflow.",
      save: "Save correction & recalculate",
      cancel: "Cancel",
      saved: "Source corrected. The report has been recalculated.",
      saveError:
        "The correction could not be saved. Check the source, permissions and accounting period, then refresh.",
      loadError:
        "Could not load source records. Check your report permissions and try again.",
      stale:
        "This record may have changed. Refresh the list before trying again.",
      sourceSales: "Sales",
      sourceUsage: "Stock usage",
      sourceJobs: "Jobsheets",
      sourceRefund: "Refund",
      sourceCourier: "Courier",
      sourceExpense: "Expense",
      sourcePayment: "Payment",
      sourceJournal: "Journal",
      sourceInstallment: "Installment",
    },
    issues: {
      MISSING_COST: {
        title: "Original stock or product cost is missing",
        action:
          "Enter the historical cost from its purchase / stock documents. If it really was free, explicitly confirm zero cost with evidence.",
      },
      INVALID_AMOUNT: {
        title: "A source amount is missing or invalid",
        action:
          "Open the original module and correct the amount from the bill or journal. Recalculate the report after saving.",
      },
      MISSING_SALE_ITEMS: {
        title: "A recognised sale has no item records",
        action:
          "Open Sales and restore the actual billed items from the original invoice. Do not add an invented item or guessed cost.",
      },
      MISSING_JOB_DATE: {
        title: "A completed job has no completion date",
        action: "Enter its confirmed completion date from the job record.",
      },
      MISSING_REFUND_COST: {
        title: "Returned stock cost was not recorded",
        action:
          "Enter the original cost of the quantity actually restored. Confirm zero only when no stock cost should be reversed.",
      },
      MISSING_COURIER_COST: {
        title: "A completed shipment has no usable carrier charge",
        action:
          "Enter the actual carrier charge and its confirmed invoice date.",
      },
      DEFERRED_COURIER_COST: {
        title: "A returned shipment charge is awaiting confirmation",
        action:
          "Check the carrier invoice, confirm its charge and invoice date here, then include that documented expense without changing the shipment status.",
      },
      INVALID_RECEIPT: {
        title: "A payment amount needs correction",
        action:
          "Open its source payment record and check the payment evidence. Payments are shown separately from income.",
      },
      EXCESS_RECEIPTS: {
        title: "Receipts exceed the billed amount",
        action:
          "Open the sale and review its receipts against the actual payments. Correct a duplicate through the payment workflow; do not count it as extra income.",
      },
      DELIVERED_LEGACY_SALE: {
        title: "Delivered courier sale still marked draft",
        action:
          "Included once using delivery evidence. Review its sale status in the original module; do not enter a second sale.",
      },
      ESTIMATED_SALE_DATE: {
        title: "A courier sale has no confirmed event timestamp",
        action:
          "Enter the confirmed completion / delivery date. This replaces the estimated activity date and may move the amount to its correct period.",
      },
    },
    guide: [
      [
        "Profit and loss",
        "Total income − direct costs = gross profit. Gross profit − operating expenses = net profit / loss. Example: 2,000 − 1,800 − 20,000 = a loss of 19,800.",
      ],
      [
        "Sales and credit payments",
        "A completed sale is income even when the customer pays later. Receiving that money later does not create the same income again. Pending orders are not completed income.",
      ],
      [
        "Courier example",
        "Product 1,000 + delivery billed to customer 300 = income 1,300. Product cost 600 + actual carrier charge 200 = total costs 800. Net profit is 500 before other expenses. Delivered draft sales are included once. A confirmed carrier invoice can also recognise a returned-shipment charge on its invoice date.",
      ],
      [
        "Jobsheet example",
        "A completed job billed at 8,500 is income of 8,500. If 4,250 was received, receipts are 4,250 and outstanding is 4,250. An advance for an unfinished job is shown separately. Parts billed at 600 with acquisition cost 300 contribute a cost of 300; the customer's selling price is not the acquisition cost.",
      ],
      [
        "Refunds and returned stock",
        "A refund reduces income. Reverse the original stock cost only for stock actually restored, once. New refunds record that cost; historical missing costs can be corrected with the original return evidence.",
      ],
      [
        "Supplier payments and other expenses",
        "Paying for purchased stock is not a second expense: the cost of sold stock is already in direct costs. Rent, transport, recorded losses, usage and recorded provider fees reduce profit as applicable.",
      ],
      [
        "Choosing dates",
        "Created selects the source creation date; Updated selects its last operational update; Activity uses completion, delivery, refund or accounting dates. Use the appropriate activity date for period profit. An estimated historical event date must be confirmed. The previous period has the same number of days.",
      ],
      [
        "How to correct the report",
        "Open Review records, select the issue, and use its exact document number. Enter a documented cost/date, a reason and evidence; save and recheck. Amount errors or missing sale items open their original module. Corrections cannot overwrite posted journals or closed accounting periods.",
      ],
      [
        "When the checks are complete",
        "The status changes after the actual missing values and dates are corrected. A zero cost needs explicit documentary confirmation. No price, cost, receipt or date is guessed to remove a warning. Keep the original business documents for verification.",
      ],
    ],
  },
  si: {
    labels: {
      costTotal: 'Parts මිලදී ගත් මුල් මුළු පිරිවැය',
      openMapping: "Transaction Mapping විවෘත කරන්න",
      stockLoss: "තොග අලාභ",
      jobCost: "Jobsheet parts හා භාණ්ඩ පිරිවැය",
      restockCost: "ආපසු ලැබුණු තොග පිරිවැය",
      installmentIncome: "වාරික පොලී හා ප්‍රමාද ගාස්තු",
      title: "ලාභ හා අලාභ",
      language: "වාර්තාවේ භාෂාව",
      operations: "මෙහෙයුම් වාර්තා අනුව ආදායම් හා වියදම්",
      ledger: "ලෙජරයට ඇතුළත් කළ ගනුදෙනු",
      created: "සෑදූ දිනය",
      updated: "යාවත්කාලීන කළ දිනය",
      activity: "ගනුදෙනු / ගිණුම් දිනය",
      expenseDateNotice: "Expenses ගණන් කරන්නේ තෝරාගත් expense දිනයටයි. පසුව ඇතුළත් කිරීමෙන් ඒවා අද දිනයට මාරු නොවේ.",
      allDates: "සියලු දින",
      to: "සිට",
      income: "ආදායම",
      totalIncome: "මුළු ආදායම",
      direct: "සෘජු පිරිවැය",
      gross: "දළ ලාභය",
      operating: "මෙහෙයුම් වියදම්",
      expenses: "මුළු වියදම්",
      netProfit: "ශුද්ධ ලාභය",
      netLoss: "ශුද්ධ පාඩුව",
      operationsNote:
        "සම්පූර්ණ කළ විකුණුම්, බෙදාදුන් courier විකුණුම්, සම්පූර්ණ කළ jobsheets, සටහන් කළ භාණ්ඩ පිරිවැය, stock භාවිතය සහ වියදම් ඇතුළත් වේ. ලැබුණු හා ගෙවූ මුදල් වෙනම පෙන්වයි. Accounting module එක නොමැතිවත් භාවිත කළ හැකියි.",
      provisional:
        "මෙම ලාභය / පාඩුව තහවුරු කිරීමට මූලාශ්‍ර දත්ත නිවැරදි කළ යුතුයි.",
      ready: "මෙම තේරීමේ මූලාශ්‍ර පරීක්ෂා සම්පූර්ණයි",
      readyNote:
        "මෙම පරීක්ෂාවලට අවශ්‍ය සටහන් කළ දත්ත තිබේ. මුල් ව්‍යාපාරික ලේඛන සමග තහවුරු කිරීමත් අවශ්‍යයි.",
      previous: "පෙර කාලය",
      change: "වෙනස",
      comparisonWarning:
        "පෙර කාලයේ දත්ත අඩුපාඩු තිබෙන නිසා මෙම සැසඳීමත් තවම තහවුරු කර නැහැ.",
      empty: "මෙම කාණ්ඩයේ ගනුදෙනු නැහැ.",
      total: "එකතුව",
      expenseFormula: "මුළු වියදම් (සෘජු + මෙහෙයුම්)",
      netFormula: "ආදායම − මුළු වියදම්",
      margin: "දළ ලාභ ප්‍රතිශතය",
      noMargin: "ආදායම ධන අගයක් වන විට දළ ලාභ ප්‍රතිශතය පෙන්වයි.",
      unposted:
        "ක් තවම ලෙජරයට ඇතුළත් කිරීම හෝ සමාලෝචනය අවශ්‍යයි. අවසන් අගයන් භාවිතයට පෙර Transaction Mapping බලන්න.",
      payments: "ලැබීම්, ගෙවීම් හා ශේෂ",
      paymentsNote:
        "මෙම අගයන් ලැබුණු හා ගෙවූ මුදල් පෙන්වයි. Sale හෝ job එක සම්පූර්ණ වූ විට ආදායම ගණනය වේ. Supplierට ගෙවීම තවත් වියදමක් ලෙස දෙවරක් එකතු නොවේ.",
      saleReceipts: "මෙම කාලයේ sale මුදල් ලැබීම්",
      jobReceipts: "මෙම කාලයේ jobsheet මුදල් ලැබීම්",
      outstanding: "මෙම කාලයේ සම්පූර්ණ කළ jobs වල ලැබිය යුතු මුදල්",
      advances: "තවම සම්පූර්ණ නොකළ jobs සඳහා ලැබුණු අත්තිකාරම්",
      supplier: "මෙම කාලයේ supplier ගෙවීම්",
      supplierScope: "Supplier ගෙවීම් අදාළ පරාසය",
      allBranches: "සියලු ශාඛා",
      organisationPayments: "ආයතනයේ ගෙවීම් බැලීමට සියලු ශාඛා තෝරන්න",
      methods: "මුදල් ක්‍රමය අනුව ලැබීම් හා supplier ගෙවීම්",
      guide: "මෙම වාර්තාව තේරුම් ගන්න",
      guideIntro:
        `ලාභ හා අලාභ ගණනය වන ආකාරය සහ දත්ත නිවැරදි කිරීමේ පියවර. මුදල් ${getCurrencyCode()} වලින් සහ දින ශ්‍රී ලංකා වේලාවෙන් ගනී.`,
      review: "මූලාශ්‍ර දත්ත බලා නිවැරදි කරන්න",
      reviewIntro:
        "අදාළ record එක බලන්න. ලේඛනයෙන් තහවුරු කළ පැරණි පිරිවැය හෝ දිනය ඇතුළත් කර නැවත ගණනය කරන්න. නොදන්නා අගයක් zero අගයක් නොවේ.",
      reviewButton: "Records බලන්න",
      refresh: "නැවත පරීක්ෂා කරන්න",
      filter: "පරීක්ෂා කළ යුතු ගැටලුව",
      allIssues: "සියලු ගැටලු",
      loading: "පූරණය වෙමින්…",
      record: "ලේඛනය",
      type: "මූලාශ්‍රය",
      problem: "නිවැරදි කළ යුතු දේ",
      current: "දැනට සටහන් අගය",
      quantity: "ප්‍රමාණය",
      action: "ක්‍රියාව",
      notRecorded: "සටහන් කර නැහැ",
      invalid: "වැරදි අගයක්",
      correct: "නිවැරදි අගය දෙන්න",
      openSource: "මුල් module එක විවෘත කරන්න",
      openAccounting: "Accounting journals විවෘත කරන්න",
      posted: "දැනටමත් posted. Accounting adjustment එකක් භාවිත කරන්න.",
      ownerOnly:
        "ආයතනයේ administratorට corrections save කළ හැකියි. ඔබට records බලා මුල් module එක විවෘත කළ හැකියි.",
      none: "මෙම තේරීමේ ගැටලු තවදුරටත් නැහැ. ඉහත වාර්තාවේ තත්ත්වයත් බලන්න.",
      previousPage: "පෙර",
      nextPage: "ඊළඟ",
      page: "පිටුව",
      records: "records",
      editTitle: "මුල් ලේඛනයේ අගය තහවුරු කරන්න",
      costPrice: "මුල් ඒකක පිරිවැය",
      fifoCostTotal: "මුල් මුළු stock පිරිවැය",
      totalCost: "මුල් මුළු පිරිවැය",
      totalPrice: "සටහන් කළ parts පිරිවැය",
      restoredCost: "ඇත්තටම ආපසු ලැබුණු stock පිරිවැය",
      actualShippingCost: "තහවුරු කළ courier ගාස්තුව",
      completedAt: "තහවුරු කළ sale completion දිනය",
      completedDate: "තහවුරු කළ job completion දිනය",
      evidence: "තහවුරු කළ ලේඛනයේ විස්තර / අංකය",
      evidenceHint:
        "Supplier invoice අංකය හා line එක, stock return note එක හෝ courier invoice එක. අවම අකුරු 6ක්.",
      reason: "මෙම නිවැරදි කිරීමේ හේතුව",
      reasonHint:
        "වැරැද්ද සහ නිවැරදි අගය තහවුරු කළ ආකාරය ලියන්න. අවම අකුරු 10ක්.",
      zero: "මුල් ලේඛන අනුව මෙම පිරිවැය ඇත්තටම zero බව මම තහවුරු කළා.",
      invoiceDate: "Courier invoice / තහවුරු කළ ගාස්තු දිනය (ශ්‍රී ලංකා වේලාව)",
      dateHint: "තහවුරු කළ දිනය හා වේලාව ශ්‍රී ලංකා වේලාවෙන් දෙන්න.",
      correctionNote:
        "මෙය පැරණි මූලාශ්‍ර අගය නිවැරදි කර වෙනස් කළ අය, හේතුව සහ සාක්ෂිය සටහන් කරයි. අද product මිල හෝ stock ප්‍රමාණය වෙනස් නොකරයි. Posted records සහ closed periods සඳහා accounting ක්‍රමය භාවිත කරන්න.",
      save: "Save කර නැවත ගණනය කරන්න",
      cancel: "අවලංගු කරන්න",
      saved: "මූලාශ්‍රය නිවැරදි කර වාර්තාව නැවත ගණනය කළා.",
      saveError:
        "Save කළ නොහැකියි. Record එක, අවසර සහ accounting period එක බලලා refresh කරන්න.",
      loadError:
        "Records ලබාගත නොහැකියි. Report අවසර පරීක්ෂා කර නැවත උත්සාහ කරන්න.",
      stale: "Record එක වෙනස් වී තිබිය හැකියි. නැවත refresh කර උත්සාහ කරන්න.",
      sourceSales: "විකුණුම්",
      sourceUsage: "Stock භාවිතය",
      sourceJobs: "Jobsheets",
      sourceRefund: "Refund",
      sourceCourier: "Courier",
      sourceExpense: "වියදම",
      sourcePayment: "ගෙවීම",
      sourceJournal: "Journal",
      sourceInstallment: "වාරික",
    },
    issues: {
      MISSING_COST: {
        title: "මුල් stock / භාණ්ඩ පිරිවැය නැහැ",
        action:
          "Purchase හෝ stock ලේඛනයේ පැරණි cost එක දෙන්න. ඇත්තටම නොමිලේ නම් ලේඛනය සමග zero cost බව තහවුරු කරන්න.",
      },
      INVALID_AMOUNT: {
        title: "මූලාශ්‍ර මුදල් අගයක් නැහැ හෝ වැරදියි",
        action:
          "මුල් module එකේ bill හෝ journal එක අනුව අගය නිවැරදි කර නැවත වාර්තාව ගන්න.",
      },
      MISSING_SALE_ITEMS: {
        title: "ගණනය කළ sale එකක item records නැහැ",
        action:
          "Sales වල මුල් invoice එක අනුව ඇත්ත items නැවත සටහන් කරන්න. උපකල්පිත item හෝ cost දාන්න එපා.",
      },
      MISSING_JOB_DATE: {
        title: "සම්පූර්ණ කළ job එකේ completion දිනය නැහැ",
        action: "Job ලේඛනයෙන් තහවුරු කළ completion දිනය දෙන්න.",
      },
      MISSING_REFUND_COST: {
        title: "ආපසු ලැබුණු stock පිරිවැය සටහන් වී නැහැ",
        action:
          "ඇත්තටම stock එකට ලැබුණු ප්‍රමාණයේ මුල් cost එක දෙන්න. Cost reversal නොකළ යුතු බව තහවුරු නම් පමණක් zero දෙන්න.",
      },
      MISSING_COURIER_COST: {
        title: "සම්පූර්ණ කළ shipment එකේ courier ගාස්තුව නැහැ",
        action: "Actual courier ගාස්තුව සහ තහවුරු කළ invoice දිනය දෙන්න.",
      },
      DEFERRED_COURIER_COST: {
        title: "ආපසු එන shipment ගාස්තුව තහවුරු කළ යුතුයි",
        action:
          "Carrier invoice එක බලලා ගාස්තුව හා invoice දිනය මෙතැනින් තහවුරු කරන්න. Shipment status වෙනස් නොකර එම වියදම ඇතුළත් කළ හැකියි.",
      },
      INVALID_RECEIPT: {
        title: "ගෙවීම් අගයක් නිවැරදි කළ යුතුයි",
        action:
          "මුල් payment record එක විවෘත කර ගෙවීමේ ලේඛනය අනුව නිවැරදි කරන්න. මුදල් ලැබීම් ආදායමෙන් වෙනම පෙන්වයි.",
      },
      EXCESS_RECEIPTS: {
        title: "මුදල් ලැබීම් bill එකට වඩා වැඩියි",
        action:
          "Sale එකේ receipts ඇත්ත ගෙවීම් සමග සසඳන්න. Duplicate එකක් නම් payment ක්‍රමයෙන් නිවැරදි කරන්න; අලුත් income ලෙස ගන්න එපා.",
      },
      DELIVERED_LEGACY_SALE: {
        title: "බෙදාදුන් courier sale එක තවම draft",
        action:
          "Delivery සාක්ෂියෙන් එක වරක් ඇතුළත් කර තිබේ. මුල් module එකේ status එක බලන්න; දෙවැනි sale එකක් දාන්න එපා.",
      },
      ESTIMATED_SALE_DATE: {
        title: "Courier sale එකේ තහවුරු කළ දිනය නැහැ",
        action:
          "තහවුරු කළ completion / delivery දිනය දෙන්න. එවිට උපකල්පිත activity දිනය වෙනුවට නිවැරදි period එකට අගය යා හැකියි.",
      },
    },
    guide: [
      [
        "ලාභය ගණනය කරන ආකාරය",
        "මුළු ආදායම − සෘජු පිරිවැය = දළ ලාභය. දළ ලාභය − මෙහෙයුම් වියදම් = ශුද්ධ ලාභය / පාඩුව. 2,000 − 1,800 − 20,000 = 19,800ක පාඩුවක්.",
      ],
      [
        "විකුණුම් හා ණය ගෙවීම්",
        "සම්පූර්ණ කළ sale එකක් customer පසුව ගෙවුවත් income වේ. පසුව මුදල් ලැබෙන විට එම ආදායම නැවත එකතු නොවේ. තවම සම්පූර්ණ නොකළ order එක ආදායම නොවේ.",
      ],
      [
        "Courier උදාහරණය",
        "භාණ්ඩය 1,000 + customerට delivery ගාස්තුව 300 = ආදායම 1,300. භාණ්ඩ පිරිවැය 600 + actual courier ගාස්තුව 200 = මුළු පිරිවැය 800. වෙනත් වියදම් නැති නම් ලාභය 500යි. Delivered draft sale එක එක වරක් ගනී. Return shipment එකකත් තහවුරු කළ carrier invoice අනුව එහි invoice දිනයට වියදම ගත හැකියි.",
      ],
      [
        "Jobsheet උදාහරණය",
        "සම්පූර්ණ කළ job bill එක 8,500 නම් income 8,500යි. ලැබුණේ 4,250 නම් receipts 4,250 සහ outstanding 4,250යි. තවම සම්පූර්ණ නොකළ job එකක advance වෙනම පෙන්වයි. Customerට parts සඳහා 600ක් අය කළත් ඒවා මිලදී ගත් පිරිවැය 300 නම් report එකේ cost වන්නේ 300යි. විකුණුම් මිල මිලදී ගැනීමේ පිරිවැය නොවේ.",
      ],
      [
        "Refund හා ආපසු ලැබුණු stock",
        "Refund එක ආදායම අඩු කරයි. ඇත්තටම stock එකට ආපසු ලැබුණු ප්‍රමාණයේ මුල් cost එක පමණක්, එක වරක් reverse කරයි. අලුත් refunds ඒ cost එක save කරයි. පැරණි missing cost මුල් return ලේඛනයෙන් නිවැරදි කළ හැකියි.",
      ],
      [
        "Supplier ගෙවීම් හා වෙනත් වියදම්",
        "මිලදී ගත් stock සඳහා supplierට ගෙවීම දෙවැනි වියදමක් නොවේ; විකිණූ stock cost දැනටමත් සෘජු පිරිවැයට ඇතුළත්ය. Rent, transport, stock loss, භාවිතය සහ සටහන් කළ provider fees අදාළ පරිදි profit අඩු කරයි.",
      ],
      [
        "දිනය තේරීම",
        "Created යනු record එක හදා ඇති දිනයයි. Updated යනු අවසන් මෙහෙයුම් update දිනයයි. Activity යනු completion, delivery, refund හෝ accounting දිනයයි. කාලයට අදාළ profit සඳහා නිවැරදි activity date භාවිත කරන්න. නොදන්නා පැරණි event date තහවුරු කළ යුතුයි. පෙර period එකේ දින ගණන මෙම period එකට සමානයි.",
      ],
      [
        "වාර්තාව නිවැරදි කරන පියවර",
        "Records බලන්න තෝරා අදාළ ගැටලුව සහ document අංකය බලන්න. ලේඛනයෙන් cost/date දෙන්න, හේතුව හා සාක්ෂිය ලියා save කර නැවත පරීක්ෂා කරන්න. වැරදි amounts හෝ නැති sale items මුල් module එකෙන් නිවැරදි කරන්න. Posted journals හා closed periods සෘජුව වෙනස් කළ නොහැකියි.",
      ],
      [
        "පරීක්ෂා සම්පූර්ණ වන විට",
        "ඇත්ත missing values හා dates නිවැරදි වූ පසු status එක වෙනස් වේ. Zero cost එකක් නම් ලේඛනයෙන් තහවුරු කළ යුතුයි. Warning ඉවත් කිරීමට price, cost, receipt හෝ date උපකල්පනය නොකරයි. මුල් ව්‍යාපාරික ලේඛන තහවුරු කිරීමට තබාගන්න.",
      ],
    ],
  },
  ta: {
    labels: {
      costTotal: 'உதிரிப்பாகங்களின் அசல் மொத்தக் கொள்முதல் செலவு',
      openMapping: "Transaction Mapping ஐத் திறக்கவும்",
      stockLoss: "இருப்பு இழப்பு",
      jobCost: "பணித்தாள் உதிரிப்பாகங்கள் மற்றும் பொருள் செலவு",
      restockCost: "திரும்பிய இருப்பின் செலவு",
      installmentIncome: "தவணை வட்டி மற்றும் தாமதக் கட்டணங்கள்",
      title: "இலாபம் மற்றும் நட்டம்",
      language: "அறிக்கையின் மொழி",
      operations: "செயற்பாட்டுப் பதிவுகளின்படி வருமானம் மற்றும் செலவுகள்",
      ledger: "பேரேட்டில் பதியப்பட்ட பரிவர்த்தனைகள்",
      created: "உருவாக்கிய தேதி",
      updated: "புதுப்பித்த தேதி",
      activity: "பரிவர்த்தனை / கணக்கியல் தேதி",
      expenseDateNotice: "செலவுகள் தேர்ந்தெடுத்த செலவுத் தேதியில் கணக்கிடப்படும்; பின்னர் பதிவு செய்தாலும் திருத்தினாலும் இன்றைய நாளுக்கு மாறாது.",
      allDates: "அனைத்து தேதிகளும்",
      to: "முதல்",
      income: "வருமானம்",
      totalIncome: "மொத்த வருமானம்",
      direct: "நேரடிச் செலவுகள்",
      gross: "மொத்த இலாபம்",
      operating: "இயக்கச் செலவுகள்",
      expenses: "மொத்தச் செலவுகள்",
      netProfit: "நிகர இலாபம்",
      netLoss: "நிகர நட்டம்",
      operationsNote:
        "முடிக்கப்பட்ட விற்பனைகள், விநியோகிக்கப்பட்ட கூரியர் விற்பனைகள், முடிக்கப்பட்ட பணிகள், பதிவான பொருள் அடக்கவிலை, இருப்புப் பயன்பாடு மற்றும் செலவுகள் சேர்க்கப்படும். பண வரவுகளும் கொடுப்பனவுகளும் தனியாகக் காட்டப்படும். Accounting வசதி இல்லாமலும் பயன்படுத்தலாம்.",
      provisional:
        "இந்த இலாபம் / நட்டத்தை உறுதிப்படுத்த மூலத் தரவுகளைத் திருத்த வேண்டும்.",
      ready: "இந்தத் தெரிவுக்கான மூலத் தரவுச் சோதனைகள் நிறைவடைந்தன",
      readyNote:
        "இந்தச் சோதனைகளுக்குத் தேவையான பதிவான தரவுகள் உள்ளன. அசல் வணிக ஆவணங்களுடன் சரிபார்ப்பதும் அவசியம்.",
      previous: "முந்தைய காலம்",
      change: "மாற்றம்",
      comparisonWarning:
        "முந்தைய காலத்தின் தரவுகளில் குறைபாடுகள் உள்ளன. இந்த ஒப்பீடும் இன்னும் உறுதிப்படுத்தப்படவில்லை.",
      empty: "இந்தப் பிரிவில் பரிவர்த்தனைகள் இல்லை.",
      total: "மொத்தம்",
      expenseFormula: "மொத்தச் செலவுகள் (நேரடி + இயக்கம்)",
      netFormula: "வருமானம் − மொத்தச் செலவுகள்",
      margin: "மொத்த இலாப வீதம்",
      noMargin:
        "வருமானம் நேர்மறையாக இருக்கும்போது மொத்த இலாப வீதம் காட்டப்படும்.",
      unposted:
        "மூலப் பதிவுகள் இன்னும் பதியப்பட அல்லது மீளாய்வு செய்யப்பட வேண்டும். இறுதி முடிவுகளுக்கு முன் Transaction Mapping ஐப் பார்க்கவும்.",
      payments: "பண வரவுகள், கொடுப்பனவுகள் மற்றும் மீதிகள்",
      paymentsNote:
        "இந்தத் தொகைகள் கிடைத்த மற்றும் செலுத்திய பணத்தைக் காட்டுகின்றன. விற்பனை அல்லது பணி முடிந்தபோது வருமானம் கணக்கிடப்படும். வழங்குநருக்குச் செலுத்துவது மீண்டும் ஒரு செலவாகச் சேராது.",
      saleReceipts: "இந்தக் கால விற்பனைப் பண வரவுகள்",
      jobReceipts: "இந்தக் கால பணித்தாள் பண வரவுகள்",
      outstanding: "இந்தக் காலத்தில் முடித்த பணிகளுக்குக் கிடைக்க வேண்டிய மீதி",
      advances: "முடிக்காத பணிகளுக்குக் கிடைத்த முற்பணங்கள்",
      supplier: "இந்தக் கால வழங்குநர் கொடுப்பனவுகள்",
      supplierScope: "வழங்குநர் கொடுப்பனவுகளின் வரம்பு",
      allBranches: "அனைத்துக் கிளைகளும்",
      organisationPayments:
        "நிறுவனக் கொடுப்பனவுகளுக்கு அனைத்துக் கிளைகளையும் தெரிவுசெய்யவும்",
      methods: "பண முறையின்படி வரவுகளும் வழங்குநர் கொடுப்பனவுகளும்",
      guide: "இந்த அறிக்கையைப் புரிந்துகொள்ளுங்கள்",
      guideIntro:
        `இலாபம் / நட்டம் கணக்கிடப்படும் விதமும் தரவுத் திருத்தப் படிகளும். தொகைகள் ${getCurrencyCode()} இலும் தேதிகள் இலங்கை நேரத்திலும் உள்ளன.`,
      review: "மூலத் தரவுகளைப் பார்த்துத் திருத்துங்கள்",
      reviewIntro:
        "சரியான பதிவைத் திறந்து ஆவணத்தால் உறுதிப்படுத்திய பழைய செலவு அல்லது தேதியை உள்ளிட்டு மீண்டும் கணக்கிடுங்கள். தெரியாத தொகை உறுதியான பூச்சியம் அல்ல.",
      reviewButton: "பதிவுகளைப் பார்க்கவும்",
      refresh: "மீண்டும் சரிபார்க்கவும்",
      filter: "சரிபார்க்க வேண்டிய பிரச்சினை",
      allIssues: "அனைத்துப் பிரச்சினைகளும்",
      loading: "ஏற்றப்படுகிறது…",
      record: "ஆவணம்",
      type: "மூலம்",
      problem: "கவனிக்க வேண்டியது",
      current: "பதிவான மதிப்பு",
      quantity: "அளவு",
      action: "செயல்",
      notRecorded: "பதிவாகவில்லை",
      invalid: "தவறான மதிப்பு",
      correct: "திருத்தத்தை உள்ளிடவும்",
      openSource: "மூலப் பகுதியைத் திறக்கவும்",
      openAccounting: "Accounting journals ஐத் திறக்கவும்",
      posted:
        "ஏற்கனவே பதியப்பட்டது: கணக்கியல் திருத்தப் பதிவைப் பயன்படுத்தவும்.",
      ownerOnly:
        "நிறுவன நிர்வாகியால் திருத்தங்களைச் சேமிக்க முடியும். நீங்கள் பதிவுகளைப் பார்த்து மூலப் பகுதியைத் திறக்கலாம்.",
      none: "இந்தத் தெரிவில் பொருந்தும் பிரச்சினைகள் இல்லை. மேலுள்ள அறிக்கையின் நிலையையும் பார்க்கவும்.",
      previousPage: "முந்தைய",
      nextPage: "அடுத்த",
      page: "பக்கம்",
      records: "பதிவுகள்",
      editTitle: "அசல் ஆவணத்தின் மதிப்பை உறுதிப்படுத்துங்கள்",
      costPrice: "அசல் அலகு அடக்கவிலை",
      fifoCostTotal: "அசல் மொத்த இருப்புச் செலவு",
      totalCost: "அசல் மொத்தச் செலவு",
      totalPrice: "பதிவான உதிரிப்பாகச் செலவு",
      restoredCost: "உண்மையில் திரும்பிய இருப்பின் செலவு",
      actualShippingCost: "உறுதிப்படுத்திய கூரியர் கட்டணம்",
      completedAt: "உறுதிப்படுத்திய விற்பனை முடிவுத் தேதி",
      completedDate: "உறுதிப்படுத்திய பணி முடிவுத் தேதி",
      evidence: "ஆதாரம் / அசல் ஆவணக் குறிப்பு",
      evidenceHint:
        "வழங்குநர் விலைப்பட்டியல் எண் மற்றும் வரி, இருப்புத் திருப்புக் குறிப்பு அல்லது கூரியர் விலைப்பட்டியல். குறைந்தது 6 எழுத்துகள்.",
      reason: "இந்தத் திருத்தத்திற்கான காரணம்",
      reasonHint:
        "எது தவறு, சரியான மதிப்பை எவ்வாறு சரிபார்த்தீர்கள் என்பதை எழுதுங்கள். குறைந்தது 10 எழுத்துகள்.",
      zero: "அசல் ஆவணங்களின்படி இந்தச் செலவு உண்மையில் பூச்சியம் என்பதை உறுதிப்படுத்தினேன்.",
      invoiceDate:
        "கூரியர் விலைப்பட்டியல் / உறுதிப்படுத்திய கட்டணத் தேதி (இலங்கை நேரம்)",
      dateHint:
        "உறுதிப்படுத்திய தேதியையும் நேரத்தையும் இலங்கை நேரத்தில் உள்ளிடவும்.",
      correctionNote:
        "இது பழைய மூல மதிப்பைத் திருத்தி, மாற்றியவர், காரணம் மற்றும் ஆதாரத்தைப் பதிவு செய்கிறது. இன்றைய பொருள் விலையையோ இருப்பின் அளவையோ மாற்றாது. பதியப்பட்ட பதிவுகளுக்கும் மூடப்பட்ட காலங்களுக்கும் கணக்கியல் முறையைப் பயன்படுத்தவும்.",
      save: "சேமித்து மீண்டும் கணக்கிடவும்",
      cancel: "ரத்து",
      saved: "மூலப் பதிவு திருத்தப்பட்டு அறிக்கை மீண்டும் கணக்கிடப்பட்டது.",
      saveError:
        "திருத்தத்தைச் சேமிக்க முடியவில்லை. பதிவு, அனுமதி மற்றும் கணக்கியல் காலத்தைச் சரிபார்த்து மீண்டும் புதுப்பிக்கவும்.",
      loadError:
        "பதிவுகளை ஏற்ற முடியவில்லை. அறிக்கை அனுமதியைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.",
      stale:
        "பதிவு மாறியிருக்கலாம். பட்டியலைப் புதுப்பித்து மீண்டும் முயற்சிக்கவும்.",
      sourceSales: "விற்பனை",
      sourceUsage: "இருப்புப் பயன்பாடு",
      sourceJobs: "பணித்தாள்கள்",
      sourceRefund: "பணமீட்பு",
      sourceCourier: "கூரியர்",
      sourceExpense: "செலவு",
      sourcePayment: "கொடுப்பனவு",
      sourceJournal: "பேரேட்டுப் பதிவு",
      sourceInstallment: "தவணை",
    },
    issues: {
      MISSING_COST: {
        title: "அசல் இருப்பு / பொருள் அடக்கவிலை இல்லை",
        action:
          "கொள்முதல் அல்லது இருப்பு ஆவணத்திலுள்ள பழைய செலவை உள்ளிடுங்கள். உண்மையில் இலவசமானால் ஆதாரத்துடன் பூச்சியச் செலவை உறுதிப்படுத்துங்கள்.",
      },
      INVALID_AMOUNT: {
        title: "மூலத் தொகை இல்லை அல்லது தவறாக உள்ளது",
        action:
          "அசல் பகுதியைத் திறந்து விலைப்பட்டியல் அல்லது பேரேட்டின்படி தொகையைத் திருத்தி அறிக்கையை மீண்டும் கணக்கிடுங்கள்.",
      },
      MISSING_SALE_ITEMS: {
        title: "கணக்கிடப்பட்ட விற்பனையில் பொருள் பதிவுகள் இல்லை",
        action:
          "Sales இல் அசல் விலைப்பட்டியலின்படி உண்மையான பொருட்களைப் பதிவு செய்யுங்கள். ஊகித்த பொருளையோ செலவையோ சேர்க்க வேண்டாம்.",
      },
      MISSING_JOB_DATE: {
        title: "முடிக்கப்பட்ட பணியின் முடிவுத் தேதி இல்லை",
        action:
          "பணிப் பதிவிலிருந்து உறுதிப்படுத்திய முடிவுத் தேதியை உள்ளிடுங்கள்.",
      },
      MISSING_REFUND_COST: {
        title: "திரும்பிய இருப்பின் செலவு பதிவாகவில்லை",
        action:
          "உண்மையில் இருப்பிற்குத் திரும்பிய அளவின் அசல் செலவை உள்ளிடுங்கள். செலவை மீளக்கழிக்கக் கூடாது என்பதை உறுதிப்படுத்தினால் மட்டும் பூச்சியம் அளிக்கவும்.",
      },
      MISSING_COURIER_COST: {
        title: "முடிக்கப்பட்ட அனுப்பலின் கூரியர் கட்டணம் இல்லை",
        action:
          "உண்மையான கூரியர் கட்டணத்தையும் உறுதிப்படுத்திய விலைப்பட்டியல் தேதியையும் உள்ளிடுங்கள்.",
      },
      DEFERRED_COURIER_COST: {
        title: "திரும்பும் அனுப்பலின் கட்டணத்தை உறுதிப்படுத்த வேண்டும்",
        action:
          "கூரியர் விலைப்பட்டியலைச் சரிபார்த்து கட்டணத்தையும் தேதியையும் இங்கே உறுதிப்படுத்துங்கள். அனுப்பலின் நிலையை மாற்றாமல் ஆவணப்படுத்திய செலவைச் சேர்க்கலாம்.",
      },
      INVALID_RECEIPT: {
        title: "கொடுப்பனவுத் தொகையைத் திருத்த வேண்டும்",
        action:
          "மூலக் கொடுப்பனவுப் பதிவைத் திறந்து பண ஆதாரத்துடன் சரிபார்க்கவும். பண வரவுகள் வருமானத்திலிருந்து தனியாகக் காட்டப்படும்.",
      },
      EXCESS_RECEIPTS: {
        title: "பண வரவுகள் விலைப்பட்டியல் தொகையை விட அதிகம்",
        action:
          "விற்பனையின் வரவுகளை உண்மையான கொடுப்பனவுகளுடன் ஒப்பிடுங்கள். நகல் பதிவை அதன் கொடுப்பனவு முறையில் திருத்துங்கள்; கூடுதல் வருமானமாகக் கணக்கிட வேண்டாம்.",
      },
      DELIVERED_LEGACY_SALE: {
        title: "விநியோகித்த கூரியர் விற்பனை இன்னும் draft நிலையில் உள்ளது",
        action:
          "விநியோக ஆதாரத்தால் ஒருமுறை சேர்க்கப்பட்டுள்ளது. அசல் பகுதியில் நிலையைச் சரிபார்க்கவும்; இரண்டாவது விற்பனையை உருவாக்க வேண்டாம்.",
      },
      ESTIMATED_SALE_DATE: {
        title: "கூரியர் விற்பனைக்கு உறுதியான நிகழ்வுத் தேதி இல்லை",
        action:
          "உறுதிப்படுத்திய முடிவு / விநியோகத் தேதியை உள்ளிடுங்கள். மதிப்பிட்ட தேதி மாற்றப்பட்டு தொகை சரியான காலத்திற்கு நகரலாம்.",
      },
    },
    guide: [
      [
        "இலாபம் கணக்கிடும் முறை",
        "மொத்த வருமானம் − நேரடிச் செலவுகள் = மொத்த இலாபம். மொத்த இலாபம் − இயக்கச் செலவுகள் = நிகர இலாபம் / நட்டம். 2,000 − 1,800 − 20,000 = 19,800 நட்டம்.",
      ],
      [
        "விற்பனை மற்றும் கடன் கொடுப்பனவுகள்",
        "வாடிக்கையாளர் பின்னர் செலுத்தினாலும் முடிக்கப்பட்ட விற்பனை வருமானமாகும். அந்தப் பணம் பின்னர் கிடைக்கும்போது அதே வருமானம் மீண்டும் சேராது. முடிக்காத ஆர்டர் முடிக்கப்பட்ட வருமானமல்ல.",
      ],
      [
        "கூரியர் எடுத்துக்காட்டு",
        "பொருள் 1,000 + வாடிக்கையாளரிடம் அறவிட்ட விநியோகக் கட்டணம் 300 = வருமானம் 1,300. பொருள் செலவு 600 + உண்மையான கூரியர் கட்டணம் 200 = மொத்தச் செலவு 800. மற்ற செலவுகளுக்கு முன் இலாபம் 500. விநியோகித்த draft விற்பனை ஒருமுறை சேரும். திரும்பிய அனுப்பலின் உறுதியான கூரியர் விலைப்பட்டியலின்படி அதன் தேதியில் செலவைச் சேர்க்கலாம்.",
      ],
      [
        "பணித்தாள் எடுத்துக்காட்டு",
        "முடிக்கப்பட்ட பணியின் விலைப்பட்டியல் 8,500 என்றால் வருமானம் 8,500. கிடைத்தது 4,250 என்றால் வரவு 4,250, கிடைக்க வேண்டிய மீதி 4,250. முடிக்காத பணியின் முற்பணம் தனியாகக் காட்டப்படும். உதிரிப்பாகத்திற்கு 600 அறவிட்டாலும் அதன் கொள்முதல் செலவு 300 என்றால் அறிக்கையின் செலவு 300 மட்டுமே. விற்பனை விலை கொள்முதல் செலவல்ல.",
      ],
      [
        "பணமீட்பு மற்றும் திரும்பிய இருப்பு",
        "பணமீட்பு வருமானத்தைக் குறைக்கும். உண்மையில் திரும்பிய இருப்பின் அசல் செலவை மட்டும் ஒருமுறை மீளக்கழிக்கவும். புதிய பணமீட்புகள் அந்தச் செலவைப் பதிவு செய்கின்றன. பழைய விடுபட்ட செலவை அசல் திருப்பு ஆவணத்தின்படி திருத்தலாம்.",
      ],
      [
        "வழங்குநர் கொடுப்பனவுகள் மற்றும் பிற செலவுகள்",
        "வாங்கிய இருப்புக்கான கொடுப்பனவு இரண்டாவது செலவல்ல; விற்ற இருப்பின் செலவு நேரடிச் செலவில் ஏற்கனவே உள்ளது. வாடகை, போக்குவரத்து, இருப்பு இழப்பு, பயன்பாடு மற்றும் பதிவான சேவைக் கட்டணங்கள் பொருத்தமாக இலாபத்தைக் குறைக்கும்.",
      ],
      [
        "தேதியைத் தெரிவுசெய்தல்",
        "Created என்பது உருவாக்கிய தேதி. Updated என்பது கடைசி செயற்பாட்டுப் புதுப்பிப்பு. Activity என்பது முடிவு, விநியோகம், பணமீட்பு அல்லது கணக்கியல் தேதி. கால இலாபத்திற்கு சரியான நிகழ்வுத் தேதியைப் பயன்படுத்துங்கள். தெரியாத பழைய நிகழ்வுத் தேதியை உறுதிப்படுத்த வேண்டும். முந்தைய காலத்திலும் இதே எண்ணிக்கையான நாட்கள் உள்ளன.",
      ],
      [
        "அறிக்கையைத் திருத்தும் படிகள்",
        "பதிவுகளைத் திறந்து பிரச்சினையையும் சரியான ஆவண எண்ணையும் பார்க்கவும். ஆதாரப்படுத்திய செலவு / தேதி, காரணம் மற்றும் ஆவணக் குறிப்பை உள்ளிட்டு சேமித்துச் சரிபார்க்கவும். தவறான தொகைகள் அல்லது விடுபட்ட பொருட்களை அசல் பகுதியில் திருத்தவும். பதியப்பட்ட பேரேட்டையும் மூடப்பட்ட காலங்களையும் நேரடியாக மாற்ற முடியாது.",
      ],
      [
        "சோதனைகள் நிறைவடையும் போது",
        "உண்மையான விடுபட்ட மதிப்புகளும் தேதிகளும் திருத்தப்பட்டதும் நிலை மாறும். பூச்சியச் செலவுக்கு வெளிப்படையான ஆவண உறுதிப்படுத்தல் தேவை. எச்சரிக்கையை நீக்குவதற்காக விலை, செலவு, வரவு அல்லது தேதியை ஊகிக்கமாட்டோம். சரிபார்ப்பிற்கு அசல் வணிக ஆவணங்களை வைத்திருங்கள்.",
      ],
    ],
  },
};
