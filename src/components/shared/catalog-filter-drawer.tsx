"use client";

import { ListFilter, X } from "lucide-react";
import { useId, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function CatalogFilterDrawer({
  children,
  heading = "Filtrer les offres",
}: {
  children: ReactNode;
  heading?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  return (
    <div className="lg:hidden">
      <Button
        type="button"
        variant="outline"
        className="min-h-11 px-4"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <ListFilter aria-hidden="true" /> Filtres
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={title}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-[min(100%,23rem)] max-w-none overflow-y-auto border-l bg-white p-5 text-foreground shadow-xl backdrop:bg-foreground/50"
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 id={title} className="font-heading text-xl font-bold">
            {heading}
          </h2>
          <Button
            type="button"
            variant="ghost"
            className="size-11"
            aria-label="Fermer les filtres"
            onClick={() => dialog.current?.close()}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
        {children}
      </dialog>
    </div>
  );
}
