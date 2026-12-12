"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQ_ITEMS = [
  {
    id: "sources",
    question: "Where do the car prices and specifications come from?",
    answer:
      "All specifications and prices are compiled from official Indian manufacturer websites and published Bharat NCAP / Global NCAP / ASEAN NCAP / Euro NCAP safety reports. Every car and comparison column displays its official source URL and verification date.",
  },
  {
    id: "updates",
    question: "How often are prices and specs updated?",
    answer:
      "Each model and variant carries an explicit 'Verified' date stamp in the database. Dataset updates are validated via automated schema and sanity checks (preventing negative prices or impossible mileage numbers) before being seeded.",
  },
  {
    id: "ex-showroom-on-road",
    question: "What is the difference between ex-showroom and approx. on-road price?",
    answer:
      "Ex-showroom price is the manufacturer's base retail price (excluding registration and insurance). Approx. on-road (Delhi) adds estimated RTO road tax, registration, and basic insurance for reference—actual on-road prices differ across Indian states and cities.",
  },
  {
    id: "compare-count",
    question: "How many cars can I compare at once, and can I mix segments?",
    answer:
      "You can compare 2 to 4 variants side by side, both within the same segment and across segments (for example, comparing a compact SUV against a sedan and an MPV). Every comparison generates a permanent shareable URL.",
  },
  {
    id: "variants",
    question: "Are individual trims and fuel variants included?",
    answer:
      "Yes. Models include major representative variants across Petrol, Diesel, CNG, Strong Hybrid, and Electric (EV) powertrains and Manual/AT/CVT/DCT/AMT transmissions. Switch to 'All Variants' on the Browse page or select trims on any car detail page.",
  },
  {
    id: "disclaimer",
    question: "Are these prices final for booking a car?",
    answer:
      "No. Prices and specs are indicative; verify with the dealer. State taxes, local levies, insurance add-ons, optional packages, and manufacturer price revisions can change your final on-road quote.",
  },
];

export function FaqAccordion() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  return (
    <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:py-20">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400">
          FAQ
        </p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Frequently asked questions
        </h2>
      </div>

      <div className="mt-10 divide-y divide-slate-200 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {FAQ_ITEMS.map((item) => {
          const isOpen = openId === item.id;
          const buttonId = `faq-btn-${item.id}`;
          const panelId = `faq-panel-${item.id}`;

          return (
            <div key={item.id}>
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-sm font-bold text-slate-900 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600 sm:text-base dark:text-white dark:hover:bg-slate-800/60"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </h3>
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                hidden={!isOpen}
                className="px-6 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300"
              >
                {item.answer}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
