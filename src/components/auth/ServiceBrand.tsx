interface ServiceBrandProps {
  className?: string;
}

export function ServiceBrand({ className = '' }: ServiceBrandProps) {
  return <img
    src="/sellmate-rental-services-logo.png"
    alt="SellMate — Rental & Services Management"
    width={2171}
    height={724}
    className={`h-auto object-contain ${className}`}
    decoding="async"
  />;
}
