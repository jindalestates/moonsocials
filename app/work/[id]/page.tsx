import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { projects } from "@/lib/portfolio";
import ProjectGallery from "@/components/project-gallery";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const project = projects.find((item) => item.id === id);
  if (!project) notFound();
  return {
    title: project.name,
    description: project.description,
    alternates: { canonical: `/work/${id}` },
    openGraph: { title: project.name, images: [project.cover.src] },
  };
}

export default async function ClientPage({ params }: Props) {
  const { id } = await params;
  const index = projects.findIndex((item) => item.id === id);
  if (index < 0) notFound();
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];

  return (
    <main className="client-page gutter" id="main">
      <nav aria-label="Portfolio" className="project-nav">
        <Link href="/#selected-work"><ArrowLeft size={18} aria-hidden="true" /> All work</Link>
        <span>{project.category}</span>
      </nav>
      <article className="project-layout">
        <div className="project-text">
          <h1>{project.name}</h1>
          <p>{project.description}</p>
          {project.approach && <p>{project.approach}</p>}
          {project.results.length > 0 && (
            <ul className="project-results" aria-label="Results">
              {project.results.map(([stat, label]) => (
                <li key={label}><strong>{stat}</strong> {label}</li>
              ))}
            </ul>
          )}
          <p className="project-scope">{project.services.join(" · ")}</p>
        </div>
        <section className="project-work" aria-label={`${project.name} work`}>
          <ProjectGallery name={project.name} pieces={project.pieces} details={project.details} />
        </section>
      </article>
      <Link href={`/work/${next.id}`} className="work-contact">
        <span><small>Next project</small>{next.name}</span>
        <ArrowUpRight aria-hidden="true" />
      </Link>
    </main>
  );
}
