import { Headset } from 'lucide-react';
import { HOME_COPY } from '@/content/home';
import { useConfigPublic } from '@/hooks/queries/useCatalog';
import { ConsultTechnicianButton } from '@/components/common/ConsultTechnicianButton';
import { LOGO_MARK_PATHS, LOGO_MARK_VIEWBOX } from '@/components/layout/logoPaths';

/**
 * «اسأل فنّي» band (C7) on ink. Rendered only when the server sends a consult number
 * (OQ-08), like the button itself.
 */
export function ConsultBand() {
  const config = useConfigPublic();
  if (!config.data?.consultPhone) return null;
  const copy = HOME_COPY.consult;

  return (
    <section aria-labelledby="home-consult" className="container-page py-14 sm:py-20">
      <div className="relative overflow-hidden rounded-card bg-ink px-6 py-10 text-stone shadow-lift sm:px-10 sm:py-12">
        <svg
          aria-hidden="true"
          viewBox={LOGO_MARK_VIEWBOX}
          fill="currentColor"
          className="absolute -bottom-10 -end-6 h-56 w-auto text-teal/25"
        >
          {LOGO_MARK_PATHS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </svg>
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-4">
            <span
              aria-hidden="true"
              className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-full bg-teal-700 text-white sm:flex"
            >
              <Headset className="h-7 w-7" />
            </span>
            <div className="max-w-xl space-y-2">
              <p className="text-caption text-teal-300">{copy.eyebrow}</p>
              <h2 id="home-consult" className="text-heading text-white">
                {copy.title}
              </h2>
              <p className="text-stone/80">{copy.lead}</p>
            </div>
          </div>
          <ConsultTechnicianButton variant="onDark" className="relative" />
        </div>
      </div>
    </section>
  );
}
