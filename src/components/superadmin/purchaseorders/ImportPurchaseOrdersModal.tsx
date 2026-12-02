import ImportCsvModal from '@/components/common/ImportCsvModal';
import usePurchaseOrder from '@/hooks/usePurchaseOrder';
import { getCurrencyCode } from '@/utils/regionalRuntime';

const template = () => [
  'order_reference,supplier_code,order_date,product_code,quantity,unit_price,expected_date,tax_rate,discount_percent,currency',
  `OLD-001,SUP-001,2025-08-15,PROD-001,2,9010.00,2025-08-20,,,${getCurrencyCode()}`,
  `OLD-001,SUP-001,2025-08-15,PROD-002,1,2500.00,2025-08-20,,,${getCurrencyCode()}`,
].join('\r\n');

interface ImportPurchaseOrdersModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function ImportPurchaseOrdersModal({ onClose, onSuccess }: ImportPurchaseOrdersModalProps) {
  const { importPurchaseOrders } = usePurchaseOrder();
  return (
    <ImportCsvModal
      title="Import Past Purchase Orders"
      description="Upload up to 500 item rows. Each order gets a PO number and is saved as a draft with its original order date."
      instructions={[
        'Replace the sample supplier and product codes with codes from this organization.',
        'Use a unique reference for each order. Repeat its reference, supplier code and dates on every item row.',
        'Use YYYY-MM-DD for dates. Expected date, tax rate and discount percent are optional.',
        `Amounts must use ${getCurrencyCode()} with a decimal point (1234.56), without currency symbols. No FX conversion.`,
      ]}
      template={template()}
      filename="purchase-orders-template.csv"
      submitLabel="Import Orders"
      submit={importPurchaseOrders}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
