"use client";

import { CircleHelp, ImageOff } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

// Marks where a real screenshot will go once we have one to embed (a
// pasted chat image isn't a file this build can reference) — swap this out
// for an actual <img> at that point, same spot in the step.
function ImagePlaceholder({ label }: { label: string }) {
  return (
    <span className="mt-2 flex items-center gap-2 rounded-lg border border-dashed border-border bg-muted/50 px-3 py-4 text-xs text-muted-foreground">
      <ImageOff className="size-4 shrink-0" strokeWidth={1.75} />
      {label}
    </span>
  );
}

function HelpStep({
  index,
  title,
  children,
}: {
  index: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-chip text-xs font-medium text-chip-foreground">
        {index}
      </span>
      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-foreground">{title}</span>
        <div className="text-sm text-muted-foreground">{children}</div>
      </div>
    </div>
  );
}

export function NutritionPlanHelp({ className }: { className?: string }) {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  return (
    <Sheet>
      <SheetTrigger
        render={
          <button
            type="button"
            className={cn(
              "flex shrink-0 cursor-pointer items-center gap-1.5 text-sm text-muted-foreground underline decoration-dotted hover:text-foreground",
              className
            )}
          />
        }
      >
        <CircleHelp className="size-4" strokeWidth={1.75} />
        Jak na jídelníček?
      </SheetTrigger>
      <SheetContent side={isDesktop ? "right" : "bottom"} className="w-full gap-0 p-0">
        <div className="flex shrink-0 flex-col gap-2 border-b py-4 pr-12 pl-6">
          <Eyebrow>Nápověda</Eyebrow>
          <SheetTitle className="text-lg font-medium tracking-tight text-foreground">
            Jak na jídelníček
          </SheetTitle>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto px-6 py-5">
          <p className="text-sm text-muted-foreground">
            Každé jídlo se skládá z bílkovin, sacharidů a tuků. Jednotlivé
            zdroje najdeš rozřazené v tabulkách pod sebou — stačí si vybrat, na
            co máš zrovna chuť. Gramáž je vždycky syrová váha suroviny, ne
            hotového jídla.
          </p>

          <HelpStep index={1} title="Vybírej v pořadí bílkoviny → sacharidy → tuky">
            Nejdřív si vyber surovinu z tabulky Bílkoviny, pak stejně doplň
            Sacharidy. Tuky přidávej až nakonec, a jen pokud ještě nemáš
            splněné požadované skóre jídla.
          </HelpStep>

          <HelpStep index={2} title="Skóre a požadované skóre jídla">
            <span className="flex flex-wrap items-center gap-1.5">
              Energeticky vydatnější suroviny mají vyšší
              <Badge variant="outline" className="align-middle">
                skóre
              </Badge>
              . Cílem je součtem skóre vybraných surovin trefit skóre celého
              jídla — obvykle 4 body, stejně u hlavních jídel i u svačin
              (vidíš ho v badge u názvu jídla).
            </span>
          </HelpStep>

          <HelpStep index={3} title="Porce, Gramáž a Energie">
            Porce ukazuje orientační množství v běžných jednotkách (lžíce,
            plátky, kus...), Gramáž přesnou váhu a Energie kolik to je kcal —
            jen pro představu, nic si nemusíš sám(a) počítat. Gramáž je vždy
            syrová váha, před vařením nebo pečením — maso, rýže, těstoviny i
            luštěniny po uvaření naváží víc, než vidíš v tabulce.
            <ImagePlaceholder label="Sem přijde obrázek s popiskem tabulky" />
          </HelpStep>

          <HelpStep index={4} title="Suroviny lze kombinovat i v poměru">
            Místo jedné suroviny můžeš vzít dvě ze stejné tabulky. Odeber si z
            jedné určitý díl množství a stejný díl doplň z druhé — výsledné
            skóre pak odpovídá té surovině, které je v kombinaci víc.
            <span className="mt-2 block rounded-lg bg-muted px-3 py-2 text-xs">
              Např. vyberu Kuřecí šunku &gt;90 % (120 g). Abych mohl přidat i
              Eidam 30 % (75 g), odeberu ze šunky třetinu — zbyde 80 g. Tu
              třetinu doplním eidamem, tedy 25 g. Dohromady mám 80 g šunky +
              25 g eidamu.
            </span>
          </HelpStep>

          <HelpStep index={5} title='Skóre "D" — bereš z něj jen část'>
            <span className="flex flex-wrap items-center gap-1.5">
              Pár vydatnějších surovin (mléko, müsli, cheddar, tvaroh...) má
              místo čísla skóre
              <Badge variant="outline" className="align-middle">
                D
              </Badge>
              . Uvedené množství je pořád „100 % skóre“ jako u ostatních, ale
              takhle vydatnou surovinu neber celou — vezmi si jen její část
              (třeba polovinu nebo čtvrtinu) a zbytek skóre doplň jinou
              surovinou stejným poměrovým způsobem jako v kroku 4.
            </span>
          </HelpStep>
        </div>
      </SheetContent>
    </Sheet>
  );
}
