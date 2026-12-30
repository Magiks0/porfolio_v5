import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import supabase from "../../../services/supabaseClient";
import type { Project } from "./types";
import ProjectCard from "./components/ProjectCard";

const PREVIEW_COUNT = 3;

export default function ProjectsSection() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [total, setTotal] = useState<number>(0);
  const [expanded, setExpanded] = useState<boolean>(false);

  const sectionRef = useRef<HTMLElement>(null);
  // Set when the user toggles: the section height changes a lot, so the scroll
  // position has to follow it instead of leaving the user on the next section.
  const pendingScroll = useRef(false);

  useEffect(() => {
    let ignore = false;

    const query = supabase
      .from("projects")
      .select("*, files(*)", { count: "exact" });

    (expanded ? query : query.limit(PREVIEW_COUNT)).then(
      ({ data, count, error }) => {
        if (ignore) return;
        if (error) {
          console.error(error);
          setProjects([]);
          return;
        }
        setProjects(data ?? []);
        setTotal(count ?? 0);
      },
    );

    return () => {
      ignore = true;
    };
  }, [expanded]);

  // Keep the section anchored under the viewport after a toggle: its height
  // changes enough that a stale scroll position lands the user further down.
  // Once on the toggle itself, before paint...
  useLayoutEffect(() => {
    if (!pendingScroll.current) return;
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [expanded]);

  // ...and once more when the fetched list has settled the final height.
  useLayoutEffect(() => {
    if (!pendingScroll.current) return;
    pendingScroll.current = false;
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [projects]);

  const hasMore = total > PREVIEW_COUNT;

  return (
    <section
      ref={sectionRef}
      id="projets"
      className="border-b border-black/5 px-6 py-14 sm:px-10 lg:px-14 dark:border-white/10"
    >
      <div className="mx-auto max-w-330">
        <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink-muted dark:text-dark-ink-muted">
              Sélection
            </p>
            <h2 className="text-3xl font-bold text-ink dark:text-dark-ink">
              Projets Sélectionnés
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-ink-muted sm:text-right dark:text-dark-ink-muted">
            Conception d'architectures robustes, d'APIs sécurisées et
            d'interfaces réactives centrées sur la performance.
          </p>
        </header>

        <div
          className={
            expanded
              ? "projects-scroll flex max-h-[max(20rem,calc(100vh-21rem))] flex-col gap-5 overflow-y-auto overscroll-y-contain pr-2 [mask-image:linear-gradient(to_bottom,transparent,black_2rem,black_calc(100%-2rem),transparent)]"
              : "flex flex-col gap-5"
          }
        >
          {projects?.map((project, i) => (
            <ProjectCard key={project.id} project={project} index={i + 1} />
          ))}
        </div>

        {hasMore && (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => {
                pendingScroll.current = true;
                setExpanded((prev) => !prev);
              }}
              aria-expanded={expanded}
              aria-controls="projets"
              className="group inline-flex items-center gap-3 rounded-full bg-ink px-7 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-black hover:shadow-lg dark:bg-dark-ink dark:text-ink dark:hover:bg-white/85"
            >
              <span className="uppercase tracking-[0.15em]">
                {expanded
                  ? "Réduire la sélection"
                  : `Voir les ${total} projets`}
              </span>
              <span className="flex size-7 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:translate-y-0.5 dark:bg-black/10">
                {expanded ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
              </span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
