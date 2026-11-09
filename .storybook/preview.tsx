import type { Decorator, Preview } from "@storybook/nextjs-vite";

import "./fonts.css";
import "../src/app/globals.css";

if (typeof document !== "undefined") {
  document.documentElement.classList.add("antialiased");
  document.documentElement.lang = "cs";
}

// All three zones (web, client zone, admin) share one token set, so stories need no zone switch.
const withPage: Decorator = (Story) => (
  <div className="bg-background p-6 text-foreground">
    <Story />
  </div>
);

const preview: Preview = {
  decorators: [withPage],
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
