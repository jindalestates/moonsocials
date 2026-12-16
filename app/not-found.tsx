import { Action, Heading, Label } from "@/components/type";
export default function NotFound() {
  return (
    <main className="gutter min-h-svh flex flex-col items-start justify-center">
      <Label>Moon Socials / 404</Label>
      <Heading>
        Lost in <em>orbit?</em>
      </Heading>
      <Action href="/">Back to Moon Socials</Action>
    </main>
  );
}
