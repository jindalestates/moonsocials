"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import { contact, services } from "@/lib/content";
import { formatBrief, lengths, parseEnquiry } from "@/lib/enquiry";
import "./enquiry-form.css";

type Submission = {
  state: "error" | "success";
  message: string;
};

export default function EnquiryForm({ canDeliver }: { canDeliver: boolean }) {
  const [sending, setSending] = useState(false);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [draft, setDraft] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const draftLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (draft) draftLink.current?.focus();
  }, [draft]);

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopyStatus("Copied to clipboard.");
    } catch {
      setCopyStatus("Select and copy the message above.");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;

    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const enquiry = parseEnquiry(fields, services.map(({ title }) => title));
    if (!enquiry) {
      setSubmission({ state: "error", message: "Check your name, email, phone number and project details." });
      return;
    }
    if (!canDeliver) {
      setDraft(formatBrief(enquiry));
      return;
    }
    setSending(true);
    setSubmission(null);
    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const result: unknown = await response.json();
      if (
        !response.ok ||
        typeof result !== "object" ||
        result === null ||
        !("ok" in result) ||
        result.ok !== true
      ) {
        setSubmission({
          state: "error",
          message:
            response.status === 503
              ? "The enquiry form isn’t connected right now. Please email us directly."
              : "We couldn’t confirm your enquiry. Please try again or email us directly.",
        });
        return;
      }
      form.reset();
      setSubmission({
        state: "success",
        message: "Thanks — your enquiry has been accepted for delivery.",
      });
    } catch {
      setSubmission({
        state: "error",
        message: "We couldn’t reach the enquiry service. Please try again or email us directly.",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <form
        className="enquiry-form js-only"
        action="/api/enquiry"
        method="post"
        onSubmit={submit}
        onChange={() => {
          if (draft) setDraft("");
          if (copyStatus) setCopyStatus("");
          if (submission) setSubmission(null);
        }}
      >
        <label className="enquiry-field">
          <span>Your name</span>
          <input name="name" placeholder=" " autoComplete="name" maxLength={lengths.name} required />
        </label>
        <label className="enquiry-field">
          <span>Work email</span>
          <input
            placeholder=" "
            name="email"
            type="email"
            autoComplete="email"
            maxLength={lengths.email}
            required
          />
        </label>
        <label className="enquiry-field">
          <span>Phone number</span>
          <input
            name="phone"
            placeholder=" "
            type="tel"
            autoComplete="tel"
            maxLength={lengths.phone}
            pattern="[+0-9\(][0-9 \(\).\-]{6,}"
            title="Use at least 7 digits, for example +91 98765 43210"
          />
        </label>
        <label className="enquiry-field">
          <span>Brand or organisation</span>
          <input name="brand" placeholder=" " autoComplete="organization" maxLength={lengths.brand} />
        </label>
        <fieldset className="enquiry-chips">
          <legend>What can we help with?</legend>
          {services.map(({ title }) => (
            <label key={title}>
              <input type="radio" name="service" value={title} /> {title}
            </label>
          ))}
          <label>
            <input type="radio" name="service" value="" /> Not sure yet
          </label>
        </fieldset>
        <label className="enquiry-field wide">
          <span>A little about the project</span>
          <textarea name="details" placeholder=" " maxLength={lengths.details} required />
        </label>
        <label className="enquiry-honeypot" aria-hidden="true">
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
        {!draft && (
          <div className="enquiry-actions">
            <button className="action" type="submit" disabled={sending}>
              <span>{sending ? "Sending…" : canDeliver ? "Send enquiry" : "Prepare email"}</span>
              <ArrowUpRight aria-hidden="true" />
            </button>
            {!canDeliver && <p>Review your message, then send it from your email app.</p>}
          </div>
        )}
      </form>
      {draft && (
        <div className="enquiry-draft">
          <p>Ready to send to <a href={"mailto:" + contact.email}>{contact.email}</a></p>
          <pre>{draft}</pre>
          <div className="enquiry-actions">
            <a
              ref={draftLink}
              className="action"
              href={`mailto:${contact.email}?subject=Project%20enquiry&body=${encodeURIComponent(draft)}`}
            >
              Open email app <ArrowUpRight aria-hidden="true" />
            </a>
            <button type="button" onClick={copyBrief}>Copy message</button>
          </div>
          <p role="status">{copyStatus}</p>
        </div>
      )}
      <noscript>
        <p className="enquiry-status">
          JavaScript is needed to send this form. Email us at{" "}
          <a href={"mailto:" + contact.email}>{contact.email}</a> instead.
        </p>
      </noscript>
      <p
        className="enquiry-status"
        role={submission?.state === "error" ? "alert" : "status"}
        aria-live="polite"
        data-state={submission?.state}
      >
        {submission?.message}
        {submission?.state === "error" && (
          <>
            {" "}
            <a href={"mailto:" + contact.email}>{contact.email}</a>
          </>
        )}
      </p>
    </>
  );
}
