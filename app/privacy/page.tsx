import { Action, Label } from "@/components/type";
import { deliveryConfig } from "@/lib/config";

export const metadata = {
  title: "Privacy notice",
  description:
    "How Moon Socials handles project enquiries and contact information.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  const { publicEmail } = deliveryConfig();
  return (
    <main className="gutter py-24">
      <Label>Moon Socials</Label>
      <h1 className="heading">
        Privacy <em>notice.</em>
      </h1>
      <div className="max-w-2xl text-lg space-y-6 mb-10">
        <h2 className="text-3xl">Your project brief</h2>
        <p>
          When you use “Send enquiry”, we use your name, email, project details
          and any optional information to consider your brief and reply. Resend
          processes the email and our mailbox receives it. Please leave out
          sensitive information.
        </p>
        <p>
          “Save project brief” downloads a file to your device. “Prepare email”
          opens your email app. Neither action submits information to our
          website.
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
          {publicEmail ? (
            <a className="underline" href={"mailto:" + publicEmail}>
              email {publicEmail}
            </a>
          ) : (
            "contact Moon Socials through the channel you used to reach us"
          )}
          .
        </p>
      </div>
      <Action href="/#contact">Return to enquiries</Action>
    </main>
  );
}
