import * as React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { ChatDrawer } from "./chat";

// The host page loads this file on the first click on "Chat". It then calls window.VictorChat.open().
function App({ root, endpoint }: { root: HTMLElement; endpoint: string }) {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    (window as any).VictorChat = { open: () => setOpen(true), close: () => setOpen(false) };
    // Run an open() call that came in before this script finished loading.
    if ((window as any).__vchatWantsOpen) { (window as any).__vchatWantsOpen = false; setOpen(true); }
  }, []);
  const wasOpen = React.useRef(false);
  React.useEffect(() => {
    const trigger = document.querySelector<HTMLElement>("[data-chat-trigger]");
    trigger?.setAttribute("aria-expanded", String(open));
    // Give focus back to the Chat link only after the drawer closes.
    if (!open && wasOpen.current) trigger?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);
  return <ChatDrawer container={root} endpoint={endpoint} open={open} onOpenChange={setOpen} />;
}

const root = document.createElement("div");
root.id = "vchat-root";
document.body.appendChild(root);
const endpoint = document.querySelector<HTMLMetaElement>('meta[name="chat-endpoint"]')?.content || "/api/chat";
createRoot(root).render(<App root={root} endpoint={endpoint} />);
