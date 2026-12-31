import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import StatusPill from "@/components/StatusPill";
import DealerAdminControls from "@/components/admin/DealerAdminControls";
import DealerVisibilityForm from "@/components/admin/DealerVisibilityForm";
import {
  DEALER_VISIBILITY_COPY,
  DEALER_VISIBILITY_FIELDS,
  normalizeVisibility,
  visibilityOverrideFields,
} from "@/lib/catalog";
import { dealerVisibility } from "@/lib/dealers";
import { formatRelative } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Dealer visibility",
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminDealerVisibilityPage({ params }: PageProps) {
  const { id } = await params;
  const dealer = await prisma.dealer.findUnique({
    where: { id },
    include: {
      user: { select: { email: true } },
      _count: { select: { quotes: true, recipients: true } },
    },
  });
  if (!dealer) notFound();

  const baseVisibility = normalizeVisibility(dealer.visibility);
  const effectiveVisibility = dealerVisibility(dealer);
  const overrideFields = visibilityOverrideFields(dealer.adminVisibility);
  const hiddenFields = DEALER_VISIBILITY_FIELDS.filter((field) => !effectiveVisibility[field]);
  const hiddenBaseFields = DEALER_VISIBILITY_FIELDS.filter((field) => !baseVisibility[field]);

  return (
    <div>
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-ink-soft" aria-label="Breadcrumb">
        <Link href="/admin/dealers" className="hover:text-ink">
          Dealers
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate font-semibold text-ink">{dealer.name}</span>
      </nav>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <span className="kicker">Dealer visibility</span>
          <h1 className="display mt-2 text-[clamp(26px,3vw,36px)]">{dealer.name}</h1>
          <p className="lead mt-2 max-w-2xl">
            Control which dealer information is displayed to buyers on FirmExpo Ecom. Hidden fields
            are removed from the public profile, dealer directory search, category listings and
            structured data.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
            <StatusPill status={dealer.source} />
            <StatusPill status={dealer.tier} />
            {dealer.isActive ? (
              <span className="badge badge-green">Active</span>
            ) : (
              <span className="badge badge-red">Inactive</span>
            )}
            {dealer.sourceStatus && <span>Source status: {dealer.sourceStatus}</span>}
            {dealer.lastSyncedAt && <span>· Synced {formatRelative(dealer.lastSyncedAt)}</span>}
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Link href={`/dealers/${dealer.id}`} className="btn btn-outline btn-sm" target="_blank">
            Preview public profile ↗
          </Link>
          <DealerAdminControls
            dealerId={dealer.id}
            dealerName={dealer.name}
            tier={dealer.tier}
            isActive={dealer.isActive}
          />
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <DealerVisibilityForm
            dealerId={dealer.id}
            dealerName={dealer.name}
            initial={effectiveVisibility}
            baseVisibility={baseVisibility}
            hasSavedOverride={overrideFields.length > 0}
          />
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-24 lg:self-start">
          <div className="card card-pad">
            <h3 className="text-sm font-semibold text-ink">Current public view</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
              {hiddenFields.length === 0
                ? `All ${DEALER_VISIBILITY_FIELDS.length} profile fields are shown to buyers.`
                : `${hiddenFields.length} of ${DEALER_VISIBILITY_FIELDS.length} profile fields are hidden from buyers.`}
            </p>
            {hiddenFields.length > 0 && (
              <ul className="mt-2 flex flex-col gap-1 text-xs text-ink-soft">
                {hiddenFields.map((field) => (
                  <li key={field}>• {DEALER_VISIBILITY_COPY[field].label}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="card card-pad">
            <h3 className="text-sm font-semibold text-ink">How overrides work</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
              {dealer.source === "FIRMEXPO"
                ? "This dealer is synced from firmexpo.com. The sync refreshes the base visibility settings, but admin overrides saved here survive every sync."
                : "This dealer's own profile visibility is the base setting. Admin overrides saved here take priority over dealer changes."}{" "}
              Fields you leave matching the base follow the{" "}
              {dealer.source === "FIRMEXPO" ? "synced" : "dealer"} settings automatically.
            </p>
            <p className="mt-2 text-xs text-ink-soft">
              Base visibility: {DEALER_VISIBILITY_FIELDS.length - hiddenBaseFields.length} of{" "}
              {DEALER_VISIBILITY_FIELDS.length} fields shown
              {overrideFields.length > 0
                ? ` · ${overrideFields.length} admin override${overrideFields.length === 1 ? "" : "s"} active`
                : " · no admin overrides"}
              .
            </p>
          </div>

          <div className="card card-pad">
            <h3 className="text-sm font-semibold text-ink">Dealer record</h3>
            <dl className="mt-2 flex flex-col gap-1.5 text-[13px]">
              <div>
                <dt className="text-ink-soft">Contact</dt>
                <dd className="break-all text-ink">{dealer.email || "—"}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Phone</dt>
                <dd className="text-ink">{dealer.phone || "—"}</dd>
              </div>
              {dealer.user && (
                <div>
                  <dt className="text-ink-soft">Portal login</dt>
                  <dd className="break-all text-ink">{dealer.user.email}</dd>
                </div>
              )}
              <div>
                <dt className="text-ink-soft">Activity</dt>
                <dd className="text-ink">
                  {dealer._count.quotes} quotes · {dealer._count.recipients} requests
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
