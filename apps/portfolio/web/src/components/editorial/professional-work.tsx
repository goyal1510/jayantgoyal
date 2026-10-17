import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { PortfolioEditorialData } from "@/lib/portfolio/editorial-data";

/** Employment evidence stays separate from the personal application catalog. */
export function ProfessionalWork({ data }: { data: PortfolioEditorialData }) {
  const content = data.sectionContent.experience;
  const study = data.work.find(
    (project) => project.id === "codesync" && project.caseStudy,
  );
  const experience = data.experience.filter((item) =>
    item.company.toLowerCase().includes("neuraoak"),
  );
  return (
    <section
      className="experience-desk"
      id="professional-work"
      aria-labelledby="professional-work-title"
    >
      <div className="shell">
        <div className="section-heading">
          <span className="section-index">{content.eyebrow}</span>
          <div>
            <h2 id="professional-work-title">{content.headline}</h2>
            <p>{content.description}</p>
          </div>
        </div>
        <div className="experience-journey">
          {experience.map((item) => (
            <div className="experience-stop" key={item.company}>
              <article>
                <span className="experience-stop__period">{item.period}</span>
                <div className="experience-stop__story">
                  <h3>{item.company}</h3>
                  <p className="experience-stop__role">{item.role}</p>
                  <p className="experience-stop__summary">{item.summary}</p>
                  {study ? (
                    <Link className="text-link" href={`/work/${study.id}`}>
                      My contribution and results{" "}
                      <ArrowUpRight aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
