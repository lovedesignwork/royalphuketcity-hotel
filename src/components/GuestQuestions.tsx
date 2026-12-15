import { FAQJsonLd } from "@/components/JsonLd";
import ServerCopy from "@/components/i18n/ServerCopy";
import type { FAQItem } from "@/lib/seo-pages-data";

export default function GuestQuestions({
  faqs,
  label = "Common Questions",
  title = "Frequently Asked Questions",
}: {
  faqs: FAQItem[];
  label?: string;
  title?: string;
}) {
  if (!faqs.length) return null;
  return (
    <ServerCopy><>
      <FAQJsonLd faqs={faqs} />
      <section className="py-16 md:py-20 bg-[--color-surface]">
        <div className="container mx-auto px-6">
          <div className="min-w-0">
            <div className="text-center mb-12">
              <p className="text-[--color-accent] uppercase tracking-widest text-sm mb-4">
                {label}
              </p>
              <h2 className="font-heading text-3xl md:text-4xl text-[--color-text-primary]">
                {title}
              </h2>
            </div>
            <div className="space-y-4">
              {faqs.map((faq, index) => (
                <details
                  key={index}
                  className="group bg-white border border-gray-200 hover:border-[#8B7355] transition-colors"
                >
                  <summary className="flex items-center justify-between p-4 sm:p-6 cursor-pointer list-none focus-visible:outline-2 focus-visible:outline-[#806849]">
                    <h3 className="font-heading text-lg text-[--color-text-primary] pr-4 min-w-0 [overflow-wrap:anywhere]">
                      {faq.question}
                    </h3>
                    <span className="flex-shrink-0 w-8 h-8 border border-[#8B7355] flex items-center justify-center group-open:bg-[#8B7355] transition-colors">
                      <svg
                        className="w-4 h-4 text-[#8B7355] group-open:text-white transition-transform group-open:rotate-180"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </span>
                  </summary>
                  <div className="px-4 sm:px-6 pb-6 pt-0 [overflow-wrap:anywhere]">
                    <p className="text-[--color-text-secondary] leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>
    </></ServerCopy>
  );
}
