import Navigation from "@/components/navigation";
import SiteFooter from "@/components/site-footer";
import "./work.css";

export default function WorkLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Navigation />
      {children}
      <SiteFooter />
    </>
  );
}
