/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { MoonIcon, SunIcon } from "@radix-ui/react-icons";
import { motion } from "motion/react";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Github,
  Linkedin,
  Mail,
  Youtube,
  X,
  FileText,
  Globe,
  Play,
  GraduationCap,
  Briefcase,
  Trophy,
  Award,
  GitBranch,
  Star,
  Link as LinkIcon,
  ExternalLink,
  ChevronRight,
  Clock,
  Code,
  BarChart,
  Users,
} from "lucide-react";

const SOCIAL = [
  { name: "GitHub", href: "https://github.com/theneelbuilds", icon: Github },
  { name: "YouTube", href: "https://youtube.com/@avb_fj", icon: Youtube },
  { name: "X", href: "https://x.com/neural_avb", icon: X },
  { name: "Email", href: "mailto:neural.avb@gmail.com", icon: Mail },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/avishek-biswas/", icon: Linkedin },
  { name: "Patreon", href: "https://patreon.com/NeuralBreakdownwithAVB", icon: Star },
  { name: "Paper Breakdown", href: "https://paperbreakdown.com", icon: FileText },
  { name: "Resume", href: "/Avishek_Biswas_Resume_2026.pdf", icon: FileText },
] as const;

const NAV_LINKS = [
  { id: "hero", label: "Home" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "awards", label: "Awards" },
  { id: "projects", label: "Projects" },
  { id: "videos", label: "Videos" },
  { id: "articles", label: "Articles" },
  { id: "creator", label: "Creator" },
  { id: "links", label: "Links" },
] as const;

const EXPERIENCE = [
  {
    role: "Founder",
    org: "Paper Breakdown",
    href: "https://paperbreakdown.com",
    dates: "Jan 2026 – Present",
    type: "SaaS for AI-assisted paper study",
    bullets: [
      "Solo-built full stack: NextJS, background jobs, Postgres, custom ML deployment, context engineering, agentic systems",
      "1,200 users in 4 months, 1,900+ papers studied, 6,500+ queries answered",
    ],
  },
  {
    role: "Sr. Deep Learning Engineer",
    org: "SocialTrait, Australia",
    href: "https://smm.socialtrait.com/",
    dates: "Sept 2024 – Present",
    type: "AI consumer behavior simulation engine",
    bullets: [
      "Led multi-agent LLM systems simulating social media interactions in an RL-based sandbox",
      "Pivotal in Series-A funding",
    ],
  },
  {
    role: "Sr. ML Scientist",
    org: "Quiq, USA",
    href: "https://quiq.com",
    dates: "Jul 2022 – May 2024",
    type: "Agentic AI platform for enterprise customer experience",
    bullets: [
      "Primary author of client-side lightweight LMs for call-center autocomplete - 40% faster response times",
      "Founding data scientist - owned full ML workflow",
    ],
  },
  {
    role: "Grad Research & TA",
    org: "Clemson University, USA",
    href: "#",
    dates: "Dec 2019 – May 2021",
    type: "Deep RL agents for physics-based character control",
    bullets: ["Published at ACM MIG", "TA for Computer Graphics, AI, and Deep RL"],
  },
  {
    role: "Sr. Software Developer",
    org: "Capgemini India",
    href: "#",
    dates: "Aug 2016 – Mar 2019",
    type: "Application security, patching, and migration support",
    bullets: ["First job - developed leadership, teamwork, and migration support"],
  },
] as const;

const AWARDS = [
  {
    title: "Outstanding Master Student in Computer Science",
    org: "School of Computing, Clemson University",
    year: "2020",
  },
  {
    title: "Best Paper | ACM MIG 2021",
    org: '"Motor Babble: Morphology-Driven Coordinated Control of Articulated Characters"',
    year: "2021",
  },
  {
    title: "Best Poster | ACM MIG 2020",
    org: '"Training Physics Based Agents to Dance to Music"',
    year: "2020",
  },
  {
    title: "MS Thesis | Clemson University",
    org: '"Deep Reinforcement Learning for Physics-Based Character Animation"',
    year: "2021",
  },
] as const;

