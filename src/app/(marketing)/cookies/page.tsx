import type { Metadata } from "next";

import { CookieSettingsLink } from "@/components/site/cookie-consent";
import { PageHero } from "@/design-system/layout/page-hero";
import { Section } from "@/design-system/layout/section";
import { TextLink } from "@/design-system/atoms/text-link";

export const metadata: Metadata = {
  title: "Cookies",
  description:
    "Jaké cookies web používá, k čemu je potřebuju a jak svůj souhlas kdykoli změníš.",
  alternates: { canonical: "/cookies" },
};

const COOKIES = [
  {
    name: "_ga, _ga_*",
    tool: "Google Analytics",
    purpose: "Rozliší nové a vracející se návštěvy.",
    duration: "2 roky",
  },
  {
    name: "_clck",
    tool: "Microsoft Clarity",
    purpose: "Spojí tvoje návštěvy v jednu anonymní historii.",
    duration: "1 rok",
  },
  {
    name: "_clsk",
    tool: "Microsoft Clarity",
    purpose: "Spojí stránky jedné návštěvy do jednoho záznamu.",
    duration: "1 den",
  },
];

export default function CookiesPage() {
  return (
    <>
      <PageHero
        eyebrow="Cookies"
        title="Co měřím a proč."
        lead="Chci, aby web dělal svou práci. Proto sleduju, kudy jím lidé procházejí a kde odcházejí. Nic z toho ale nezapnu bez tvého souhlasu."
      />

      <Section title="K čemu to je">
        <div className="flex max-w-2xl flex-col gap-4 text-muted-foreground">
          <p>
            <strong className="text-foreground">Google Analytics</strong> mi
            ukáže čísla: kolik lidí web navštíví, odkud přišli, které stránky
            čtou a v kterém kroku rezervace to vzdají.
          </p>
          <p>
            <strong className="text-foreground">Microsoft Clarity</strong> mi
            ukáže proč. Vidím anonymní záznam pohybu po stránce a mapu kliků,
            takže poznám, kde je něco nejasné nebo nefunguje. Texty, které
            vyplňuješ do formulářů, se nezaznamenávají.
          </p>
          <p>
            Data neprodávám, nepoužívám je na reklamu a nespojuju je s tvým
            jménem ani e-mailem. Klientská zóna se neměří vůbec.
          </p>
        </div>
      </Section>

      <Section title="Jaké cookies se ukládají">
        <div className="flex max-w-2xl flex-col gap-4">
          <p className="text-muted-foreground">
            Jen po kliknutí na Přijmout. Když odmítneš, Google Analytics
            dostane pouze anonymní signál o návštěvě bez cookies a Clarity se
            nenačte vůbec.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead className="text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="py-2 pr-4 font-medium">Cookie</th>
                  <th className="py-2 pr-4 font-medium">Nástroj</th>
                  <th className="py-2 pr-4 font-medium">Účel</th>
                  <th className="py-2 font-medium">Platnost</th>
                </tr>
              </thead>
              <tbody>
                {COOKIES.map((c) => (
                  <tr key={c.name} className="border-b border-border">
                    <td className="py-2 pr-4 font-mono text-xs">{c.name}</td>
                    <td className="py-2 pr-4">{c.tool}</td>
                    <td className="py-2 pr-4">{c.purpose}</td>
                    <td className="py-2">{c.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-muted-foreground">
            Zpracovateli dat jsou Google Ireland Ltd. a Microsoft Ireland
            Operations Ltd. Souhrnné statistiky v Google Analytics uchovávám
            14 měsíců.
          </p>
        </div>
      </Section>

      <Section title="Změna souhlasu">
        <div className="flex max-w-2xl flex-col gap-4 text-muted-foreground">
          <p>
            Souhlas můžeš kdykoli změnit nebo odvolat. Po odvolání cookies z
            prohlížeče smažu a měření se vypne.
          </p>
          <CookieSettingsLink className="w-fit cursor-pointer text-foreground underline underline-offset-2" />
          <p>
            Máš otázku k datům? Napiš mi na{" "}
            <TextLink
              href="mailto:martinpavlovsky@email.cz"
              className="text-foreground"
            >
              martinpavlovsky@email.cz
            </TextLink>
            .
          </p>
        </div>
      </Section>
    </>
  );
}
