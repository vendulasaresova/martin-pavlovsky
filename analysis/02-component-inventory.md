# 02 · Component inventory

Complete list of the 154 files in `src/components`. Machine-readable version with props, variants, every importing file and dependencies: [`component-inventory.json`](component-inventory.json).

**How it was built.** Static scan at commit `c418d69`:
- **Uses** is the number of distinct files that import the module, through the `@/components/...` alias or a `./sibling` import. It counts importing files, not JSX call sites.
- **Purpose** is the file's own leading doc comment, shortened. Where a file has none, it is a one-line summary written during review.
- **Props and variants** in the JSON are best-effort regex extractions. Always confirm them in the source before relying on them.

**Status** values:
- *active*: has at least one importer.
- *dead*: zero importers anywhere in `src`. Verified by grepping the file name and the export name.
- *style-guide only*: imported only by `/style-guide`.

## Summary

| | Count |
|---|---|
| Component files | 154 (23,913 lines) |
| Active | 150 |
| Dead (0 importers) | 3: `inbody-body-map.tsx`, `theme-toggle-icon.tsx`, `ui/progress.tsx` |
| Style-guide only | 1: `theme-toggle.tsx` (dark mode is OS-driven only; users have no toggle) |
| Used by exactly 1 file | 77 (50 %): mostly feature organisms, which is expected |
| Largest files | `admin/nutrition-plan-editor.tsx` 2,407 lines · `client/intake-wizard.tsx` 1,215 · `ui/sidebar.tsx` 723 · `admin/training-plan-days-editor.tsx` 679 · `admin/training-log-editor.tsx` 607 |

**Most-used building blocks** (importing files): `ui/button` 79 · `ui/card` 47 · `ui/label` 31 · `ui/input` 28 · `ui/badge` 23 · `ui/eyebrow` 23 · `ui/drawer` 14 · `admin/form-select` 13 · `site/page-section` 13 · `site/site-button` 10 · `ui/sheet` 10 · `ui/textarea` 10.

**Structural smells found while inventorying:**
- **`DeleteIconButton`, an atom, is exported from an organism.** It is defined in `admin/training-plan-days-editor.tsx` (line 119) and imported by `admin/measurements-table.tsx:8` and `admin/inbody-measurements-table.tsx:8`. Shared atoms should live in `ui/`.
- **`ui/drawer.tsx` is not a shadcn primitive.** It is a local Dialog-API re-skin that slides in responsively (`ui/drawer.tsx:11-19`). Its name collides with shadcn's own `Drawer` (vaul), which could confuse future `shadcn add` runs.
- **`site/page-section.tsx` exports 4 layout primitives** (`PageHero`, `Section`, `FeatureList`, `CtaBanner`) under a single file name.
- **`client/data-table.tsx` exports a generic `Table`** that is not in `ui/`, yet admin tables don't use it (see `04` § Tables).


## Primitives: `src/components/ui` (30)