const PROJECTS = [
  {
    title: "finetuning_recipes",
    year: 2026,
    stars: 191,
    desc: "End-to-end training recipes for small language models: CPT, SFT, DPO, and RL.",
    href: "/projects/#finetuning-recipes",
  },
  {
    title: "text-albumentations",
    year: 2026,
    stars: 119,
    desc: "Universal synthetic dataset generation from raw data.",
    href: "/projects/#text-albumentations",
  },
  {
    title: "bev-train",
    year: 2026,
    stars: 82,
    desc: "Train Jev-style decision models from a Qwen backbone.",
    href: "/projects/#bev-train",
  },
  {
    title: "neural-code",
    year: 2026,
    stars: 67,
    desc: "A coding-agent harness built from scratch in Python.",
    href: "/projects/#neural-code",
  },
  {
    title: "fast-rlm",
    year: 2026,
    stars: 481,
    desc: "Recursive Language Models for long context understanding.",
    href: "/projects/#fast-rlm",
  },
  {
    title: "context-engineering-dspy",
    year: 2025,
    stars: 233,
    desc: "Open-source Context Engineering course with DSPy.",
    href: "/projects/#context-engineering-dspy",
  },
] as const;

const VIDEOS = [
  {
    title: "Steering LLMs - Why neuron L23-N8799 turns Qwen absolutely evil (and how to find it)",
    id: "dOkKO4SoeRQ",
  },
  {
    title: "Rules of AI Interpretability just changed - Neural networks are already clean",
    id: "Yo5xgnIWGyg",
  },
  {
    title: "The Science of Neural Networks (Intro to Mechanistic Interpretability)",
    id: "ZCxQ_IhMHPY",
  },
  {
    title: "How to train INSANELY fast JEV Decision Models from scratch (architecture deep-dive)",
    id: "sF3CNPbWA8o",
  },
  {
    title: "DeepSeek just solved LLM inferencing (again)",
    id: "4xAU2bHazUs",
  },
  {
    title: "Let me explain Looped Transformers to you",
    id: "z0Y8-IUwBKE",
  },
] as const;

const ARTICLES = [
  {
    title: "Harness Evaluations",
    source: "X Article",
    date: "2026",
    desc: "How to design experiments that evaluate agentic harnesses, not just isolated model calls.",
    href: "https://x.com/neural_avb/status/2031417353666441266",
  },
  {
    title: "How Vision Language Models Are Trained from \"Scratch\"",
    source: "Towards Data Science",
    date: "Mar 2026",
    desc: "A deep dive into exactly how text-only language models are fine-tuned to see images.",
    href: "https://towardsdatascience.com/how-vision-language-models-are-trained-from-scratch/",
  },
  {
    title: "Agentic Harness Engineering",
    source: "X Article",
    date: "2026",
    desc: "A practical method for building agentic harnesses: scoped workflows, tool boundaries, evaluation loops, and failure handling.",
    href: "https://x.com/neural_avb/status/2027721962479288566",
  },
  {
    title: "How to Build Your Own Custom LLM Memory Layer from Scratch",
    source: "Towards Data Science",
    date: "Feb 2026",
    desc: "Step-by-step guide to building autonomous memory retrieval systems.",
    href: "https://towardsdatascience.com/how-to-build-your-own-custom-llm-memory-layer-from-scratch/",
  },
] as const;

const CREATOR = [
  {
    platform: "YouTube",
    url: "https://youtube.com/@avb_fj",
    label: "38.3K subscribers · 1.28M views",
    desc: "Deep learning explanations, paper reviews, project tutorials.",
    icon: Youtube,
  },
  {
    platform: "X",
    url: "https://x.com/neural_avb",
    label: "14.91K followers",
    desc: "High-signal ML insights and technical articles.",
    icon: X,
  },
  {
    platform: "Patreon",
    url: "https://patreon.com/NeuralBreakdownwithAVB",
    label: "2,500+ supporters · 140+ monthly paid members",
    desc: "Learn more.",
    icon: Star,
  },
] as const;

const LINKS = [
  { label: "paperbreakdown.com", href: "https://paperbreakdown.com", icon: Globe },
  { label: "neuralavb.com", href: "https://neuralavb.com", icon: Globe },
  { label: "github.com/avbiswas", href: "https://github.com/avbiswas", icon: Github },
  { label: "linkedin.com/in/avishek-biswas", href: "https://www.linkedin.com/in/avishek-biswas/", icon: Linkedin },
  { label: "youtube.com/@avb_fj", href: "https://youtube.com/@avb_fj", icon: Youtube },
  { label: "x.com/neural_avb", href: "https://x.com/neural_avb", icon: X },
  { label: "patreon.com", href: "https://patreon.com/NeuralBreakdownwithAVB", icon: Star },
  { label: "neural.avb@gmail.com", href: "mailto:neural.avb@gmail.com", icon: Mail },
] as const;

