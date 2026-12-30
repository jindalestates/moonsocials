export const lengths = {
  name: 100,
  email: 254,
  phone: 40,
  brand: 160,
  service: 100,
  details: 3000,
  budget: 100,
};
export type Enquiry = Record<keyof typeof lengths, string>;

export function isEmail(value: string) {
  return (
    value.length <= 254 &&
    /^[^\s@<>,;:"\\]+@[^\s@<>,;:"\\]+\.[^\s@<>,;:"\\]+$/.test(value)
  );
}

/** Any country's format, with or without spaces, dashes and brackets. */
export function isPhone(value: string) {
  return /^[+\d(][\d\s().-]*$/.test(value) && value.replace(/\D/g, "").length >= 7;
}

// Invisible control characters, and the overrides that reorder text on screen.
const hidden = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/;
const breaks = /[\t\n\r\u2028\u2029]/;

/**
 * Checks what a visitor typed, on the server and in the browser. Quotes and
 * words such as SELECT are ordinary text and are kept: nothing here builds a
 * database query. If a database is added, pass these values as query
 * parameters and never join them into the SQL text.
 */
export function parseEnquiry(
  input: unknown,
  allowedServices: string[],
): Enquiry | null {
  if (!input || typeof input !== "object") return null;
  const data = input as Record<string, unknown>;
  if (data.website) return null;
  const value = {} as Enquiry;
  for (const key of Object.keys(lengths) as (keyof Enquiry)[]) {
    const field = data[key] ?? "";
    if (
      typeof field !== "string" ||
      field.length > lengths[key] ||
      hidden.test(field)
    )
      return null;
    if (key !== "details" && breaks.test(field)) return null;
    // These would pass for an address in the "From: Name <email>" line.
    if ((key === "name" || key === "brand") && /[<>]/.test(field)) return null;
    value[key] = field.trim();
  }
  if (
    !value.name ||
    !isEmail(value.email) ||
    (value.phone && !isPhone(value.phone)) ||
    !value.details ||
    (value.service && !allowedServices.includes(value.service))
  )
    return null;
  return value;
}

export function formatBrief(data: Enquiry) {
  return [
    "From: " + data.name + " <" + data.email + ">",
    data.phone && "Phone: " + data.phone,
    data.brand && "Brand: " + data.brand,
    data.service && "Service: " + data.service,
    data.budget && "Budget: " + data.budget,
    "\n" + data.details,
  ]
    .filter(Boolean)
    .join("\n");
}