| Component | File | Purpose | Uses | Status | Key deps |
|---|---|---|---:|---|---|
| `Button` | `components/ui/button.tsx` | shadcn Button primitive with cva variant/size scale (+ app "xl" web size). | 79 | active | @base-ui/react/button, class-variance-authority |
| `Card` | `components/ui/card.tsx` | shadcn Card + slots, extended with `elevated` / `interactive` props. | 47 | active |  |
| `Label` | `components/ui/label.tsx` | shadcn Label primitive. | 31 | active |  |
| `Input` | `components/ui/input.tsx` | shadcn Input primitive. | 28 | active | @base-ui/react/input |
| `Badge` | `components/ui/badge.tsx` | shadcn Badge primitive with cva variants (+ app-specific "wine", "slate"). | 23 | active | @base-ui/react/merge-props, @base-ui/react/use-render, class-variance-authority |
| `Eyebrow` | `components/ui/eyebrow.tsx` | The small uppercase, letter-spaced label used above section headings, sheet titles, and page headers throughout the app (marketing sections,… | 23 | active |  |
| `Dialog` | `components/ui/drawer.tsx` | A drop-in replacement for `@/components/ui/dialog`, exporting the exact same `Dialog.*` names so a screen can switch a centered modal to a slide-in… | 14 | active | button, @base-ui/react/dialog |
| `Sheet` | `components/ui/sheet.tsx` | shadcn Sheet (side panel) primitive. | 10 | active | button, @base-ui/react/dialog |
| `Textarea` | `components/ui/textarea.tsx` | shadcn Textarea primitive. | 10 | active |  |
| `Toaster` | `components/ui/toast.tsx` | A single global manager (not the useToastManager() hook) so any client component — a delete confirmation, a save action's completion handler — can… | 9 | active | @base-ui/react/toast |
| `ConfirmDialog` | `components/ui/confirm-dialog.tsx` | In-app replacement for window.confirm() — same "render a trigger, ask before running something hard to undo" job, but styled like the rest of the app… | 8 | active | button, dialog |
| `Select` | `components/ui/select.tsx` | shadcn Select (Base UI) primitive. | 8 | active | @base-ui/react/select |
| `Dialog` | `components/ui/dialog.tsx` | shadcn centered modal Dialog primitive. | 7 | active | button, @base-ui/react/dialog |
| `Collapsible` | `components/ui/collapsible.tsx` | shadcn Collapsible primitive. | 5 | active | @base-ui/react/collapsible |
| `Combobox` | `components/ui/combobox.tsx` | shadcn Combobox (Base UI) primitive. | 5 | active | button, input-group, @base-ui/react |
| `Calendar` | `components/ui/calendar.tsx` | shadcn Calendar over react-day-picker. | 4 | active | button, react-day-picker |
| `Checkbox` | `components/ui/checkbox.tsx` | shadcn Checkbox primitive. | 4 | active | @base-ui/react/checkbox |
| `InputGroup` | `components/ui/input-group.tsx` | shadcn InputGroup (input + addons) primitive. | 4 | active | button, input, textarea, class-variance-authority |
| `RichTextEditor` | `components/ui/rich-text-editor.tsx` | Uncontrolled, like DatePickerField/TimePickerField — manages its own editor state and syncs the rendered HTML into a hidden `name`d input, so it… | 4 | active | button, @tiptap/extension-placeholder, @tiptap/react, @tiptap/starter-kit |
| `DropdownMenu` | `components/ui/dropdown-menu.tsx` | shadcn DropdownMenu primitive. | 3 | active | @base-ui/react/menu |
| `Accordion` | `components/ui/accordion.tsx` | shadcn Accordion (Base UI) primitive. | 2 | active | @base-ui/react/accordion |
| `Sidebar` | `components/ui/sidebar.tsx` | shadcn Sidebar system (admin navigation). | 2 | active | button, input, separator, sheet, @base-ui/react/merge-props, @base-ui/react/use-render, class-variance-authority |
| `Tabs` | `components/ui/tabs.tsx` | shadcn Tabs primitive. | 2 | active | @base-ui/react/tabs |
| `Tile` | `components/ui/tile.tsx` | Shared card shape for the public site's "Služby" tiles and the client zone's dashboard tiles: icon + title + arrow up top, arbitrary content pinned… | 2 | active | card |
| `Popover` | `components/ui/popover.tsx` | shadcn Popover primitive. | 1 | active | @base-ui/react/popover |
| `RadioGroup` | `components/ui/radio-group.tsx` | shadcn RadioGroup primitive. | 1 | active | @base-ui/react/radio, @base-ui/react/radio-group |
| `Separator` | `components/ui/separator.tsx` | shadcn Separator primitive. | 1 | active | @base-ui/react/separator |
| `Skeleton` | `components/ui/skeleton.tsx` | shadcn Skeleton primitive. | 1 | active |  |
| `Tooltip` | `components/ui/tooltip.tsx` | shadcn Tooltip primitive. | 1 | active | @base-ui/react/tooltip |
| `Progress` | `components/ui/progress.tsx` | shadcn Progress primitive (unused). | 0 | dead (0 importers) |  |

## Shared across zones: `src/components/*.tsx` (21)

| Component | File | Purpose | Uses | Status | Key deps |
|---|---|---|---:|---|---|
| `ShowMoreToggle` | `components/show-more-list.tsx` | The button on its own, for lists that aren't a plain stack of items (e.g. table rows in the admin's measurement tables). | 9 | active | button |
| `DatePickerField` | `components/date-picker-field.tsx` | Popover + Calendar date field that posts via a hidden input. | 8 | active | button, calendar, popover |
| `WhatsAppIcon` | `components/whatsapp-icon.tsx` | Lucide has no brand icons, so this is a small inline SVG of the standard WhatsApp glyph instead — sized/colored the same way as the lucide-react… | 5 | active |  |
| `ChartCrosshair` | `components/chart-crosshair.tsx` | Dashed vertical guideline drawn on hover over a bare line chart, marking which data point the mouse is nearest to. Just the line — the date goes in… | 4 | active |  |
| `MacroSplitRing` | `components/nutrition-macro-ring.tsx` | wine is this app's reserved accent for emphasis/target moments (score badges, active nav state) — a neutral macro breakdown isn't one of those, so… | 4 | active |  |
| `SingleMetricTrendChart` | `components/single-metric-trend-chart.tsx` | Deliberately bare: no gridlines, no axis, no ticks, no fill — just the line and the first/last date as plain text underneath, matching… | 4 | active | chart-crosshair, @visx/curve, @visx/scale, @visx/shape |
| `CategoryFilter` | `components/category-filter.tsx` | Trénink / Konzultace / Masáž toggle chips over a list of appointments — shared by the admin's client detail and the client zone's Termíny, so the two… | 3 | active |  |
| `LectureCard` | `components/lecture-card.tsx` | Photo-forward card for the public "Přednášky a workshopy" grid — a role pill sits over the photo's bottom-left corner, date/place/price follow as a… | 3 | active | badge, button, card |
| `ChartCard` | `components/chart-card.tsx` | Elevated Card with a small title row wrapping a chart. | 2 | active | card |
| `InbodyCompositionChart` | `components/inbody-composition-chart.tsx` | Two bare lines sharing one kg axis, no fill — with two overlapping series a gradient fill on each would just muddy the read, so this stays lines + a… | 2 | active | chart-crosshair, @visx/curve, @visx/scale, @visx/shape |
| `InbodyDetailDialog` | `components/inbody-detail-dialog.tsx` | One InBody scan in full: every stored value with its change since the previous scan and since the first one, the note, and the original printout.… | 2 | active | button, dialog, input, toast |
| `InbodyRadarChart` | `components/inbody-radar-chart.tsx` | visx's Polygon computes each vertex as `360/sides * side - rotate` degrees; rotate=90 puts side 0 (the first AXES entry) straight up (12 o'clock)… | 2 | active | button, dialog, dropdown-menu, @visx/shape |
| `InbodyScoreCard` | `components/inbody-score-card.tsx` | `markerScore` (the dialog, while hovering an older scan) keeps the latest score visible behind the hovered one, as a faint arc up to it. | 2 | active | single-metric-trend-chart, button, card, dialog |
| `WeightProgressChart` | `components/measurement-chart.tsx` | Single-series weight trend (plus an optional target-weight dashed reference line) — shared by the admin client detail page and the client zone. Bare… | 2 | active | chart-crosshair, @visx/curve, @visx/scale, @visx/shape |
| `MeasurementFormFields` | `components/measurement-form-fields.tsx` | One "Přidat měření" form for both kinds of entry — date, hmotnost and poznámka first (shared by both), then the choice between a plain home weigh-in… | 2 | active | date-picker-field, file-dropzone, input, input-group |
| `FileDropzone` | `components/file-dropzone.tsx` | Drag-and-drop (or click-to-pick) area around a real, visually hidden <input type="file"> — the input stays the form field, so the file is submitted… | 1 | active |  |
| `ThemeProvider` | `components/theme-provider.tsx` | Thin wrapper over next-themes ThemeProvider. | 1 | active | next-themes |
| `ThemeToggle` | `components/theme-toggle.tsx` | Light/dark/system theme switch; only rendered on /style-guide. | 1 | style-guide only | button, next-themes |
| `TopProgressBar` | `components/top-progress-bar.tsx` | Global route-change progress bar rendered in the root layout. | 1 | active |  |
| `InbodyBodyMap` | `components/inbody-body-map.tsx` | Simple geometric primitives (round-capped capsule limbs + a rounded torso) rather than hand-drawn anatomy — an early hand-bezier'd silhouette looked… | 0 | dead (0 importers) | card |
| `ThemeToggleIcon` | `components/theme-toggle-icon.tsx` | Icon-only theme toggle (unused). | 0 | dead (0 importers) | button, next-themes |

