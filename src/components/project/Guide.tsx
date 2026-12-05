import Image from "next/image";
import { FaExternalLinkAlt } from "react-icons/fa";
import type { GuideStep, ProjectGuide } from "@/lib/project-schema";
import CopyButton from "./CopyButton";

/**
 * "How to use it": numbered steps with copyable commands and prompts, then what comes out, then
 * the limits. Server-rendered; only the copy buttons are client code. Everything comes from the
 * project's markdown file (`guide:`), so another project can add one without touching this.
 */
export function ProjectGuideSection({ guide }: { guide: ProjectGuide }) {
    return (
        <section id="guide" aria-labelledby="guide-heading" className="mt-20 scroll-mt-24 border-t border-gray-100 pt-14">
            <div className="max-w-3xl">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-blue-600">{guide.eyebrow ?? "How to use it"}</p>
                <h2 id="guide-heading" className="mb-4 text-3xl font-bold">{guide.heading}</h2>
                <p className="text-lg leading-relaxed text-gray-600">{guide.intro}</p>
            </div>

            {guide.compare && <Compare compare={guide.compare} />}

            <div className="mt-10 max-w-3xl">
                {guide.requires && (
                    <p className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-relaxed text-blue-900">
                        <span className="font-bold">Before you start: </span>
                        {guide.requires}
                    </p>
                )}

                {guide.example && (
                    <a
                        href={guide.example.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-5 inline-flex items-center gap-2 rounded-lg border-2 border-black px-5 py-2.5 text-sm font-bold text-black transition-colors hover:bg-black hover:text-white"
                    >
                        <FaExternalLinkAlt className="text-xs" aria-hidden="true" /> {guide.example.label}
                    </a>
                )}
            </div>

            <ol className="mt-12 max-w-3xl space-y-10">
                {guide.steps.map((step, i) => (
                    <Step key={step.title} n={i + 1} step={step} />
                ))}
            </ol>

            {guide.result && (
                <div className="mt-16">
                    <h3 className="mb-2 text-2xl font-bold">{guide.result.heading}</h3>
                    {guide.result.intro && (
                        <p className="max-w-3xl leading-relaxed text-gray-600">{guide.result.intro}</p>
                    )}
                    <ul className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-3">
                        {guide.result.screens.map((s) => (
                            <li key={s.src}>
                                <figure>
                                    <div className="overflow-hidden rounded-[2rem] border-4 border-gray-900 bg-gray-900 shadow-lg">
                                        <Image
                                            src={s.src}
                                            alt={s.alt}
                                            width={780}
                                            height={1688}
                                            sizes="(min-width: 640px) 28vw, 80vw"
                                            className="h-auto w-full"
                                        />
                                    </div>
                                    <figcaption className="mt-4">
                                        <span className="block text-sm font-bold text-black">{s.title}</span>
                                        <span className="mt-1 block text-sm leading-relaxed text-gray-600">{s.caption}</span>
                                    </figcaption>
                                </figure>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {guide.notes && guide.notes.length > 0 && (
                <div className="mt-16 max-w-3xl rounded-2xl border border-gray-100 bg-gray-50 p-6">
                    <h3 className="mb-3 text-lg font-extrabold text-black">Good to know</h3>
                    <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600 marker:text-gray-400">
                        {guide.notes.map((n) => (
                            <li key={n}>{n}</li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    );
}

/** Two columns: what the case study described above, and what this section is about. */
function Compare({ compare }: { compare: NonNullable<ProjectGuide["compare"]> }) {
    const columns = [
        { col: compare.left, style: "border-gray-200 bg-gray-50", dot: "bg-gray-400" },
        { col: compare.right, style: "border-blue-200 bg-blue-50", dot: "bg-blue-600" },
    ];
    return (
        <div className="mt-10">
            <h3 className="mb-2 text-xl font-bold text-black">{compare.heading}</h3>
            <p className="max-w-3xl leading-relaxed text-gray-600">{compare.intro}</p>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                {columns.map(({ col, style, dot }) => (
                    <div key={col.title} className={`rounded-2xl border p-6 ${style}`}>
                        <h4 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-black">{col.title}</h4>
                        <ul className="space-y-2 text-sm leading-relaxed text-gray-700">
                            {col.points.map((pt) => (
                                <li key={pt} className="flex gap-2.5">
                                    <span aria-hidden="true" className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
                                    <span>{pt}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </div>
    );
}

function Step({ n, step }: { n: number; step: GuideStep }) {
    return (
        <li className="flex gap-5">
            <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black text-base font-bold text-white"
            >
                {n}
            </span>
            <div className="min-w-0 flex-1">
                <h3 className="mb-2 text-xl font-bold text-black">
                    <span className="sr-only">Step {n}: </span>
                    {step.title}
                </h3>
                <p className="leading-relaxed text-gray-600">{step.body}</p>
                {step.command && <CodeBlock id={`guide-step-${n}-command`} label="Terminal" text={step.command} />}
                {step.prompt && <CodeBlock id={`guide-step-${n}-prompt`} label="Say this to Claude" text={step.prompt} wrap />}
            </div>
        </li>
    );
}

/** A dark block with a label and a copy button. `wrap` for sentences, off for shell commands. */
function CodeBlock({ id, label, text, wrap = false }: { id: string; label: string; text: string; wrap?: boolean }) {
    return (
        <div className="mt-4 overflow-hidden rounded-xl bg-gray-900 text-white">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-300">{label}</span>
                <CopyButton text={text} label={label === "Terminal" ? "commands" : "prompt"} targetId={id} />
            </div>
            <pre
                className={`px-4 py-3 text-[13px] leading-relaxed ${wrap ? "whitespace-pre-wrap font-sans" : "overflow-x-auto font-mono"}`}
            >
                <code id={id}>{text}</code>
            </pre>
        </div>
    );
}
