"use client";

import { useActionState, useState } from "react";
import { deleteCategoryAction } from "@/app/actions/admin";
import SubmitButton from "@/components/SubmitButton";
import { IDLE_ACTION_STATE } from "@/lib/action-state";

export default function DeleteCategoryButton({
  categoryId,
  categoryName,
  productCount = 0,
}: {
  categoryId: string;
  categoryName: string;
  productCount?: number;
}) {
  const [state, formAction] = useActionState(deleteCategoryAction, IDLE_ACTION_STATE);
  const [confirming, setConfirming] = useState(false);

  if (state.ok) {
    return <span className="text-xs font-semibold text-ink-soft">Deleted</span>;
  }

  if (!confirming) {
    return (
      <button
        type="button"
        className="btn btn-ghost btn-sm text-red-700 hover:text-red-800"
        onClick={() => setConfirming(true)}
        title={`Delete ${categoryName}`}
      >
        Delete
      </button>
    );
  }

  return (
    <form
      action={formAction}
      className="flex w-72 max-w-full flex-col gap-2 rounded-xl border border-[#f2c4bf] bg-[#fdf3f2] p-3 text-left"
    >
      <input type="hidden" name="id" value={categoryId} />
      <p className="text-xs leading-relaxed text-ink">
        Delete <strong>{categoryName}</strong>?
        {productCount > 0
          ? ` ${productCount} product${productCount === 1 ? " is" : "s are"} still in this category — move ${productCount === 1 ? "it" : "them"} first.`
          : " It will disappear from the storefront and admin menu."}
      </p>
      {state.error && (
        <p className="text-xs text-red-700" role="alert">
          {state.error}
        </p>
      )}
      <div className="flex flex-wrap gap-1.5">
        <SubmitButton className="btn btn-danger btn-sm" pendingText="Deleting…">
          Confirm delete
        </SubmitButton>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setConfirming(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