## Public site: `src/components/site` (20)

| Component | File | Purpose | Uses | Status | Key deps |
|---|---|---|---:|---|---|
| `PageHero` | `components/site/page-section.tsx` | ───────────────────────────────────────────────────────────────────────── Shared layout primitives for the marketing pages. Every public page is… | 13 | active | inline-booking-panel, site-button, eyebrow |
| `SiteButton` | `components/site/site-button.tsx` | One button for the whole public site so size, shape and padding never drift between pages. Sizes to the shared "xl" Button size (h-10, px-6) — the… | 10 | active | button |
| `InlineBookingCta` | `components/site/inline-booking-panel.tsx` | Every booking CTA on the marketing site sends the visitor to /rezervace, where the date is picked — one place for booking instead of an in-place… | 7 | active | site-button |
| `PublicOrderSheet` | `components/site/public-order-sheet.tsx` | "Chceš mít objednávku na očích?" under the order confirmation — sends the client-zone access link to the e-mail just used for the order in one click,… | 4 | active | button, calendar, eyebrow, input |
| `CookieConsent` | `components/site/cookie-consent.tsx` | Bottom consent bar for the public site's analytics (see analytics.tsx). Shown until the visitor decides, and again whenever the footer's "Nastavení… | 3 | active | button |
| `JsonLd` | `components/site/json-ld.tsx` | Renders schema.org structured data (see lib/structured-data.ts) as an inline <script type="application/ld+json">. `<` is escaped so a value… | 3 | active |  |
| `Faq` | `components/site/faq.tsx` | The public site's FAQ list. Built on the same flush, hairline-divided rhythm as the "Jak to probíhá" steps list (divide-y + border-y, no floating… | 2 | active | @base-ui/react/accordion |
| `LectureRegistrationPanel` | `components/site/lecture-registration-panel.tsx` | The registration + (optional) payment card on the public lecture detail page (/prednasky/[id]) — replaces what used to be a dialog triggered from the… | 2 | active | payment-sheet, badge, button, input |
| `ServiceSteps` | `components/site/service-steps.tsx` | A hairline-divided spec list, not a numbered circle timeline — same divide-y rhythm the accordion row itself and the FAQ already use, so the "what… | 2 | active |  |
| `ServicesAccordion` | `components/site/services-accordion.tsx` | The services accordion as used on the homepage and /sluzby — one place that turns SERVICES_CONTENT into list items (icons rendered here, on the… | 2 | active | services-list |
| `SiteFooter` | `components/site/site-footer.tsx` | Shared closing block for every marketing page. Inverted surface (bg-inverse/text-inverse-foreground), same as CtaBanner right above it on every page… | 2 | active | cookie-consent, nav, site-button, eyebrow |
| `SiteHeader` | `components/site/site-header.tsx` | Flush full-width panel, edge to edge — no pill, no page margin. Transparent (no background/border) until the page scrolls even a little, then fades… | 2 | active | nav, button, sheet |
| `Analytics` | `components/site/analytics.tsx` | GA4 + Microsoft Clarity for the public site only — mounted from src/app/(marketing)/layout.tsx, never the root layout, so /admin, /client and /login… | 1 | active | next/script |
| `AppShowcase` | `components/site/app-screenshot.tsx` | Three overlapping, hairline-ringed frames — back one top-right, middle left, front bottom-right — so the screenshots read as a collage instead of one… | 1 | active | page-section, eyebrow |
| `AvailabilityBadge` | `components/site/availability-badge.tsx` | Hero status pill on the public site. `accepting` is a manual switch — there's no data source behind it yet. Colour: a green "open" dot, the universal… | 1 | active | badge |
| `HowItWorksDrawer` | `components/site/how-it-works-drawer.tsx` | "Jak to probíhá" for one offer of the /sluzby/[id] mosaic: a quiet round icon button in the card's title row opening a drawer (right on desktop, from… | 1 | active | public-order-sheet, service-steps, site-button, drawer |
| `LecturesGrid` | `components/site/lectures-grid.tsx` | Just the interactive shell around the lecture cards — takes them pre-rendered as `cards` instead of raw lecture data, so this client component never… | 1 | active | page-section, button |
| `NextLecture` | `components/site/next-lecture.tsx` | Homepage "upcoming lectures" section — every lecture gets the same photo-forward LectureCard, so there's one visual language instead of a separate… | 1 | active | lecture-card, lectures-grid |
| `ServiceOffers` | `components/site/service-offers.tsx` | Extra price lines of an offer (packages, a variant): label left, price right, hairline-divided like the /cenik list, so a card can carry its variants… | 1 | active | how-it-works-drawer, public-order-sheet, site-button, eyebrow |
| `ServicesList` | `components/site/services-list.tsx` | icon comes in pre-rendered (a ReactNode), not as the LucideIcon component reference ServiceContent normally carries — a function reference isn't… | 1 | active | inline-booking-panel, site-button, @base-ui/react/accordion |

## Public booking: `src/components/booking` (2)

| Component | File | Purpose | Uses | Status | Key deps |
|---|---|---|---:|---|---|
| `BookingWidget` | `components/booking/booking-widget.tsx` | Public date + time-slot picker (Calendar + slot grid) for /rezervace. | 2 | active | button, calendar, input, label |
| `MassageBooking` | `components/booking/massage-booking.tsx` | Length picker on top of the regular BookingWidget — each massage length is its own service type with its own slot list (a 90 min slot needs a longer… | 1 | active | booking-widget |

## Client zone: `src/components/client` (27)

| Component | File | Purpose | Uses | Status | Key deps |
|---|---|---|---:|---|---|
| `IntakeWizard` | `components/client/intake-wizard.tsx` | Where the wizard opens — a client who filled in a few steps, saved a draft (every "Další" writes one), and came back later (a real reload, not just… | 4 | active | button, checkbox, eyebrow, input, never answered |
| `AvatarCircle` | `components/client/avatar-circle.tsx` | Shared avatar treatment for the client zone — the header's own AvatarMenu (client/layout.tsx) and the profil page both need the exact same circle,… | 3 | active |  |
| `BookingSheet` | `components/client/booking-sheet.tsx` | Same 200 Kč as the storno fee (cancelMyBooking, client/actions.ts) — kept in sync by convention, not by import, since the real number of record is… | 3 | active | button, calendar, eyebrow, label |
| `Table` | `components/client/data-table.tsx` | Shared compact data table — first column left-aligned label, every other column right-aligned tabular-nums. Originally lived in nutrition-plan.tsx;… | 2 | active | show-more-list |
| `EventRow` | `components/client/event-row.tsx` | Shared row for every "list of appointments" spot in the client zone (the dashboard's nearest few, and the full upcoming/history lists on Termíny) —… | 2 | active | badge, button, card, confirm-dialog |
| `MealFoodsTable` | `components/client/meal-foods-table.tsx` | Mirrors MacroSection/FoodTable's own tierFor in the admin editor — a manual Skóre override (persisted on the row) always wins, otherwise it's derived… | 2 | active | badge, collapsible |
| `NutritionPlanHelp` | `components/client/nutrition-plan-help.tsx` | Marks where a real screenshot will go once we have one to embed (a pasted chat image isn't a file this build can reference) — swap this out for an… | 2 | active | badge, eyebrow, sheet |
| `PaymentSheet` | `components/client/payment-sheet.tsx` | Real bank QR (SPAYD, see payment-qr.ts) instead of the old mock Stripe checkout — no payment gateway, no account of our own with a processor, just a… | 2 | active | button, eyebrow, sheet |
| `ClientPaymentsSection` | `components/client/payments-section.tsx` | "Tvoje služby" + "Historie plateb" — shared between the standalone /client/platby page and the profil page (which inlines this instead of making the… | 2 | active | order-package-sheet, payment-sheet, badge, card |
| `AddMeasurementDialog` | `components/client/add-measurement-dialog.tsx` | Single entry point for both a home weigh-in and an InBody scan — the kind is picked inside the form (see MeasurementFormFields). `compact` is the… | 1 | active | measurement-form-fields, button, dialog |
| `BottomNav` | `components/client/bottom-nav.tsx` | px — has to match the Link's size-11 and the row's gap-3 below exactly, since the sliding indicator's offset is computed from these, not read back… | 1 | active |  |
| `DesktopNav` | `components/client/desktop-nav.tsx` | Header-only primary nav (md+) — no container of its own, just the tabs flush in the header row; the active tab gets a solid sliding pill behind it… | 1 | active |  |
| `EditGoalSheet` | `components/client/edit-goal-sheet.tsx` | A permanent, always-available entry point into the same "Něco o mě" wizard the notification-center drawer opens — that one only ever shows up once… | 1 | active | intake-wizard, button, sheet |
| `EditProfileDialog` | `components/client/edit-profile-dialog.tsx` | Client-zone dialog editing the client's own profile. | 1 | active | avatar-circle, button, dialog, input |
| `EmptyScheduleCard` | `components/client/empty-schedule-card.tsx` | The "Zatím nemáš naplánovaný žádný termín" card — instead of one flat sentence for everyone, picks the most relevant nudge from data the dashboard… | 1 | active | button, card, whatsapp-icon |
| `FormScoreOverview` | `components/client/form-score-overview.tsx` | The dashboard's progress tile: Skóre formy from the first InBody scan on (a number alone, then its course once there's a second scan), linking to… | 1 | active | single-metric-trend-chart |
| `HistoryTable` | `components/client/history-table.tsx` | Measurement log with a "Zobrazit starší" toggle. The older rows live in the *same* <table> from the start, just collapsed (see Table's collapsedFrom)… | 1 | active | data-table |
| `IntakePromptCard` | `components/client/intake-prompt-card.tsx` | The one genuinely blocking first step — no plan, no booking history, no stats worth looking at yet, so it used to compete for attention as just… | 1 | active | intake-wizard, button, card, sheet |
| `NextAvailableSlotCard` | `components/client/next-available-slot-card.tsx` | A slot freed up by a cancellation (see getFreedSlotForClient) — one click books it directly with createClientBooking, same action BookingSheet's full… | 1 | active | badge, button, card |
| `NotificationCenter` | `components/client/notification-center.tsx` | One entry per ClientNotificationType (see lib/db/mutations/notifications.ts) — a new trigger point just adds a row here, no schema change needed. | 1 | active | intake-wizard, button, eyebrow, sheet |
| `NutritionPlanPrint` | `components/client/nutrition-plan-print.tsx` | getNutritionPlan's own foodItems shape includes mealTargetId (needed here to group by meal) — FoodItem (meal-foods-table.tsx) drops it since that… | 1 | active | meal-foods-table |
| `NutritionPlanView` | `components/client/nutrition-plan.tsx` | Client-zone read view of a nutrition plan (meals, accordion, macro tables). | 1 | active | nutrition-plan-help, nutrition-macro-ring, accordion, badge |
| `OrderPackageSheet` | `components/client/order-package-sheet.tsx` | A package has two options with the same serviceTypeId (5× vs. 10×) — the plain id isn't unique enough for the Select, so packages get the units… | 1 | active | button, eyebrow, label, select |
| `ProgressLineChart` | `components/client/progress-line-chart.tsx` | Cumulative completed sessions over time (any category, see getClientStats' progressSeries) — same solid-line-plus-dashed-reference shape as… | 1 | active | chart-crosshair, @visx/curve, @visx/scale, @visx/shape |
| `SlotReminderCard` | `components/client/slot-reminder-card.tsx` | "Nejbližší volné termíny" — shown in place of the empty-schedule card to a client with nothing booked, for a service they use (getSlotReminderFor-… | 1 | active | booking-sheet, badge, button, card |
| `TerminyLists` | `components/client/terminy-lists.tsx` | Termíny's two lists under one category filter — same chips and same "Proběhlé" treatment (greyed out, latest three, the rest behind a button) as the… | 1 | active | category-filter, event-row, show-more-list, card |
| `ClientTrainingSessions` | `components/client/training-schedule-sections.tsx` | One booked osobní trénink in the Tréninky view (see /client/trenink): when it is and, once the trainer has prepared its content, its focus. | 1 | active | show-more-list, card, eyebrow |

## Admin: `src/components/admin` (54)

| Component | File | Purpose | Uses | Status | Key deps |
|---|---|---|---:|---|---|
| `FormSelect` | `components/admin/form-select.tsx` | Base UI's Select manages its own value/open state and doesn't post through native FormData, unlike a real <select> — so it's paired with a hidden… | 13 | active | select |
| `FormDialog` | `components/admin/form-dialog.tsx` | Shared chrome for every "+ Přidat X" admin dialog: trigger button, open state, header, and the "close after a successful submit" form wrapper — the… | 8 | active | button, drawer |
| `ErrorBanner` | `components/admin/error-banner.tsx` | Renders the `?error=` message a server action sets via redirectWithError() (see src/lib/redirect-with-error.ts), dismissibly and without it lingering… | 7 | active |  |
| `DeleteIconButton` | `components/admin/training-plan-days-editor.tsx` | Per-exercise mode selects (not per-série) — every série of this exercise reads/renders reps/rest according to these, see SetRow. Fires immediately,… | 7 | active | auto-submit-text-field, form-select, min-sec-field, rpe-select-field |
| `TimePickerField` | `components/admin/time-picker-field.tsx` | No shadcn time-picker primitive exists, so this is built from two Selects (hour/minute) combined into one "HH:MM" hidden input — new events snap to… | 5 | active | select |
| `MacroRow` | `components/admin/macro-calculator.tsx` | PAL (activity level), 1.2–2.2 — same four sedentary/light/moderate/heavy categories the intake wizard's "Typ práce" question already offers (verified… | 4 | active | button, input, label, select |
| `RecordPaymentDialog` | `components/admin/record-payment-dialog.tsx` | Records a cash/bank-transfer payment (see recordManualPayment) — the counterpart to the client zone's own Stripe(-mock) checkout, for services the… | 3 | active | date-picker-field, button, drawer, input |
| `SaveButton` | `components/admin/save-button.tsx` | Submit button that shows "Ukládám…" while the parent form is pending (useFormStatus). | 3 | active | button |
| `AutoSubmitTextField` | `components/admin/auto-submit-text-field.tsx` | Type, click away, saved — for single-field renames (plan title, day name) where a separate save button would be one tap too many. Submits the… | 2 | active | input |
| `BookingOrderCard` | `components/admin/booking-order-card.tsx` | No "use client" here on purpose — this renders fine from either a Server Component (the Čeká na potvrzení / Storno lists on the Platby page, mapped… | 2 | active | booking-hold-countdown, badge, button, card |
| `LectureFormFields` | `components/admin/lecture-form-fields.tsx` | Shared field body for both the create (new/page.tsx) and edit ([id]/page.tsx) forms — the surrounding page (header, back link, form action,… | 2 | active | form-select, time-picker-field, date-picker-field, checkbox |
| `MinSecField` | `components/admin/min-sec-field.tsx` | 9:59 — minutes stays a single digit. | 2 | active | input-group |
| `PackagePriceFields` | `components/admin/package-price-fields.tsx` | Počet + Sleva (%) + Cena za balíček (Kč), all three kept in sync against the service's own single-unit price — only "units" and the Kč price… | 2 | active | input, label |
| `AddAssignmentDialog` | `components/admin/add-assignment-dialog.tsx` | Admin "+ add service to client" form, built on FormDialog. | 1 | active | form-dialog, form-select, date-picker-field, input |
| `AddEventDialog` | `components/admin/add-event-dialog.tsx` | "day" = every day; "1"–"4" = every N weeks — kept in sync with FREQUENCY_VALUES in src/app/admin/actions.ts. | 1 | active | client-category-fields, form-select, time-picker-field, date-picker-field |
| `AddLectureRegistrationDialog` | `components/admin/add-lecture-registration-dialog.tsx` | Same "existing client via combobox, or walk-in name+email" split as registerClientForLecture itself — the new-participant fields only show once no… | 1 | active | form-dialog, combobox, input, label |
| `AddMeasurementDialog` | `components/admin/add-measurement-dialog.tsx` | Single entry point for both a home weigh-in and an InBody scan — the kind is picked inside the form (see MeasurementFormFields). `compact` is the… | 1 | active | form-dialog, measurement-form-fields |
| `AddMeetingDialog` | `components/admin/add-meeting-dialog.tsx` | Admin "+ add meeting" form, built on FormDialog. | 1 | active | form-dialog, form-select, time-picker-field, date-picker-field |
| `AddNutritionPlanDialog` | `components/admin/add-nutrition-plan-dialog.tsx` | Nutrition plans hang off a "cyclic" vyziva assignment (see vyzivaAssignments on the client detail page). A client who only has reactive vyziva… | 1 | active | form-dialog, macro-calculator, nutrition-macro-ring, button |
| `AddPackageDialog` | `components/admin/add-package-dialog.tsx` | Admin "+ add package" form, built on FormDialog. | 1 | active | form-dialog, form-select, package-price-fields, input |
| `AddServiceDialog` | `components/admin/add-service-dialog.tsx` | Admin "+ add service type" form, built on FormDialog. | 1 | active | form-dialog, form-select, input, label |
| `AddTrainingPlanButton` | `components/admin/add-training-plan-button.tsx` | Same "+ Přidat X" pill button every other admin add-action uses (see FormDialog's own trigger) — this one just submits straight away instead of… | 1 | active | button, confirm-dialog |
| `AdminSidebar` | `components/admin/admin-sidebar.tsx` | Replaces the old AdminNav (desktop pill) + AdminBottomNav (mobile fixed pill) pair — the shadcn Sidebar already collapses to an icon rail on desktop… | 1 | active | button, eyebrow, sidebar |
| `AssignmentBadge` | `components/admin/assignment-badge.tsx` | Maps an assignment status to a Badge variant + Czech label. | 1 | active | badge |
| `AssignmentOrderCard` | `components/admin/assignment-order-card.tsx` | A balíček/plán waiting to be confirmed paid — whether a client requested it themselves (OrderPackageSheet) or the provider set it up by hand… | 1 | active | record-payment-dialog, badge, button, card |
| `AssignmentRow` | `components/admin/assignment-row.tsx` | One service row on the client overview: name + progress + status always visible, the money/payment details behind a "Detaily" toggle. | 1 | active | button |
| `AvailabilityListDialog` | `components/admin/availability-list-dialog.tsx` | 0 = neděle … 6 = sobota, matching availability_windows.weekday. | 1 | active | button, drawer |
| `BookingHoldCountdown` | `components/admin/booking-hold-countdown.tsx` | Same 24h window the booking RPC itself uses to stop holding an unpaid slot (see the 0084 migration's "AND NOT (deposit_amount_cents IS NOT NULL AND… | 1 | active |  |
| `BookingOrdersHistory` | `components/admin/booking-orders-history.tsx` | Just the "hand ShowMoreList a renderItem closure" part pulled out into its own Client Component — a Server Component (the Platby page itself) can't… | 1 | active | booking-order-card, show-more-list |
| `CancelPaymentDialog` | `components/admin/cancel-payment-dialog.tsx` | The other side of RecordPaymentDialog — an already-marked-paid assignment opens this instead of toggling straight back to unpaid on a single click,… | 1 | active | button, drawer |
| `ClientCategoryFields` | `components/admin/client-category-fields.tsx` | Split "klient / kategorie" into two dependent fields: a searchable client combobox (there can be a lot of clients) and — once a client is picked —… | 1 | active | combobox, label |
| `ClientDetailTabs` | `components/admin/client-detail-tabs.tsx` | Uncontrolled base-ui tabs — switching tabs client-side never touches the URL. The `key={initialTab}` forces a remount whenever the *server* hands… | 1 | active | tabs |
| `ClientMeetingsPanel` | `components/admin/client-meetings-panel.tsx` | Client-detail panel listing meetings (upcoming + ShowMoreList history) with a category filter. | 1 | active | add-meeting-dialog, meeting-details-dialog, category-filter, show-more-list |
| `ClientNotesCard` | `components/admin/client-notes-card.tsx` | Card with private trainer notes and an inline edit drawer. | 1 | active | button, card, drawer, label |
| `DeleteClientDialog` | `components/admin/delete-client-dialog.tsx` | GDPR right-to-erasure trigger — irreversible, so it's gated behind typing the client's exact name (same "type to confirm" pattern as GitHub repo… | 1 | active | button, drawer, input, label |
| `DeleteLectureButton` | `components/admin/delete-lecture-button.tsx` | Same shape as DeleteEventButton (event-details-dialog.tsx) — ConfirmDialog + a direct async action call instead of a submit button. Redirects back to… | 1 | active | button, confirm-dialog |
| `EditClientDialog` | `components/admin/edit-client-dialog.tsx` | Drawer form editing a client's profile fields. | 1 | active | button, drawer, input, label |
| `EditPackageDialog` | `components/admin/edit-package-dialog.tsx` | No service picker here, unlike AddPackageDialog — a balíček doesn't move to a different service after it's created (see deleteServicePackage's own… | 1 | active | package-price-fields, button, confirm-dialog, drawer |
| `EditServiceDialog` | `components/admin/edit-service-dialog.tsx` | Drawer form editing a service type, with delete via ConfirmDialog. | 1 | active | form-select, button, confirm-dialog, drawer |
| `EventDetailsDialog` | `components/admin/event-details-dialog.tsx` | Drawer showing/editing one calendar event (date, time, notes) with delete. | 1 | active | save-button, time-picker-field, date-picker-field, button |
| `InbodyMeasurementsTable` | `components/admin/inbody-measurements-table.tsx` | Admin table of InBody scans with collapsed older rows and per-row delete. | 1 | active | training-plan-days-editor, inbody-detail-dialog, show-more-list |
| `IntakeSummaryCard` | `components/admin/intake-summary-card.tsx` | The handful of intake-questionnaire fields worth having in view without opening the full form — health issues, allergies/intolerances, diet… | 1 | active | button, card |
| `InviteClientButton` | `components/admin/invite-client-button.tsx` | Click feedback that survives a page reload, not just the one redirect — see inviteClient's own comment for why that's what actually fixes "I clicked… | 1 | active | form-dialog, input, label, toast |
| `MeasurementsTable` | `components/admin/measurements-table.tsx` | Admin table of weight measurements with collapsed older rows and per-row delete. | 1 | active | training-plan-days-editor, show-more-list |
| `MeetingDetailsDialog` | `components/admin/meeting-details-dialog.tsx` | Online-payment confirmation + refund tracking for a booking made through createClientBooking (client/actions.ts) — see calendar_events'… | 1 | active | time-picker-field, date-picker-field, button, confirm-dialog |
| `NutritionPlanCard` | `components/admin/nutrition-plan-card.tsx` | One plan tile — a service can carry several at once (see nutritionPlans.status, schema.ts), so this is per-plan, not per-service. "Nový plán" lives… | 1 | active | form-select, nutrition-macro-ring, badge, card |
| `NutritionPlanEditor` | `components/admin/nutrition-plan-editor.tsx` | Sacharidy first — that's the order the trainer actually fills these in (carbs, then protein, then fat last). Drives both the "+ Přidat jídla" wizard… | 1 | active | form-select, macro-calculator, save-button, training-plan-days-editor |
| `PaymentHistoryList` | `components/admin/payment-history-list.tsx` | Same "Server Component can't hand ShowMoreList a renderItem closure" reason as BookingOrdersHistory — pulled out so the Platby za služby section on… | 1 | active | category-filter, show-more-list, badge, card |
| `RpeSelectField` | `components/admin/rpe-select-field.tsx` | RPE (rate of perceived exertion) — a fixed 10-point effort scale, same vocabulary every strength-training program uses. `label` is deliberately just… | 1 | active | combobox |
| `TrainingSessionActions` | `components/admin/training-content-section.tsx` | One pickable source in the copy dialog: the training (date) or plán name big, the zaměření small under it, a badge for the latest two trainings. | 1 | active | button, dialog, toast |
| `TrainingSessionEditor` | `components/admin/training-log-editor.tsx` | Shared column layout of the header and every série row, Hevy-style: série · minule · (kg) · opak. · RPE · (✓). Kg and ✓ only once the training has… | 1 | active | min-sec-field, training-plan-days-editor, button, dropdown-menu |
| `TrainingPlansSection` | `components/admin/training-plans-section.tsx` | Same row shape as ScheduleEntryRow (client-training-schedule-sections.tsx) — icon-in-circle + name + secondary line — so this reads as a natural… | 1 | active | add-training-plan-button, card, collapsible |
| `TrainingWorkspace` | `components/admin/training-workspace.tsx` | The admin's Trénink tab for one client — the working space for osobní tréninky (prepare content ahead, log sets afterwards, each training with a… | 1 | active | training-content-section, show-more-list, card, eyebrow |
| `WeekCalendar` | `components/admin/week-calendar.tsx` | Surname-first for the grid's cramped single line — first names repeat a lot in a small client base, surnames are what actually tells clients apart at… | 1 | active | add-event-dialog, availability-list-dialog, event-details-dialog, button |

## Repeated JSX patterns (not yet components)

These markup patterns recur verbatim, with identical `className` strings, across files. Counts come from an exact-string scan of `src/**/*.tsx`, excluding `ui/`. All are candidates for small components or variants (see `04`).

| # | Pattern | Exact class string (abridged) | Occurrences / files | Examples |
|---|---|---|---|---|
| P1 | **Sheet header** (client/site side panels) | `flex shrink-0 flex-col gap-2 border-b py-4 pr-12 pl-6` | 10 / 8 | `client/booking-sheet.tsx:227`, `client/payment-sheet.tsx:50`, `site/public-order-sheet.tsx:301`, `client/intake-wizard.tsx:608` |
| P2 | **Sheet scroll body** | `flex-1 overflow-y-auto px-6 py-6` | 7 / 5 | `client/booking-sheet.tsx:234`, `client/order-package-sheet.tsx:117`, `client/intake-wizard.tsx:621` |
| P3 | **Responsive sheet side** | `useMediaQuery("(min-width: 768px)")` + `side={isDesktop ? "right" : "bottom"}` | 9 / 8 | `client/booking-sheet.tsx:64,220`, `client/payment-sheet.tsx:37,47`, `client/notification-center.tsx:94,147,198` |
| P4 | **Icon chip** (round neutral icon holder) | `flex size-{8,9,10} shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground` | 18 / 15 (3 sizes) | size-8 `app/admin/page.tsx:354`; size-9 `client/event-row.tsx:85`; size-10 `client/slot-reminder-card.tsx:79` |
| P5 | **Back link** | `flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground` | 10 / 10 | `app/client/profil/page.tsx:34`, `app/admin/clients/[id]/anamneza/page.tsx:167` |
| P6 | **Inline error alert, small** | `rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive` | 8 / 8 | `client/booking-sheet.tsx:470`, `admin/error-banner.tsx:44`, `booking/booking-widget.tsx:209` |
| P7 | **Inline error alert, large** | `rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive` | 5 / 5 | `app/login/page.tsx:127`, `app/client/profil/page.tsx:45` |
| P8 | **Dashed empty / nudge card** | `<Card className="rounded-2xl border-dashed">` | 7 / 7 | `client/empty-schedule-card.tsx:100`, `client/terminy-lists.tsx:42`, `app/client/mereni/page.tsx:202` |
| P9 | **Admin page container** | `mx-auto flex w-full max-w-7xl flex-col gap-6` | 10 / 10 | `app/admin/clients/page.tsx:14`, `app/admin/calendar/page.tsx:46` |
| P10 | **Admin page title** | `text-2xl font-medium tracking-tight` | 22 / 20 (incl. auth pages) | `app/admin/page.tsx:173`, `app/login/page.tsx:101` |
| P11 | **Client page title** | `text-2xl font-semibold tracking-tight text-foreground sm:text-3xl` | 5 / 5 | `app/client/mereni/page.tsx:125`, `app/client/platby/page.tsx:20` |
| P12 | **Section heading** | `text-lg font-{medium,semibold} tracking-tight [text-foreground]` | 35 / ~20 (3 spellings) | admin `app/admin/clients/[id]/page.tsx:300`; client `app/client/page.tsx:210` |
| P13 | **Disclosure toggle** ("Zobrazit starší / více") | `group flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground outline-none hover:text-foreground` | 4 / 4 | `client/history-table.tsx:34`, `admin/training-plans-section.tsx:81`, `app/admin/clients/[id]/page.tsx:580`, `client/meal-foods-table.tsx:315` |
| P14 | **Chart legend row** | `flex items-center gap-4 text-xs text-muted-foreground` + `h-px w-3` line swatches | 5 / 4 | `measurement-chart.tsx:128`, `inbody-composition-chart.tsx:68`, `client/progress-line-chart.tsx:80` |
| P15 | **"Muted" badge** (Badge override) | `<Badge variant="outline" className="border-transparent bg-muted text-muted-foreground">` | 2 / 2 | `client/event-row.tsx:100`, `admin/booking-order-card.tsx:114` |
| P16 | **Time-slot button** | `cursor-pointer rounded-full border px-2 py-1.5 text-center text-sm …` selected → `bg-primary text-primary-foreground` | 3 / 3 | `booking/booking-widget.tsx:157`, `client/booking-sheet.tsx:390`, `site/public-order-sheet.tsx:466` |
| P17 | **Toggle chip / pill** (`aria-pressed` button) | various (see `04` § Choice controls) | 8 / 8 | `category-filter.tsx:55`, `booking/massage-booking.tsx:30`, `admin/training-workspace.tsx:150` |
| P18 | **Slot offer block** | `flex flex-col items-start gap-2 rounded-xl bg-chip p-3` + `overflow-hidden rounded-lg ring-1 ring-foreground/10` | 2 / 2 | `client/slot-reminder-card.tsx:100-101`, `client/next-available-slot-card.tsx:90-91` |
