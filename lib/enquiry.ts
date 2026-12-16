export const lengths = {
  name: 100,
  email: 254,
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
    !value.details ||
    (value.service && !allowedServices.includes(value.service))
  )
    return null;
  return value;
}

export function formatBrief(data: Enquiry) {
  return [
    "From: " + data.name + " <" + data.email + ">",
    data.brand && "Brand: " + data.brand,
    data.service && "Service: " + data.service,
    data.budget && "Budget: " + data.budget,
    "\n" + data.details,
  ]
    .filter(Boolean)
    .join("\n");
}
