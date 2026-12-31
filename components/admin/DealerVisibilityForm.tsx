"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import {
  resetDealerVisibilityAction,
  saveDealerVisibilityAction,
} from "@/app/actions/admin";
import SubmitButton from "@/components/SubmitButton";
import { IDLE_ACTION_STATE } from "@/lib/action-state";
import {
  DEALER_VISIBILITY_COPY,
  DEALER_VISIBILITY_FIELDS,
  type DealerVisibility,
} from "@/lib/catalog";

export default function DealerVisibilityForm({
  dealerId,
  dealerName,
  initial,
  baseVisibility,
  hasSavedOverride,
}: {
  dealerId: string;
  dealerName: string;
  initial: DealerVisibility;
  baseVisibility: DealerVisibility;
  hasSavedOverride: boolean;
}) {
  const router = useRouter();
  const [visibility, setVisibility] = useState<DealerVisibility>(initial);
  const [saveState, saveAction] = useActionState(saveDealerVisibilityAction, IDLE_ACTION_STATE);
  const [resetState, resetAction] = useActionState(resetDealerVisibilityAction, IDLE_ACTION_STATE);

  useEffect(() => {
    if (saveState.ok) router.refresh();
  }, [saveState.ok, saveState.stamp, router]);

  useEffect(() => {
    if (resetState.ok) {
      setVisibility(baseVisibility);
      router.refresh();
    }
  }, [resetState.ok, resetState.stamp, baseVisibility, router]);

  const shownCount = DEALER_VISIBILITY_FIELDS.filter((field) => visibility[field]).length;
  const hiddenCount = DEALER_VISIBILITY_FIELDS.length - shownCount;
  const error = saveState.error ?? resetState.error;
  const message = resetState.ok ? resetState.message : saveState.ok ? saveState.message : null;

  function setAll(shown: boolean) {
    const next = {} as DealerVisibility;
    for (const field of DEALER_VISIBILITY_FIELDS) next[field] = shown;
    setVisibility(next);
  }

  return (
    <div className="flex flex-col gap-5">
      {message && (
        <div className="alert alert-success" role="status">
          {message}
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <form action={saveAction}>
        <input type="hidden" name="dealerId" value={dealerId} />

        <section className="card card-pad">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink">Information shown to buyers</h2>
              <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-ink-soft">
                Untick anything that should be hidden on {dealerName}&apos;s public profile, in
                dealer search and on category listings. Admin choices override the synced / dealer
                visibility; unchecked fields are never shown publicly.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAll(false)}>
                Hide all
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAll(true)}>
                Show all
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setVisibility(baseVisibility)}
              >
                Match base
              </button>
            </div>
          </div>

          <p className="mt-3 text-xs font-medium text-ink-soft">
            {shownCount} of {DEALER_VISIBILITY_FIELDS.length} fields shown
            {hiddenCount > 0 ? ` · ${hiddenCount} hidden` : " · nothing hidden"}
          </p>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {DEALER_VISIBILITY_FIELDS.map((field) => {
              const copy = DEALER_VISIBILITY_COPY[field];
              const shown = visibility[field];
              const overridesBase = shown !== baseVisibility[field];
              return (
                <label
                  key={field}
                  className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-rule bg-paper px-3.5 py-2.5 text-sm text-ink transition-colors hover:border-ink/30"
                >
                  <input
                    type="checkbox"
                    name={`vis_${field}`}
                    checked={shown}
                    onChange={(event) =>
                      setVisibility((current) => ({
                        ...current,
                        [field]: event.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#171717]"
                  />
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-1.5 font-medium leading-snug">
                      {copy.label}
                      {overridesBase && (
                        <span className="badge badge-ember normal-case tracking-normal text-[10px]">
                          Admin override
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-soft">{copy.hint}</span>
                    <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-soft">
                      {shown ? "Shown to buyers" : "Hidden from buyers"}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-soft">
              Changes go live on the public profile as soon as you save.
            </p>
            <SubmitButton className="btn btn-primary" pendingText="Saving visibility…">
              Save visibility
            </SubmitButton>
          </div>
        </section>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/dealers" className="btn btn-ghost btn-sm">
          ← Back to dealers
        </Link>
        {hasSavedOverride && (
          <form action={resetAction} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="dealerId" value={dealerId} />
            <span className="text-xs text-ink-soft">Or discard admin overrides and follow sync.</span>
            <SubmitButton className="btn btn-outline btn-sm" pendingText="Resetting…">
              Reset to synced / dealer settings
            </SubmitButton>
          </form>
        )}
      </div>
    </div>
  );
}
