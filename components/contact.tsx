"use client";
import { useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Download } from "lucide-react";
import { services } from "@/lib/content";
import { formatBrief, lengths, parseEnquiry } from "@/lib/enquiry";
import { Heading, Label } from "./type";
import "./contact.css";

type Status = "idle" | "sending" | "sent" | "error" | "draft" | "saved";

export default function Contact({
  email,
  enabled,
}: {
  email?: string;
  enabled: boolean;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const busy = useRef(false);

  function report(next: Status, text: string) {
    setStatus(next);
    setMessage(text);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || status === "sent") return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const value = parseEnquiry(
      data,
      services.map((s) => s.title),
    );
    if (!value)
      return report(
        "error",
        "Check your name, email address and project details. Please don’t leave required fields blank.",
      );
    if (!enabled) {
      const brief = formatBrief(value);
      if (email) {
        window.location.href =
          "mailto:" +
          email +
          "?subject=Project%20enquiry&body=" +
          encodeURIComponent(brief);
        report(
          "draft",
          "Send the draft in your email app to complete your enquiry. If it didn’t open, email " +
            email +
            " directly.",
        );
      } else {
        const url = URL.createObjectURL(
          new Blob([brief], { type: "text/plain" }),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download = "moon-socials-brief.txt";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        report(
          "saved",
          "Your brief is ready to download. Nothing has been sent.",
        );
      }
      return;
    }

    busy.current = true;
    report("sending", "Sending your enquiry…");
    try {
      const result = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (result.status === 429)
        return report(
          "error",
          "Too many attempts. Please wait a minute and try again.",
        );
      if (!result.ok || !(await result.json()).ok) throw new Error();
      form.reset();
      report("sent", "Thank you. Your enquiry has been accepted for delivery.");
    } catch {
      report(
        "error",
        "We couldn’t confirm delivery. Please retry or use the email link.",
      );
    } finally {
      busy.current = false;
    }
  }

  return (
    <section className="contact gutter" id="contact">
      <div>
        <Label>Get in touch</Label>
        <Heading>
          Ready to <em>make waves?</em>
        </Heading>
        <p className="contact-note">
          {enabled
            ? "Tell us about the brand, the ambition and where you’d like our help."
            : email
              ? "Online sending is off. Prepare a draft here and send it from your email app, or reach us directly."
              : "Online enquiries are currently unavailable. You can still prepare a project brief here and save it to your device."}
        </p>
        {email && (
          <a className="text-link mt-4" href={"mailto:" + email}>
            {email}
            <ArrowUpRight size={18} />
          </a>
        )}
      </div>
      <noscript>Please enable JavaScript to prepare a project brief.</noscript>
      <form
        method="post"
        action="/api/enquiry"
        onSubmit={submit}
        className="enquiry js-only"
        onChange={() => {
          if (status !== "sending") report("idle", "");
        }}
        aria-busy={status === "sending"}
      >
        <label>
          Your name
          <input
            autoComplete="name"
            name="name"
            required
            maxLength={lengths.name}
          />
        </label>
        <label>
          Email address
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            maxLength={lengths.email}
          />
        </label>
        <label>
          Brand or company <small>(optional)</small>
          <input
            name="brand"
            autoComplete="organization"
            maxLength={lengths.brand}
          />
        </label>
        <label>
          Service of interest
          <select name="service" defaultValue="">
            <option value="">Let’s decide together</option>
            {services.map((s) => (
              <option key={s.title}>{s.title}</option>
            ))}
          </select>
        </label>
        <label className="wide">
          Project details
          <textarea
            name="details"
            rows={3}
            maxLength={lengths.details}
            required
          />
        </label>
        <label className="wide">
          Approximate budget <small>(optional)</small>
          <input name="budget" maxLength={lengths.budget} />
        </label>
        <label hidden aria-hidden="true">
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
        <p className="wide">
          See how we use your details in our{" "}
          <a href="/privacy">privacy notice</a>.
        </p>
        <div className="wide">
          <button
            className="action"
            type="submit"
            disabled={status === "sending" || status === "sent"}
          >
            <span className="well" aria-hidden="true">
              {enabled || email ? <ArrowUpRight /> : <Download />}
            </span>
            {enabled
              ? status === "sending"
                ? "Sending…"
                : status === "sent"
                  ? "Enquiry sent"
                  : "Send enquiry"
              : email
                ? "Prepare email"
                : "Save project brief"}
          </button>
          <p role="status" className={status === "error" ? "error" : ""}>
            {message}
          </p>
        </div>
      </form>
    </section>
  );
}
