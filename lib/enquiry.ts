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
      field.includes("\0")
    )
      return null;
    if (key !== "details" && /[\n\r]/.test(field)) return null;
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
