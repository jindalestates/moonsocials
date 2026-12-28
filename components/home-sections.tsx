import { contact } from "@/lib/content";
import { deliveryConfig } from "@/lib/config";
import B2B from "./b2b";
import EnquiryForm from "./enquiry-form";
import MoonProcess from "./moon-process";
import Moonrise from "./moonrise";

export default function HomeSections() {
  return (
    <>
      <B2B />

      <Moonrise />

      <MoonProcess />

      <section id="contact" className="home-section home-contact gutter">
        <div className="home-contact-intro">
          <h2>Let’s <em>talk</em></h2>
          <p>Tell us about your brand and what you have in mind. Or skip the form and reach us here.</p>
          <ul>
            <li><a href={contact.whatsapp} target="_blank" rel="noopener noreferrer">{contact.phone}</a> <span>WhatsApp</span></li>
            <li><a href={"mailto:" + contact.email}>{contact.email}</a> <span>Email</span></li>
            <li><a href={contact.instagram} target="_blank" rel="noopener noreferrer">{contact.instagramHandle}</a> <span>Instagram</span></li>
            <li><a href={contact.linkedin} target="_blank" rel="noopener noreferrer">Moon Socials</a> <span>LinkedIn</span></li>
          </ul>
        </div>
        <div><EnquiryForm canDeliver={deliveryConfig().enabled} /></div>
      </section>
    </>
  );
}
