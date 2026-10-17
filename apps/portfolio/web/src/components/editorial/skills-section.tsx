import type {
  PortfolioEditorialData,
  PortfolioSectionContent,
} from "@/lib/portfolio/editorial-data";

export function SkillsSection({
  groups,
  content,
}: {
  groups: PortfolioEditorialData["skillGroups"];
  content: PortfolioSectionContent;
}) {
  return (
    <section
      className="shell technology-stack"
      id="technology-stack"
      aria-labelledby="technology-stack-title"
    >
      <div className="section-heading">
        <span className="section-index">{content.eyebrow}</span>
        <div>
          <h2 id="technology-stack-title">{content.headline}</h2>
          <p>{content.description}</p>
        </div>
      </div>
      <div className="technology-stack__groups">
        {groups
          .filter((group) => group.items.length > 0)
          .map((group, index) => (
            <article className="technology-stack__group" key={group.title}>
              <span className="technology-stack__index" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="technology-stack__copy">
                <h3>{group.title}</h3>
                <p>{group.description}</p>
              </div>
              <ul aria-label={`${group.title} technologies`}>
                {group.items.map((item) => (
                  <li key={item.name}>{item.name}</li>
                ))}
              </ul>
            </article>
          ))}
      </div>
    </section>
  );
}
