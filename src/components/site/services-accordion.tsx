import { ServicesList } from "@/components/site/services-list";
import {
  resolveServiceContent,
  SERVICES_CONTENT,
  type ServicesListContext,
} from "@/lib/services-content";

// The services accordion as used on the homepage and /sluzby — one place
// that turns SERVICES_CONTENT into list items (icons rendered here, on the
// server, since ServicesList is a client component), applies each
// service's per-page `contextOverrides`, and picks the page's default
// state: the homepage starts collapsed (a teaser), /sluzby opens the first
// service. The expanded panel's photo is the service's first collage photo
// (the phone with the plan) when it has a gallery, so the list and the
// detail page show the same "this is what you get" shot.
export function ServicesAccordion({ context }: { context: ServicesListContext }) {
  return (
    <ServicesList
      defaultOpen={context === "sluzby"}
      services={SERVICES_CONTENT.map((service) => {
        const resolved = resolveServiceContent(service, context);
        const listPhoto = service.listPhoto ?? service.gallery?.[0];
        return {
          ...resolved,
          image: listPhoto?.src ?? resolved.image,
          imageAlt: listPhoto?.alt,
          imagePosition: listPhoto?.position,
          icon: <service.icon className="size-5" strokeWidth={1.5} />,
        };
      })}
    />
  );
}
