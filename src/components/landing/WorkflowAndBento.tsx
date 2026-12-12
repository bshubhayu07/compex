import {
  Award,
  CheckCircle2,
  ExternalLink,
  Fuel,
  IndianRupee,
  Layers,
  Scale,
  Search,
  ShieldCheck,
  Wrench,
} from "lucide-react";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Pick segment",
    description: "Start in SUV, MUV / MPV, or Sedan—or compare across segments freely.",
    tags: ["SUV", "MUV", "Sedan"],
    Icon: Layers,
  },
  {
    step: "02",
    title: "Choose cars",
    description:
      "Filter by budget slider, fuel type, or brand and add 2 to 4 variants to your tray.",
    tags: ["Petrol", "Hybrid", "EV"],
    Icon: Search,
  },
  {
    step: "03",
    title: "Compare 20+ specs",
    description: "Inspect all 31 attributes side by side with automatic best-value row highlights.",
    tags: ["31 Specs", "Auto Winners"],
    Icon: Scale,
  },
  {
    step: "04",
    title: "Decide with verified sources",
    description:
      "Audit official OEM links, NCAP ratings, and last-verified dates before visiting a dealer.",
    tags: ["OEM Links", "Verified Date"],
    Icon: CheckCircle2,
  },
];

export function WorkflowAndBento() {
  return (
    <>
      {/* Section 5: From search to decision 4-step flow */}
      <section className="border-y border-slate-200/80 bg-slate-50/70 py-16 dark:border-slate-800/80 dark:bg-slate-900/40 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400">
              Workflow
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              From search to decision in four steps
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map(({ step, title, description, tags, Icon }) => (
              <div
                key={step}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  {/* Mini illustrated header card */}
                  <div className="mb-4 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700/10 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-400 dark:text-slate-500">
                      STEP {step}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {description}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5 pt-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Feature Bento Grid */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400">
            Features
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Everything you need to evaluate Indian cars objectively
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-6">
          {/* 1. Side-by-side compare (wide) */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs md:col-span-3 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-400">
                <Scale className="h-4 w-4" aria-hidden="true" />
                Side-by-side compare
              </span>
              <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                Compare up to 4 variants across any segment
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Put an SUV next to a Sedan or 7-seater MUV, filter to differences only, and share a
                permanent URL.
              </p>
            </div>
            {/* Mini UI visual */}
            <div className="mt-5 grid grid-cols-4 gap-2 rounded-2xl border border-slate-100 bg-slate-50 p-3 text-center text-[11px] dark:border-slate-800 dark:bg-slate-950/60">
              {["SUV", "Sedan", "MUV", "EV"].map((seg, i) => (
                <div
                  key={seg}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-2 font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <span className="block text-[10px] text-slate-400">Slot {i + 1}</span>
                  <span>{seg}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Best-value highlighting (wide) */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs md:col-span-3 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                <Award className="h-4 w-4" aria-hidden="true" />
                Best-value highlighting
              </span>
              <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                Automatic winners on every comparable row
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Lowest price, highest power, largest boot, and equipped safety tech are highlighted
                in green automatically.
              </p>
            </div>
            <div className="mt-5 space-y-2 rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-2 font-bold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200">
                  ₹11.70 L · Lowest
                </div>
                <div className="rounded-lg bg-white px-2.5 py-2 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                  ₹13.76 L
                </div>
                <div className="rounded-lg bg-white px-2.5 py-2 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                  ₹20.11 L
                </div>
              </div>
            </div>
          </div>

          {/* 3. Ex-showroom vs on-road price */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs md:col-span-2 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-400">
                <IndianRupee className="h-4 w-4" aria-hidden="true" />
                Transparent pricing
              </span>
              <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                Ex-showroom vs approx. on-road
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Compare factory ex-showroom prices alongside indicative Delhi on-road estimates.
              </p>
            </div>
            <div className="mt-4 space-y-1.5 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex justify-between">
                <span className="text-slate-500">Ex-Showroom</span>
                <span className="font-bold text-slate-900 dark:text-white">₹11,70,000</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">On-Road (Delhi*)</span>
                <span className="font-bold text-blue-700 dark:text-blue-400">₹13,65,000</span>
              </div>
            </div>
          </div>

          {/* 4. Mileage & efficiency */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs md:col-span-2 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-400">
                <Fuel className="h-4 w-4" aria-hidden="true" />
                Mileage &amp; efficiency
              </span>
              <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                Unit-aware Petrol, Hybrid, CNG &amp; EV
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                ARAI km/l, km/kg, and EV driving range never produce misleading cross-unit winners.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5 rounded-xl border border-slate-100 bg-slate-50 p-3 text-[11px] font-semibold dark:border-slate-800 dark:bg-slate-950/60">
              <span className="rounded-md bg-white px-2 py-1 text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                27.97 km/l
              </span>
              <span className="rounded-md bg-white px-2 py-1 text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                33.73 km/kg
              </span>
              <span className="rounded-md bg-white px-2 py-1 text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                489 km EV
              </span>
            </div>
          </div>

          {/* 5. Safety ratings and ADAS */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs md:col-span-2 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Safety &amp; ADAS
              </span>
              <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                Global / Bharat NCAP &amp; active tech
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Check crash stars, airbag counts, ESC, ABS+EBD, and Level 2 ADAS side by side.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5 rounded-xl border border-slate-100 bg-slate-50 p-3 text-[11px] font-bold dark:border-slate-800 dark:bg-slate-950/60">
              <span className="rounded-md bg-emerald-100 px-2 py-1 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                5★ BNCAP
              </span>
              <span className="rounded-md bg-white px-2 py-1 text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                6+ Airbags
              </span>
              <span className="rounded-md bg-white px-2 py-1 text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                ADAS L2
              </span>
            </div>
          </div>

          {/* 6. Ownership & warranty */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs md:col-span-3 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-400">
                <Wrench className="h-4 w-4" aria-hidden="true" />
                Ownership &amp; warranty
              </span>
              <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                Standard warranty &amp; service intervals
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Factor in multi-year warranty coverage and 10,000–20,000 km periodic service
                intervals before buying.
              </p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
              <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                <span className="block text-[10px] text-slate-400">Warranty</span>
                <span className="font-bold text-slate-900 dark:text-white">Up to 6 Yrs</span>
              </div>
              <div className="rounded-lg bg-white p-2 dark:bg-slate-900">
                <span className="block text-[10px] text-slate-400">Service Interval</span>
                <span className="font-bold text-slate-900 dark:text-white">10k–20k km</span>
              </div>
            </div>
          </div>

          {/* 7. Official source & verified date */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs md:col-span-3 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-400">
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Source provenance
              </span>
              <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                Official OEM source &amp; verified date on every car
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Every variant links back to its manufacturer page with an explicit verification date
                and shows &ldquo;Not available&rdquo; instead of guessed values.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/60">
              <span className="font-semibold text-blue-700 dark:text-blue-400">
                https://cars.tatamotors.com/suv/nexon ↗
              </span>
              <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                Verified 12 Dec 2026
              </span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
