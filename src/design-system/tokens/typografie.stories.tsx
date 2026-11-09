import type { Meta, StoryObj } from "@storybook/nextjs-vite"

const ROLES = [
  { cls: "text-display", name: "text-display", use: "Hlavní nadpis stránky na webu", sample: "Domluvme si úvodní setkání." },
  { cls: "text-headline", name: "text-headline", use: "Nadpis sekce na webu, přihlášení", sample: "Jak spolupráce probíhá" },
  { cls: "text-h1", name: "text-h1", use: "Nadpis stránky (PageHeader)", sample: "Vstupní dotazník" },
  { cls: "text-h2", name: "text-h2", use: "Nadpis sekce (SectionHeader)", sample: "Nejbližší termíny" },
  { cls: "text-h3", name: "text-h3", use: "Nadpis karty nebo panelu", sample: "Poznámky" },
  { cls: "text-h4", name: "text-h4", use: "Popisek skupiny nad seznamem", sample: "Naplánované" },
  { cls: "text-base", name: "text-base", use: "Delší text", sample: "Plán podle tvých dat, bez extrémů a bez výmluv." },
  { cls: "text-sm", name: "text-sm", use: "Běžný text v aplikaci", sample: "Potvrzení a detaily ti přijdou na e-mail." },
  { cls: "text-xs text-muted-foreground", name: "text-xs", use: "Popisky, nápověda", sample: "Uloží se jen pokud se cíl změní." },
  { cls: "text-xs font-medium uppercase tracking-eyebrow text-muted-foreground", name: "Eyebrow", use: "Malý nadpis nad titulkem", sample: "Rezervace" },
]

function Roles() {
  return (
    <div className="flex flex-col divide-y divide-border">
      {ROLES.map((role) => (
        <div key={role.name} className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr] sm:items-baseline sm:gap-6">
          <div className="flex flex-col">
            <code className="text-xs text-foreground">{role.name}</code>
            <span className="text-xs text-muted-foreground">{role.use}</span>
          </div>
          <span className={role.cls}>{role.sample}</span>
        </div>
      ))}
    </div>
  )
}

const meta = { title: "Tokeny/Typografie", tags: ["!autodocs"] } satisfies Meta

export default meta

/**
 * Role nesou velikost, výšku řádku, váhu i proložení najednou, takže nadpis nemůže v žádné zóně
 * „ujet“. Váha nadpisů je všude `medium` (R3). Nadpisy (`text-display` až `text-h4`) mají písmo
 * Bricolage Grotesque, běžný text Geist. Každý nadpis v aplikaci používá jednu z těchto rolí.
 */
export const Role: StoryObj = { render: () => <Roles /> }
