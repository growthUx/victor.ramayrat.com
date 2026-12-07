import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Sheet = Dialog.Root;
export const SheetTitle = Dialog.Title;
export const SheetDescription = Dialog.Description;

export const SheetContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof Dialog.Content> & { container: HTMLElement }
>(({ className, children, container, ...props }, ref) => (
  <Dialog.Portal container={container}>
    <Dialog.Overlay className="vc-overlay fixed inset-0 z-[2147483000] bg-black/25" />
    <Dialog.Content
      ref={ref}
      className={cn(
        "vc-sheet fixed inset-y-0 right-0 z-[2147483001] flex h-full w-full flex-col border-l border-line bg-white shadow-2xl sm:max-w-[440px]",
        className,
      )}
      {...props}
    >
      {children}
      <Dialog.Close
        aria-label="Close chat"
        className="absolute right-3 top-3 inline-flex size-8 items-center justify-center rounded-md text-mute transition-colors hover:bg-black/5 hover:text-ink"
      >
        <X className="size-4" />
      </Dialog.Close>
    </Dialog.Content>
  </Dialog.Portal>
));
SheetContent.displayName = "SheetContent";
