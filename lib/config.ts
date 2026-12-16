import { isEmail } from "./enquiry";

export function deliveryConfig() {
  const publicEmail = process.env.CONTACT_EMAIL?.trim();
  const from = process.env.RESEND_FROM?.trim();
  const key = process.env.RESEND_API_KEY?.trim();
  const validEmail =
    publicEmail && isEmail(publicEmail) ? publicEmail : undefined;
  return {
    publicEmail: validEmail,
    from,
    key,
    enabled: Boolean(validEmail && from && isEmail(from) && key),
  };
}
