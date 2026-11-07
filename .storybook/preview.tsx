import type { Decorator, Preview } from "@storybook/nextjs-vite";

import "./fonts.css";
import "../src/app/globals.css";

if (typeof document !== "undefined") {
  document.documentElement.classList.add("antialiased");
  document.documentElement.lang = "cs";
}

// The app has three zones that share one token set; the client zone re-themes itself through
// .client-theme on its layout wrapper (src/app/client/layout.tsx). Every story can be viewed in
// each zone from the toolbar.
const withZone: Decorator = (Story, context) => {
  const zone = context.globals.zone ?? "web";
  return (
    <div
      data-zone={zone}
      className={zone === "klient" ? "client-theme bg-background p-6 text-foreground" : "bg-background p-6 text-foreground"}
    >
      <Story />
    </div>
  );
};

const preview: Preview = {
  globalTypes: {
    zone: {
      description: "Zóna aplikace",
      toolbar: {
        title: "Zóna",
        icon: "browser",
        items: [
          { value: "web", title: "Web" },
          { value: "klient", title: "Klientská zóna" },
          { value: "admin", title: "Admin" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { zone: "web" },
  decorators: [withZone],
  parameters: {
    layout: "fullscreen",
    controls: { expanded: true },
    a11y: { test: "todo" },
    options: {
      storySort: {
        order: [
          "Úvod",
          "Katalog",
          "Tokeny",
          "Atomy",
          ["Tlačítka", "Formulář", "Štítky a ikony", "Text a navigace", "Struktura"],
          "Molekuly",
          ["Formulář", "Obsah", "Zpětná vazba"],
          "Organismy",
          "Kostra",
        ],
      },
    },
  },
  tags: ["autodocs"],
};

export default preview;
