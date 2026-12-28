import { Action } from "@/components/type";
import { deliveryConfig } from "@/lib/config";
import { contact } from "@/lib/content";
import Navigation from "@/components/navigation";
import SiteFooter from "@/components/site-footer";

export const metadata = {
  title: "Privacy notice",
  description:
    "How Moon Socials handles project enquiries and contact information.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  const email = deliveryConfig().publicEmail ?? contact.email;
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Navigation />
      <main id="main" className="gutter pt-32 pb-20">
        <h1 className="heading mb-12">
          Privacy <em>notice</em>
        </h1>
        <div className="max-w-2xl text-lg space-y-6 mb-10">
          <h2 className="text-3xl">Your project brief</h2>
          <p>
            When you use “Send enquiry”, we use your name, email, phone number, project details
            and any optional information to consider your brief and reply. When
            email delivery is configured, Resend processes the email and our
            mailbox receives it. Please leave out sensitive information.
          </p>
          <p>
            “Prepare email” creates a draft on your device. You decide when to
            send it through your email app. If delivery fails or JavaScript is
            disabled, you can email the studio directly.
          </p>
          <h2 className="text-3xl">Visiting this site</h2>
          <p>
            This site uses no advertising cookies or third-party analytics. Our
            host may process IP addresses and technical logs for delivery,
            security and abuse prevention. We temporarily count requests to limit
            spam. External sites have their own privacy policies.
          </p>
          <h2 className="text-3xl">Access and deletion</h2>
          <p>
            Enquiries are managed in email. We keep them while needed to handle
            your request, work together or meet legal obligations. To request
            access, correction or deletion,{" "}
            <a className="underline" href={"mailto:" + email}>email {email}</a>.
          </p>
        </div>
        <Action href="/contact">Return to enquiries</Action>
      </main>
      <SiteFooter />
    </>
  );
}
