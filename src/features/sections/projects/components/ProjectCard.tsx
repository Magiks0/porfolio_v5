import { ArrowUpRight, Code2, Github } from "lucide-react";
import type { Project } from "../types";

const MAX_TECHS = 4;
const FALLBACK_LINK = "https://github.com/Magiks0";

export default function ProjectCard({
  project,
  index,
}: {
  project: Project;
  index: number;
}) {
  // Only an image can be shown as the cover: skip PDFs and other uploads.
  const cover = project.files?.find((file) =>
    file.mime_type?.startsWith("image/"),
  );
  const primaryHref =
    project.preview_link ?? project.github_link ?? FALLBACK_LINK;
  // The code gets its own button only when the main link is the live site.
  const codeHref = project.preview_link ? project.github_link : null;
  const techs = project.techs ?? [];
  const hiddenTechs = techs.length - MAX_TECHS;

  return (
    <article className="@container group relative rounded-3xl border border-black/5 bg-[#E7E2D9] p-3 shadow-sm transition-all duration-300 hover:bg-[#f7f1e7] hover:shadow-xl motion-safe:hover:-translate-y-1 dark:border-white/5 dark:bg-dark-card dark:hover:bg-[#30303A]">
      <div className="grid gap-5 @2xl:grid-cols-[1.15fr_1fr] @2xl:gap-8">
        {/* Visuel */}
        <div
          className={`relative aspect-16/10 overflow-hidden rounded-2xl bg-surface dark:bg-dark-surface ${
            cover
              ? "border-4 border-white/40 shadow-md dark:border-white/5"
              : ""
          }`}
        >
          {cover ? (
            <img
              src={cover.url}
              alt={`Aperçu du projet ${project.title}`}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full object-cover object-top transition-transform duration-700 ease-out motion-safe:group-hover:scale-105"
            />
          ) : (
            <div className="flex size-full items-center justify-center">
              <div className="flex size-16 -rotate-6 items-center justify-center rounded-2xl border border-white/40 bg-white/50 text-ink shadow-lg backdrop-blur-lg dark:bg-white/10 dark:text-dark-ink">
                <Code2 size={26} />
              </div>
            </div>
          )}

          <span className="absolute left-3 top-3 rounded-full border border-white/40 bg-white/60 px-3 py-1 text-xs font-bold tabular-nums tracking-[0.15em] text-ink backdrop-blur-md dark:bg-black/40 dark:text-dark-ink">
            {String(index).padStart(2, "0")}.
          </span>
        </div>

        {/* Contenu */}
        <div className="flex min-w-0 flex-col gap-4 px-3 pb-3 @2xl:py-4 @2xl:pl-0 @2xl:pr-4">
          {project.category && (
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-muted dark:text-dark-ink-muted">
              {project.category}
            </p>
          )}

          <h3 className="text-2xl font-bold uppercase leading-[0.95] tracking-tight text-ink @lg:text-3xl dark:text-dark-ink">
            {/* Lien étiré : toute la card est cliquable */}
            <a
              href={primaryHref}
              target="_blank"
              rel="noopener noreferrer"
              className="outline-none after:absolute after:inset-0 after:rounded-3xl after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ink dark:focus-visible:after:ring-dark-ink"
            >
              {project.title}
            </a>
          </h3>

          <div
            className="line-clamp-3 text-sm leading-relaxed text-ink-muted dark:text-dark-ink-muted [&_a]:relative [&_a]:z-10 [&_a]:underline"
            dangerouslySetInnerHTML={{ __html: project.description }}
          />

          {techs.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {techs.slice(0, MAX_TECHS).map((tech) => (
                <li
                  key={tech}
                  className="rounded-full border border-ink/15 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-wider text-ink-soft dark:border-white/15 dark:text-dark-ink-soft"
                >
                  {tech}
                </li>
              ))}
              {hiddenTechs > 0 && (
                <li className="rounded-full bg-black/5 px-3 py-1 text-[0.7rem] font-semibold tracking-wider text-ink-muted dark:bg-white/10 dark:text-dark-ink-muted">
                  +{hiddenTechs}
                </li>
              )}
            </ul>
          )}

          <div className="mt-auto flex items-center gap-2 pt-2">
            {/* Visuel du CTA : le clic est porté par le lien étiré du titre */}
            <span
              aria-hidden="true"
              className="inline-flex items-center gap-3 rounded-full bg-ink py-1.5 pl-5 pr-1.5 text-xs font-semibold uppercase tracking-[0.15em] text-white transition-colors duration-300 group-hover:bg-black dark:bg-dark-ink dark:text-ink dark:group-hover:bg-white/85"
            >
              {project.preview_link ? "Voir le site" : "Voir le code"}
              <span className="flex size-8 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 motion-safe:group-hover:rotate-45 dark:bg-black/10">
                <ArrowUpRight size={16} />
              </span>
            </span>

            {codeHref && (
              <a
                href={codeHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Code source de ${project.title}`}
                className="relative z-10 flex size-11 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors duration-200 hover:bg-ink hover:text-white dark:border-white/15 dark:text-dark-ink dark:hover:bg-dark-ink dark:hover:text-ink"
              >
                <Github size={18} />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
