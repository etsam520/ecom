import { dealerInitials } from "@/lib/dealers";

export default function DealerAvatar({
  dealer,
  className = "h-12 w-12",
  textClassName = "text-sm",
}: {
  dealer: { name: string; logoUrl?: string | null };
  className?: string;
  textClassName?: string;
}) {
  const logo = dealer.logoUrl && (dealer.logoUrl.startsWith("/") || /^https?:\/\//i.test(dealer.logoUrl)) ? dealer.logoUrl : "";
  if (logo) {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden border border-rule bg-white ${className}`}>
        <img src={logo} alt={`${dealer.name} logo`} className="h-full w-full object-contain p-1.5" loading="lazy" />
      </span>
    );
  }
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-ink font-manrope font-bold text-white ${textClassName} ${className}`}
      aria-hidden="true"
    >
      {dealerInitials(dealer.name)}
    </span>
  );
}
