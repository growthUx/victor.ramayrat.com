// Booking flow for the chat. It runs in the Worker and does not use the model,
// so the steps are the same every time. The state comes from the message history.

export type Msg = { role: "user" | "assistant"; content: string };
export type BookingData = { name: string; email: string; purpose: string };

export const FALLBACK_EMAIL = "victor@ramayrat.com";

const TRIGGER =
  /\b(book|schedule|set up|arrange|request)\b[^.?!]{0,30}\b(meeting|call|intro|consult\w*|chat|time)\b|\b(talk|speak|meet) (to|with) victor\b|\bcontact victor\b|\bget in touch\b/i;
const CANCEL = /^(cancel|never ?mind|stop|no thanks?)[.!]?$/i;
const EMAIL = /^[^\s@<>"',;:()\[\]\\]+@[^\s@<>"',;:()\[\]\\]+\.[A-Za-z]{2,}$/;

export const isTrigger = (text: string) => TRIGGER.test(text);

export const REPLIES = {
  askName: "I can send Victor a meeting request. What is your name?",
  askNameAgain: "Please enter your name, so Victor knows who to reply to.",
  askEmail: (first: string) => `Thank you, ${first}. What is your email address?`,
  askEmailAgain: "That email address does not look right. Please enter it again, for example name@company.com.",
  askPurpose: "What is the purpose of the meeting? One or two sentences is enough.",
  askPurposeAgain: "Please tell me a little more about the purpose of the meeting.",
  done: (first: string, email: string) =>
    `Thank you, ${first}. Victor has your request. He will reply to ${email}.`,
  failed: `I could not send your request. Please email ${FALLBACK_EMAIL} directly.`,
  cancelled: "OK. I canceled the request. Ask me anything else about Victor.",
};

export type BookingStep =
  | { action: "none" }
  | { action: "reply"; text: string }
  | { action: "submit"; data: BookingData };

const firstName = (name: string) => name.split(/\s+/)[0];

/** Decide what the booking flow does for the newest user message. */
export function bookingStep(messages: Msg[]): BookingStep {
  let t = -1;
  for (let i = 0; i < messages.length; i++) if (messages[i].role === "user" && isTrigger(messages[i].content)) t = i;
  if (t < 0) return { action: "none" };

  const lastUser = messages.length - 1; // the caller guarantees the last message is from the user
  let step = 0;
  let invalid = false;
  const data: Partial<BookingData> = {};

  for (let i = t + 1; i < messages.length; i++) {
    const m = messages[i];
    if (m.role !== "user") continue;
    const text = m.content.trim();
    const isLast = i === lastUser;
    invalid = false;
    if (CANCEL.test(text)) return isLast ? { action: "reply", text: REPLIES.cancelled } : { action: "none" };
    if (step === 0) {
      if (text.length >= 2 && text.length <= 80 && !text.includes("@") && !text.includes("?")) { data.name = text; step = 1; }
      else invalid = true;
    } else if (step === 1) {
      if (EMAIL.test(text) && text.length <= 120) { data.email = text; step = 2; }
      else invalid = true;
    } else if (step === 2) {
      if (text.length >= 5) { data.purpose = text; step = 3; if (isLast) return { action: "submit", data: data as BookingData }; return { action: "none" }; }
      else invalid = true;
    }
  }

  const name = data.name ? firstName(data.name) : "";
  if (step === 0) return { action: "reply", text: invalid ? REPLIES.askNameAgain : REPLIES.askName };
  if (step === 1) return { action: "reply", text: invalid ? REPLIES.askEmailAgain : REPLIES.askEmail(name) };
  return { action: "reply", text: invalid ? REPLIES.askPurposeAgain : REPLIES.askPurpose };
}

const clean = (s: string) => s.replace(/[\r\n\t]+/g, " ").trim();
const b64 = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/(.{76})/g, "$1\r\n");
};

/** Build the raw MIME message. Header values lose line breaks so a visitor cannot add headers. */
export function buildRawEmail(opts: { from: string; to: string; data: BookingData; page?: string }): string {
  const { from, to, data } = opts;
  const name = clean(data.name);
  const email = clean(data.email);
  const subjectName = name.replace(/[^\x20-\x7e]/g, "").slice(0, 60) || "a visitor";
  const body = [
    "A visitor asked for a meeting through the chat on victor.ramayrat.com.",
    "",
    `Name: ${name}`,
    `Email: ${email}`,
    "Purpose:",
    data.purpose.trim(),
    "",
    "Reply to this email to answer the visitor.",
  ].join("\r\n");
  return [
    `From: Victor site chat <${from}>`,
    `To: ${to}`,
    `Reply-To: ${email}`,
    `Subject: Meeting request from ${subjectName}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${from.split("@")[1]}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(body),
  ].join("\r\n");
}