export default function UI() {
  const { theme, setTheme } = useTheme();

  return (
    <main className="min-h-dvh flex flex-col relative">
      <nav
        className="sticky top-0 z-40 flex w-full items-center justify-between px-6 py-4 backdrop-blur bg-background/80 border-b border-border"
        aria-label="Main navigation"
      >
        <Link
          href="#"
          className="flex items-center gap-2 font-bold tracking-tight text-foreground"
        >
          <div className="h-2 w-2 rounded-full bg-primary" /> {DATA.name}
        </Link>
        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.id}
              href={`#${link.id}`}
              className="hover:text-foreground transition-colors"
            >
              {link.label}
            </Link>
          ))}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Toggle theme"
          >
            <SunIcon className="size-5 dark:hidden" />
            <MoonIcon className="size-5 hidden dark:block" />
          </Button>
        </div>
        <div className="md:hidden">
          <Button variant="ghost" size="icon" aria-label="Menu">
            <span className="relative inline-block h-[5px] w-4">
              <span className="h-[2px] w-full bg-foreground rounded-sm" />
              <span className="absolute left-0 top-2 h-[2px] w-full bg-foreground rounded-sm" />
              <span className="absolute left-0 top-4 h-[2px] w-full bg-foreground rounded-sm" />
            </span>
          </Button>
        </div>
      </nav>

      <div className="relative z-10 max-w-2xl mx-auto py-12 px-6 sm:py-24">
        {/* Hero */}
        <section id="hero" className="space-y-8">
          <div className="flex flex-col items-center text-center gap-4">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <Avatar className="size-32 md:size-40 border ring-4 ring-muted">
                <AvatarImage alt={DATA.name} src={DATA.avatarUrl} />
                <AvatarFallback>{DATA.initials}</AvatarFallback>
              </Avatar>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
                {DATA.name}
              </h1>
              <p className="mt-2 text-sm font-medium tracking-wider text-primary uppercase">
                Senior AI Engineer · Founder · Educator
              </p>
              <p className="mt-4 text-muted-foreground max-w-[600px] text-center leading-relaxed">
                {DATA.description}
              </p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="flex flex-wrap justify-center gap-3"
            >
              {SOCIAL.slice(0, 4).map((s) => (
                <Link
                  key={s.name}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-background hover:bg-muted transition-colors text-sm font-medium text-foreground",
                    s.name === "Email" && "px-3"
                  )}
                >
                  <s.icon className="size-4" />
                  <span>{s.name}</span>
                </Link>
              ))}
            </motion.div>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-wrap justify-center gap-2 mt-6"
          >
            {SOCIAL.slice(4).map((s) => (
              <Link
                key={s.name}
                href={s.href}
                target={s.href.startsWith("http") ? "_blank" : undefined}
                rel={s.href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-background hover:bg-muted text-xs font-medium text-foreground transition-colors"
              >
                <s.icon className="size-3.5" />
                <span>{s.name}</span>
              </Link>
            ))}
          </motion.div>
        </section>

        <Separator className="my-12" />

        {/* Experience */}
        <section id="experience" className="space-y-10">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight">Experience</h2>
          </div>
          <div className="space-y-8">
            {EXPERIENCE.map((job) => (
              <div
                key={job.role}
                className="flex flex-col gap-2 group relative"
              >
                <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-foreground">{job.role}</h3>
                    <p className="text-sm text-muted-foreground">{job.type}</p>
                  </div>
                  <div className="text-right text-sm text-muted-foreground">
                    {job.dates}
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <a
                    href={job.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    {job.org}
                  </a>
                  <ExternalLink className="size-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden />
                </div>
                <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1 mt-2">
                  {job.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <Separator className="my-12" />

        {/* Education */}
        <section id="education" className="space-y-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight">Education</h2>
          </div>
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row items-baseline justify-between gap-2 p-3 rounded-lg border border-border bg-card hover:bg-muted transition-colors">
              <div className="flex flex-col gap-0.5">
                <h3 className="font-bold text-foreground">MS Computer Science</h3>
                <p className="text-sm text-muted-foreground">Clemson University, USA</p>
              </div>
              <div className="text-right text-sm text-muted-foreground">
                2019&ndash;2021 · GPA 4.0
              </div>
            </div>
          </div>
        </section>

        <Separator className="my-12" />

        {/* Awards */}
        <section id="awards" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight">Awards</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {AWARDS.map((award) => (
              <Card key={award.title} className="border border-border p-4">
                <CardHeader className="flex flex-row items-start justify-between gap-2 py-0">
                  <div className="flex flex-col gap-0.5">
                    <CardTitle className="text-sm font-bold text-foreground leading-none">
                      {award.title}
                    </CardTitle>
                    <CardDescription className="text-xs text-muted-foreground leading-relaxed">
                      {award.org}
                    </CardDescription>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">{award.year}</div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        <Separator className="my-12" />

        {/* Projects */}
        <section id="projects" className="space-y-8">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Projects</h2>
              <p className="text-sm text-muted-foreground">Also neural-txt, ntui, and more · Models and datasets on Hugging Face</p>
            </div>
            <Link href="/projects/" className="text-sm font-medium text-primary hover:underline">
              View all <ChevronRight className="size-4 inline ml-1" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {PROJECTS.map((p) => (
              <Card key={p.title} className="border border-border p-4 hover:border-primary/50 transition-colors">
                <div className="flex items-baseline justify-between gap-2 mb-3">
                  <h3 className="text-sm font-bold text-foreground">{p.title}</h3>
                  <span className="text-xs text-muted-foreground">{p.year}</span>
                </div>
                <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{p.desc}</p>
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1 text-xs font-mono text-muted-foreground">
                    <Star className="size-3.5 fill-yellow-400" /> {p.stars}
                  </span>
                  <Link
                    href={p.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto text-xs font-medium text-primary hover:underline"
                  >
                    Open <ExternalLink className="size-3.5 inline ml-0.5" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <Separator className="my-12" />

        {/* YouTube / Videos */}
        <section id="videos" className="space-y-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight">YouTube</h2>
            <Link href="/videos/" className="text-sm font-medium text-primary hover:underline">
              All videos <ChevronRight className="size-4 inline ml-1" />
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            Neural Breakdown with AVB · 38.3K subscribers · 1.28M views
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {VIDEOS.map((v) => (
              <Card key={v.id} className="border border-border p-0 overflow-hidden">
                <div className="aspect-video bg-muted relative overflow-hidden">
                  <a
                    href={`https://www.youtube.com/watch?v=${v.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block h-full"
                  >
                    <img
                      src={`https://img.youtube.com/vi/${v.id}/hqdefault.jpg`}
                      alt={v.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-end p-3 bg-gradient-to-t from-black/70 via-transparent to-transparent">
                      <Play className="size-6 text-white" />
                    </div>
                  </a>
                </div>
                <CardContent className="p-3">
                  <CardTitle className="text-sm font-bold leading-tight line-clamp-2">{v.title}</CardTitle>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <Separator className="my-12" />

        {/* Articles */}
        <section id="articles" className="space-y-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight">Articles</h2>
            <Link href="/articles/" className="text-sm font-medium text-primary hover:underline">
              All articles <ChevronRight className="size-4 inline ml-1" />
            </Link>
          </div>
          <div className="space-y-4">
            {ARTICLES.map((a) => (
              <Card key={a.title} className="border border-border p-4 hover:bg-muted transition-colors">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                    {a.source} · {a.date}
                  </span>
                  <a
                    href={a.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-base font-bold text-foreground hover:text-primary hover:underline transition-colors line-clamp-2"
                  >
                    {a.title}
                  </a>
                  <p className="text-sm text-muted-foreground line-clamp-2">{a.desc}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <Separator className="my-12" />

        {/* Creator */}
        <section id="creator" className="space-y-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight">Creator</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {CREATOR.map((c) => (
              <Card key={c.platform} className="border border-border p-4">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <c.icon className="size-5" />
                    <span className="font-bold text-foreground">{c.platform}</span>
                  </div>
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    {c.label}
                  </a>
                  <p className="text-xs text-muted-foreground">{c.desc}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <Separator className="my-12" />

        {/* Links */}
        <section id="links" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight">Links</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {LINKS.map((l) => (
              <a
                key={l.label}
                href={l.href}
                target={l.href.startsWith("http") ? "_blank" : undefined}
                rel={l.href.startsWith("http") ? "noopener noreferrer" : undefined}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-full border border-border bg-background hover:bg-muted text-sm font-medium text-foreground transition-colors",
                  l.href.startsWith("mailto") ? "max-w-[220px] truncate" : ""
                )}
              >
                <l.icon className="size-4" />
                <span className="truncate">{l.label}</span>
              </a>
            ))}
          </div>
        </section>

        <div className="mt-16 mb-8 text-center text-xs text-muted-foreground">
          Built with Next.js, Tailwind, and shadcn/ui
        </div>
      </div>
    </main>
  );
}
