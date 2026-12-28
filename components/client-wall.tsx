import GridMotion from "./grid-motion";
import "./client-wall.css";

// Logos are drawn in white and balanced to the same visual size.
const clients = [
  ["Disney", "disney"],
  ["L’Oréal", "loreal"],
  ["JioHotstar", "jiohotstar"],
  ["Living Liquidz", "living-liquidz"],
  ["Mansionz", "mansionz"],
  ["Hiranandani Communities", "hiranandani-communities"],
  ["Being Human E-Cycle", "being-human-e-cycle"],
  ["Aditya Birla Education Trust", "aditya-birla-education-trust"],
  ["Aspect", "aspect"],
  ["ISKCON Chowpatty", "iskcon-chowpatty"],
  ["Group Satellite", "group-satellite"],
  ["Aarambh", "aarambh"],
];
const items = clients.map(([, file]) => ({ src: `/clients/${file}.webp` }));

export default function ClientWall() {
  return (
    <section id="clients" className="client-wall" aria-labelledby="clients-title">
      <div className="client-wall-stage">
        <div className="client-wall-field">
          <GridMotion
            items={items}
            rows={4}
            aspectRatio={1.5}
            gap={14}
            radius={15}
            angle={0}
            speed={30}
            parallax={0.45}
            spotlight={0.6}
            dim={0.2}
            fade={0}
            tileColor="#141726"
          />
        </div>
        {/* Logos melt into a growing blur before they reach the title. */}
        <div className="client-wall-blur" aria-hidden="true"><i /><i /></div>
        <h2 id="clients-title" className="client-wall-title gutter">Our <em>clients</em></h2>
      </div>
      <ul className="sr-only">
        {clients.map(([name]) => <li key={name}>{name}</li>)}
      </ul>
    </section>
  );
}
