import Image from "next/image";
import { splitLead } from "@/lib/content/lead";
import type { Project } from "@/lib/content/types";
import AgentTree from "./AgentTree";
import Body from "./Body";
import Facts, { linkFacts, type Fact } from "./Facts";

/** One project. `named` adds its name, for a topic that shows its only project directly. */
export default function ProjectView({ project, named }: { project: Project; named?: boolean }) {
  const { lead, rest } = splitLead(project.body);
  const facts: Fact[] = [
    ...(named ? [{ label: "name", value: project.title }] : []),
    ...(lead ? [{ label: "what", value: <Body text={lead} className="lead" /> }] : []),
    ...(project.stack && project.agents.length === 0 ? [{ label: "stack", value: project.stack }] : []),
    ...linkFacts(project.links),
  ];
  return (
    <>
      {project.agents.length > 0 && <AgentTree agents={project.agents} flow={project.flow} />}
      {project.picture ? (
        <div className="split">
          <div className="shot">
            <Image src={`/pictures/${project.picture.file}`} alt={project.picture.text} fill sizes="(max-width: 760px) 100vw, 50vw" preload />
          </div>
          <Facts facts={facts} start={8} />
        </div>
      ) : (
        <Facts facts={project.agents.length > 0 ? facts.filter((fact) => fact.label !== "name") : facts} start={8} />
      )}
      <Body text={rest} />
    </>
  );
}
