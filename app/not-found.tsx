import { Action, Heading, Label } from "@/components/type";
export default function NotFound() {
  return (
    <main className="gutter min-h-svh flex flex-col items-start justify-center gap-8">
      <Label>Moon Socials / 404</Label>
      <Heading lead="Lost in" rest={<em>orbit?</em>} />
      <Action href="/">Back to Moon Socials</Action>
    </main>
  );
}
