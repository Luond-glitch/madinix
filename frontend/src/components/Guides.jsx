import LIB from "../lib/library.js";

const TITLE = { safety: "Mining safety and shaft collapse prevention", environment: "Environmental protection and rehabilitation" };

export default function Guides({ topic }) {
  const laws = Object.fromEntries(LIB.regulations.map((r) => [r.id, r]));
  const items = LIB.guides.filter((g) => g.topic === topic);
  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{TITLE[topic]}</h1>
      <p className="mt-1 max-w-3xl">General good-practice guidance, not legal requirements and not a site assessment. Each card links to the law it relates to, where there is one. For your own site, consult a licensed EIA expert.</p>
      {topic === "safety" && <p role="alert" className="mt-4 rounded-xl border-2 border-red-300 bg-red-700/90 p-4 text-lg font-semibold text-white">{LIB.emergency}</p>}
      <div className="mt-5 grid gap-4 md:grid-cols-2">{items.map((g, n) => { const law = g.law && laws[g.law]; return (
        <article key={g.id} className="panel pop transition duration-300 hover:-translate-y-1 hover:border-goldhi" style={{ animationDelay: `${n * 60}ms` }}>
          <h2 className="glow font-display text-lg font-semibold">{g.title}</h2>
          <p className="mt-1 text-sm text-moss">{g.intro}</p>
          <h3 className="mt-3 text-sm font-bold text-goldhi">Do</h3><ul className="ml-5 list-disc text-sm">{g.do.map((x) => <li key={x}>{x}</li>)}</ul>
          <h3 className="mt-3 text-sm font-bold text-goldhi">Do not</h3><ul className="ml-5 list-disc text-sm">{g.dont.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="mt-3 text-sm"><b className="text-goldhi">Get help: </b>{g.help}</p>
          {law && <a href={law.link} target="_blank" rel="noopener noreferrer" className="glow mt-2 inline-block text-sm font-semibold text-goldhi underline">Related law: {law.title}</a>}
        </article>); })}</div>
    </section>
  );
}
