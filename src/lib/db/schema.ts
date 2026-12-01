import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  date,
  doublePrecision,
  integer,
  jsonb,
  pgEnum,
  pgPolicy,
  pgSchema,
  pgTable,
  text,
  time,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Stub for Supabase's auth.users table — owned and migrated by Supabase itself,
 * declared here only so provider/client rows can carry a real FK to it.
 * drizzle.config.ts restricts `schemaFilter` to "public" so drizzle-kit never
 * tries to generate or alter this schema.
 */
const authSchema = pgSchema("auth");
export const authUsers = authSchema.table("users", {
  id: uuid("id").primaryKey(),
});

export const serviceModeEnum = pgEnum("service_mode", ["cyclic", "reactive"]);
export const assignmentStatusEnum = pgEnum("assignment_status", [
  "active",
  "paused",
  "ended",
]);
export const nutritionPlanStatusEnum = pgEnum("nutrition_plan_status", [
  "active",
  "archived",
]);
export const eventStatusEnum = pgEnum("event_status", [
  "booked",
  "completed",
  "cancelled",
  "blocked",
]);
export const serviceCategoryEnum = pgEnum("service_category", [
  "trenink",
  "vyziva",
  "regenerace",
  "kineziotejping",
]);
export const availabilityRecurrenceUnitEnum = pgEnum(
  "availability_recurrence_unit",
  ["day", "week"]
);
export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "succeeded",
  "failed",
  "canceled",
]);
export const lectureTypeEnum = pgEnum("lecture_type", ["prednaska", "workshop"]);

export const providers = pgTable(
  "providers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Null until the provider has a Supabase Auth account linked.
    authUserId: uuid("auth_user_id").unique().references(() => authUsers.id),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    // A provider can only ever read their own row. Rows are created via the
    // admin seed script (drizzle/seed/provider_admin.sql), not through the app.
    pgPolicy("providers_select_own", {
      for: "select",
      to: "authenticated",
      using: sql`auth_user_id = auth.uid()`,
    }),
  ]
).enableRLS();

export const clients = pgTable(
  "clients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Direct ownership link — a client belongs to the provider who created
    // them, independent of whatever services they do or don't have yet.
    // (Previously derived from client_service_assignments, which made a
    // freshly created client with zero assignments invisible to their own
    // creator under RLS — see drizzle/0013 for the fix and why.)
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    // Null until the client accepts an invite to the client zone (Fáze 1+).
    authUserId: uuid("auth_user_id").unique().references(() => authUsers.id),
    // When inviteClient (admin/clients/actions.ts) last sent an invite —
    // null means never. Separate from authUserId: that only fills in once
    // the client actually finishes signing up, so without this the admin's
    // own "Pozvat" button had no memory of having already been clicked and
    // nothing stopped a second (or third) invite going out by accident.
    invitedAt: timestamp("invited_at", { withTimezone: true }),
    // Set by requestClientAccess (zalozit-pristup/actions.ts) instead of
    // inviteClient when the CLIENT asked for their own access, not the
    // admin — the dashboard's "Vyžaduje pozornost" feed uses this (plus
    // authUserId actually being set, meaning they finished claiming it) to
    // surface "someone signed themselves up" as a one-shot notice, same
    // shape as the intake-submitted item. Null for every admin-invited
    // client, which is most of them.
    selfRequestedAt: timestamp("self_requested_at", { withTimezone: true }),
    // Dismisses that notice (acknowledgeSelfClaim, admin/clients/actions.ts)
    // — unlike the intake item, this can't fire again (claiming an account
    // only happens once), so a plain null check is enough, no "newer than"
    // comparison needed.
    selfClaimAcknowledgedAt: timestamp("self_claim_acknowledged_at", { withTimezone: true }),
    // How the invite e-mail greets the client ("paní Nováková", "pane
    // Nováku") — Czech vocative, confirmed by the admin before sending (see
    // suggestSalutation in lib/salutation.ts for the prefilled guess) and
    // kept so a re-sent invite doesn't need it typed again. Null = plain
    // "Dobrý den,".
    salutation: text("salutation"),
    name: text("name").notNull(),
    // Case-insensitive collation + lower-case/trim trigger in the database
    // (0109_client_email_case_insensitive.sql): "Jana@x.cz" = "jana@x.cz",
    // so one e-mail is always one client. Not expressed in Drizzle.
    email: text("email").notNull().unique(),
    phone: text("phone"),
    // Optional profile photo shown in the client zone header instead of the
    // initials badge — null for most clients, who just get initials.
    avatarUrl: text("avatar_url"),
    // Private provider notes about the client, not tied to any specific session.
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    // A client can read their own row.
    pgPolicy("clients_select_own", {
      for: "select",
      to: "authenticated",
      using: sql`auth_user_id = auth.uid()`,
    }),
    pgPolicy("clients_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("clients_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("clients_update_provider", {
      for: "update",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
      withCheck: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    // Row-level only — RLS can't restrict this to specific columns, so the
    // app layer (updateMyProfile, src/app/client/actions.ts) is the actual
    // boundary: it only ever writes name/phone/avatar_url, never
    // provider_id/email/notes. Same split as updateMyTrainingScheduleNote.
    pgPolicy("clients_update_own", {
      for: "update",
      to: "authenticated",
      using: sql`auth_user_id = auth.uid()`,
      withCheck: sql`auth_user_id = auth.uid()`,
    }),
    // GDPR right-to-erasure (deleteClientPermanently, admin/clients/actions.ts)
    // — every child table's FK cascades from clients.id (see e.g.
    // clientAnamnesis, clientMeasurements below), so this one delete is
    // enough to remove the client's whole data footprint in one statement.
    // calendarEvents.clientId is the one deliberate exception (ON DELETE SET
    // NULL, not cascade) — the provider's own calendar history survives,
    // just anonymized.
    pgPolicy("clients_delete_provider", {
      for: "delete",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
  ]
).enableRLS();

// Global, fixed-price catalog of bookable offerings, grouped by category
// (trénink / výživa / regenerace). defaultMode captures the cyklický/reaktivní
// split from the scope doc; a specific client's assignment can override it via
// clientServiceAssignments.modeOverride. priceCents is the single source of
// truth for what something costs — assignments snapshot it at creation time
// rather than accepting a manually typed price (see admin/clients/actions.ts).
export const serviceTypes = pgTable(
  "service_types",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    category: serviceCategoryEnum("category").notNull(),
    description: text("description"),
    priceCents: integer("price_cents").notNull(),
    defaultMode: serviceModeEnum("default_mode").notNull(),
    // How long one session actually takes — drives slot generation for
    // both the public booking widget and the client zone's own booking
    // sheet, so a 30-minute massage only occupies 30 minutes of the
    // calendar instead of a flat 60. Null for "cyclic" deliverables
    // (nutrition/training plans) that aren't a single time-boxed session
    // at all — those aren't bookable as a calendar slot.
    durationMinutes: integer("duration_minutes"),
    // Short note shown next to the price, e.g. "po domluvě" when the final
    // price depends on the client's situation (a dietary restriction).
    // Null for a normal fixed price.
    priceNote: text("price_note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    // Global taxonomy, not owner-scoped — readable by any signed-in user.
    pgPolicy("service_types_select_authenticated", {
      for: "select",
      to: "authenticated",
      using: sql`true`,
    }),
    // Also readable anonymously — the public /rezervace widget shows a
    // visitor which specific service they're booking (name, price,
    // duration) before they've signed in as anyone.
    pgPolicy("service_types_select_anon", {
      for: "select",
      to: "anon",
      using: sql`true`,
    }),
    // Writable by providers only (any provider, not a specific one — there's
    // no provider_id column here to scope against, see the comment above).
    // Clients keep read-only access via the select policy.
    pgPolicy("service_types_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`exists (select 1 from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("service_types_update_provider", {
      for: "update",
      to: "authenticated",
      using: sql`exists (select 1 from providers where auth_user_id = auth.uid())`,
      withCheck: sql`exists (select 1 from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("service_types_delete_provider", {
      for: "delete",
      to: "authenticated",
      using: sql`exists (select 1 from providers where auth_user_id = auth.uid())`,
    }),
  ]
).enableRLS();

// A discounted multi-session offer on top of a bookable service_types row
// (e.g. "5× Osobní trénink" for less than 5× its single price) — shown in
// /admin/services next to the service it belongs to, on /cenik, and in the
// client zone's own self-service OrderPackageSheet. Used to live as a
// hardcoded PACKAGE_CATALOG array (lib/packages.ts) with the same numbers
// duplicated into order_client_package's SQL body (0085 migration) — a real
// table now, so a price/platnost change is one edit instead of three, and
// order_client_package (0089 migration) reads it directly instead of
// trusting a parameter a client could forge.
export const servicePackages = pgTable(
  "service_packages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serviceTypeId: uuid("service_type_id")
      .notNull()
      .references(() => serviceTypes.id, { onDelete: "cascade" }),
    units: integer("units").notNull(),
    priceCents: integer("price_cents").notNull(),
    validMonths: integer("valid_months").notNull(),
    // Set only for the "Balíček Výživa" kind of package: units of Konzultace
    // (above) bundled together with one purchase of this plan (Nutriční
    // plán / Nutriční plán s výživovým omezením) for one combined price —
    // not a second, separate charge. create_public_order (0096/0097
    // migrations) looks this up by (service_type_id = Konzultace,
    // bundled_plan_service_type_id = the plan being ordered). Null for
    // every regular same-service package.
    bundledPlanServiceTypeId: uuid("bundled_plan_service_type_id").references(
      () => serviceTypes.id,
      { onDelete: "set null" }
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    // At most one package of a given size (and bundled plan, if any) per
    // service — order_client_package/create_public_order expect a lookup
    // keyed this way to match at most one row.
    unique("service_packages_service_type_id_units_unique").on(
      table.serviceTypeId,
      table.units,
      table.bundledPlanServiceTypeId
    ),
    // Same shape as service_types' own policies — a global catalog, not
    // owner-scoped, readable by anyone (including anon, for the public
    // /cenik page) and writable by any provider.
    pgPolicy("service_packages_select_authenticated", {
      for: "select",
      to: "authenticated",
      using: sql`true`,
    }),
    pgPolicy("service_packages_select_anon", {
      for: "select",
      to: "anon",
      using: sql`true`,
    }),
    pgPolicy("service_packages_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`exists (select 1 from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("service_packages_update_provider", {
      for: "update",
      to: "authenticated",
      using: sql`exists (select 1 from providers where auth_user_id = auth.uid())`,
      withCheck: sql`exists (select 1 from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("service_packages_delete_provider", {
      for: "delete",
      to: "authenticated",
      using: sql`exists (select 1 from providers where auth_user_id = auth.uid())`,
    }),
  ]
).enableRLS();

// The client → service → provider join. This is the entity the whole
// data model was designed around (see plan doc, Fáze 0).
export const clientServiceAssignments = pgTable(
  "client_service_assignments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    serviceTypeId: uuid("service_type_id")
      .notNull()
      .references(() => serviceTypes.id, { onDelete: "restrict" }),
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "restrict" }),
    modeOverride: serviceModeEnum("mode_override"),
    priceCents: integer("price_cents"),
    // Balíček: počet konzultací, které lze z tohoto záznamu čerpat (cena
    // priceCents je za celý balíček). Null = bez omezení (cyklické služby).
    units: integer("units"),
    // Platnost balíčku: poslední den, kdy z něj jde rezervovat (null = bez
    // omezení). Rezervace s datem po platnosti si balíček nevezmou (viz
    // create_public_booking / create_client_booking_for_service).
    validUntil: date("valid_until"),
    currency: text("currency").notNull().default("CZK"),
    status: assignmentStatusEnum("status").notNull().default("active"),
    // Persistent per-assignment info — contraindications, sensitive spots,
    // technique preferences for reactive services; generic free text, not
    // service-restricted (the UI labels it contextually per resolved mode).
    careNotes: text("care_notes"),
    // Set once the provider confirms payment (admin-only toggle on the
    // client detail page) — null means unpaid. This is what gates the
    // client zone's Výživa/Trénink nav tabs: having a nutrition/training
    // plan isn't enough on its own, the assignment has to be paid too (see
    // getClientNutritionPlanAssignmentId / getClientTrainingPlanAssignmentId).
    paidAt: timestamp("paid_at", { withTimezone: true }),
    // Pairs a plan assignment with its required Konzultace assignment when
    // both were created together by create_public_order (0096 migration,
    // a public website order) — points from the Konzultace side to the
    // plan side. Lets the admin side settle both with one "Potvrdit celou
    // objednávku" action instead of two separate confirmations. Null for
    // every other assignment (the vast majority).
    linkedOrderId: uuid("linked_order_id").references(
      (): AnyPgColumn => clientServiceAssignments.id,
      { onDelete: "set null" }
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    pgPolicy("assignments_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    // A client can see their own assignments (Fáze 3 client zone). Goes
    // through current_client_id() rather than a direct `clients` subquery —
    // clients' own policies query back into this table, so a direct
    // subquery here creates RLS infinite recursion (see 0007 migration).
    pgPolicy("assignments_select_client", {
      for: "select",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
    }),
    pgPolicy("assignments_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("assignments_update_provider", {
      for: "update",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
      withCheck: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
  ]
).enableRLS();

// Payment attempts/records against an assignment (Stripe checkout, once a
// real account exists). One assignment can have several rows over time —
// a failed/canceled attempt followed by a successful retry, for instance.
// `paidAt` here is per-payment; `clientServiceAssignments.paidAt` (the
// existing manual admin toggle, and what actually gates the Výživa/Trénink
// client-zone tabs) gets set alongside it by confirm_mock_payment() (see
// 0026 migration) so both stay in sync regardless of which path set it.
// isMock stays true until a real STRIPE_SECRET_KEY-backed checkout replaces
// create_client_payment()/confirm_mock_payment() with real Stripe calls —
// keeps today's simulated rows visibly distinct from real ones later.
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Exactly one of assignmentId/lectureRegistrationId/giftVoucherId is set per row —
    // enforced by the two RPCs that are the only insert path
    // (create_client_payment / create_lecture_payment, see 0026 and the
    // accompanying lecture-payment migration), not a DB constraint, same
    // "trusted function is the actual guard" choice as lectureRegistrations'
    // unique constraint comment above.
    assignmentId: uuid("assignment_id").references(
      () => clientServiceAssignments.id,
      { onDelete: "cascade" }
    ),
    lectureRegistrationId: uuid("lecture_registration_id").references(
      () => lectureRegistrations.id,
      { onDelete: "cascade" }
    ),
    // A paid dárkový poukaz (0102 migration): no assignment, the service
    // is booked only when the voucher is redeemed.
    giftVoucherId: uuid("gift_voucher_id").references((): AnyPgColumn => giftVouchers.id, {
      onDelete: "cascade",
    }),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("CZK"),
    status: paymentStatusEnum("status").notNull().default("pending"),
    stripeCheckoutSessionId: text("stripe_checkout_session_id"),
    stripePaymentIntentId: text("stripe_payment_intent_id"),
    isMock: boolean("is_mock").notNull().default(true),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    ...assignmentScopedChildPolicies("payments"),
    // The client triggers their own checkout (insert a pending row) — but
    // can never mark it succeeded themselves, only confirm_mock_payment()
    // (SECURITY DEFINER) can, mirroring create_client_booking()'s split
    // between "client can request" and "server validates and executes".
    pgPolicy("payments_insert_client", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      )`,
    }),
    // Same split as payments_insert_client above, for the lecture-payment
    // path (create_lecture_payment / confirm_mock_lecture_payment).
    pgPolicy("payments_insert_client_lecture", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`lecture_registration_id in (
        select id from lecture_registrations where client_id = current_client_id()
      )`,
    }),
    pgPolicy("payments_select_client_lecture", {
      for: "select",
      to: "authenticated",
      using: sql`lecture_registration_id in (
        select id from lecture_registrations where client_id = current_client_id()
      )`,
    }),
    pgPolicy("payments_select_provider_voucher", {
      for: "select",
      to: "authenticated",
      using: sql`gift_voucher_id in (select id from gift_vouchers where provider_id in (select id from providers where auth_user_id = auth.uid()))`,
    }),
    pgPolicy("payments_insert_provider_voucher", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`gift_voucher_id in (select id from gift_vouchers where provider_id in (select id from providers where auth_user_id = auth.uid()))`,
    }),
    pgPolicy("payments_update_provider_voucher", {
      for: "update",
      to: "authenticated",
      using: sql`gift_voucher_id in (select id from gift_vouchers where provider_id in (select id from providers where auth_user_id = auth.uid()))`,
      withCheck: sql`gift_voucher_id in (select id from gift_vouchers where provider_id in (select id from providers where auth_user_id = auth.uid()))`,
    }),
    pgPolicy("payments_select_provider_lecture", {
      for: "select",
      to: "authenticated",
      using: sql`lecture_registration_id in (
        select id from lecture_registrations
        where lecture_id in (
          select id from lectures
          where provider_id in (select id from providers where auth_user_id = auth.uid())
        )
      )`,
    }),
  ]
).enableRLS();

// Shared calendar across all service types — one table, not three.
export const calendarEvents = pgTable(
  "calendar_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    // Null client/serviceType/assignment = provider-blocked slot, not a session.
    clientId: uuid("client_id").references(() => clients.id, {
      onDelete: "set null",
    }),
    serviceTypeId: uuid("service_type_id").references(() => serviceTypes.id, {
      onDelete: "set null",
    }),
    assignmentId: uuid("assignment_id").references(
      () => clientServiceAssignments.id,
      { onDelete: "set null" }
    ),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: eventStatusEnum("status").notNull().default("booked"),
    // Admin-ticked: this consultation has been paid for (individually, so a
    // package can be settled one session at a time). Independent of the
    // assignment-level paid_at. Now also what confirms a booking made
    // through createClientBooking (client/actions.ts) — see
    // depositAmountCents below for what has to land here before the
    // booking counts as confirmed, not just held.
    paidAt: timestamp("paid_at", { withTimezone: true }),
    // How much has to be paid (via the QR shown right after booking,
    // payment-qr.ts) to confirm this booking — the full price, or just the
    // 200 Kč deposit if the client chose "zbytek hotově na místě" (see
    // cashRemainderCents). Null when no payment was required to confirm in
    // the first place: a prepaid balíček/assignment already covers it, or
    // this is a provider-made booking/block, or an event from before this
    // feature existed.
    depositAmountCents: integer("deposit_amount_cents"),
    // Set alongside depositAmountCents when the client chose to pay only
    // the 200 Kč deposit online and the rest in cash at the session — null
    // otherwise (paid in full online, or no payment required at all).
    cashRemainderCents: integer("cash_remainder_cents"),
    // Set by cancelMyBooking (client/actions.ts) when a cancelled, already-
    // confirmed booking leaves money owed back to the client — the full
    // amount paid if cancelled ≥24h ahead, that minus the 200 Kč storno
    // fee if cancelled later (never below 0). The trainer sends it back
    // manually (no payment gateway to do it automatically) and ticks
    // refundResolvedAt once sent — see resolveBookingRefund,
    // admin/clients/actions.ts.
    refundCents: integer("refund_cents"),
    refundResolvedAt: timestamp("refund_resolved_at", { withTimezone: true }),
    // The training's own content for a booked osobní trénink: a copy of a
    // past training or of a plán (training_plans row with source_plan_id
    // set), holding its cviky/série and, after the session, what was
    // actually lifted. Shown to the client in the Trénink tab's Tréninky
    // (focus ahead, the diary afterwards). Replaced the old per-date
    // planner (client_training_schedule), dropped in migration 0081.
    trainingPlanId: uuid("training_plan_id").references(() => trainingPlans.id, {
      onDelete: "set null",
    }),
    // Provider-private note, not shown to the client.
    notes: text("notes"),
    // The opposite of `notes` — optional and shown TO the client (e.g. a
    // takeaway after a consultation, or prep instructions before a
    // session). No separate RLS needed: events_select_client below already
    // covers this column, only `notes` is app-layer-excluded from what
    // client-facing queries select.
    clientMessage: text("client_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    // Dismisses the dashboard's "Nová rezervace zdarma" item (Úvodní
    // setkání — the one bookable service with price_cents 0, so it never
    // surfaces via the unpaid-assignment feed the way every paid booking
    // already does) — see getRecentFreeBookings/acknowledgeFreeBooking.
    // Null for every other event; a free booking starts null too, until
    // the admin ticks it off.
    freeBookingAckedAt: timestamp("free_booking_acked_at", { withTimezone: true }),
    // The day-before reminder e-mail went out (0104 migration, see
    // app/api/cron/pripominky).
    reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
  },
  () => [
    pgPolicy("events_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    // A client can see their own events (Fáze 3 client zone) — the app layer
    // is responsible for not surfacing `notes` (provider-private) to them.
    // Uses current_client_id() for the same reason as assignments_select_client.
    pgPolicy("events_select_client", {
      for: "select",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
    }),
    pgPolicy("events_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("events_update_provider", {
      for: "update",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
      withCheck: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("events_delete_provider", {
      for: "delete",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    // Lets a client cancel their own booking (cancelMyBooking,
    // client/actions.ts) — row-level grant only, same column-scoped trust
    // boundary as clientPortionNote/selectedByClient above: this policy
    // alone would let a client UPDATE any column on their own row, it's the
    // server action that only ever touches status, and only ever sets it
    // to 'cancelled', and only while the booking is still upcoming.
    pgPolicy("events_update_client", {
      for: "update",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
      withCheck: sql`client_id = current_client_id()`,
    }),
  ]
).enableRLS();

// Recurring weekly availability blocks a provider opens up for public
// booking (see the /rezervace widget on the marketing site) — separate from
// calendarEvents, which records actual sessions/blocks, not the recurring
// pattern they're drawn from. Public slot computation reads this through the
// get_public_available_slots() SECURITY DEFINER function (0010 migration),
// not directly — anon never gets a table-level grant here.
export const availabilityWindows = pgTable(
  "availability_windows",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    // 0 = neděle … 6 = sobota, matching Postgres EXTRACT(DOW) and JS Date#getDay().
    // Display/grouping convenience only as of the recurrence columns below —
    // actual slot matching keys off startDate + recurrenceUnit/intervalWeeks,
    // not this column (weekday is implied by startDate for 'week' blocks;
    // meaningless for 'day' ones, which apply to every weekday).
    weekday: integer("weekday").notNull(),
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
    // First calendar date this block is active — for recurrenceUnit='week'
    // its weekday IS the block's weekday (see above); addAvailabilityWindow
    // always computes and sends one. Nullable at the DB level only because
    // backfilling it for pre-0045 rows needed data-dependent SQL (each row's
    // existing `weekday`) that a plain column default can't express — see
    // the 0045 migration.
    startDate: date("start_date"),
    recurrenceUnit: availabilityRecurrenceUnitEnum("recurrence_unit")
      .notNull()
      .default("week"),
    // Only meaningful when recurrenceUnit is 'week' (1–4, enforced in
    // addAvailabilityWindow); ignored for 'day'.
    intervalWeeks: integer("interval_weeks").notNull().default(1),
    // Null = repeats forever (the original, pre-recurrence behavior).
    endDate: date("end_date"),
    // Which service categories this block is open for on the public widget
    // (e.g. a lunchtime block might be trénink-only, an evening block open
    // to everything) — filtered on in get_public_available_slots() /
    // create_public_booking() (0042 migration). Never empty; the admin form
    // always sends at least one.
    categories: serviceCategoryEnum("categories")
      .array()
      .notNull()
      .default(["trenink", "vyziva", "regenerace"]),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    pgPolicy("availability_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("availability_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("availability_delete_provider", {
      for: "delete",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
  ]
).enableRLS();

// Standard 5-policy RLS shape for any table scoped by a denormalized
// assignment_id column (select×2 — provider + client via current_client_id(),
// insert/update/delete — provider only). Used by both the nutrition and
// training plan child tables, which is why it lives here rather than inside
// either feature's section.
function assignmentScopedChildPolicies(tableName: string) {
  return [
    pgPolicy(`${tableName}_select_provider`, {
      for: "select" as const,
      to: "authenticated" as const,
      using: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy(`${tableName}_select_client`, {
      for: "select" as const,
      to: "authenticated" as const,
      using: sql`assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      )`,
    }),
    pgPolicy(`${tableName}_insert_provider`, {
      for: "insert" as const,
      to: "authenticated" as const,
      withCheck: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy(`${tableName}_update_provider`, {
      for: "update" as const,
      to: "authenticated" as const,
      using: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
      withCheck: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy(`${tableName}_delete_provider`, {
      for: "delete" as const,
      to: "authenticated" as const,
      using: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
  ];
}

// --- Nutrition plans (Fáze 3+) ---
//
// The ingredient catalogue, recipe library, and cooked/raw substitution
// reference are shared across every client's plan (same "suroviny" for
// everyone, per the provider). Only the per-client macro targets and the
// calculated score/gramáž/energie for each food *within a plan* are
// client-specific — provider recalculates and assigns those manually today;
// an admin-side calculator to derive them automatically is future work.

export const nutritionFoods = pgTable(
  "nutrition_foods",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    macro: text("macro").notNull(), // "Bílkoviny" | "Sacharidy" | "Tuky"
    name: text("name").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    // Nutrition-facts reference, per 100g of the raw food — nullable and
    // filled in gradually (provider supplies real values per macro category
    // over time; a food with nulls here just can't be portion-auto-suggested
    // yet). Lets the admin editor derive grams from a target instead of the
    // provider working it out by hand for every food in every plan.
    energyKcalPer100g: doublePrecision("energy_kcal_per_100g"),
    proteinGPer100g: doublePrecision("protein_g_per_100g"),
    carbGPer100g: doublePrecision("carb_g_per_100g"),
    sugarsGPer100g: doublePrecision("sugars_g_per_100g"),
    fatGPer100g: doublePrecision("fat_g_per_100g"),
    saturatedFatGPer100g: doublePrecision("saturated_fat_g_per_100g"),
    fiberGPer100g: doublePrecision("fiber_g_per_100g"),
    saltGPer100g: doublePrecision("salt_g_per_100g"),
    // Household-measure reference for the admin editor's gramáž display
    // ("≈ 1½ lžíce") — one natural real-world unit per food (lžíce, dlaň,
    // hrst, kus, kelímek...), with how many grams that unit represents.
    // Null for the three blended fruit-category rows (Bobule/citrusy/
    // peckovice, Klasické a tropické ovoce, Sladké a exotické ovoce) — a
    // single "kus"/"hrst" doesn't mean anything for a row that averages
    // meloun through citron.
    householdUnitLabel: text("household_unit_label"),
    householdUnitGrams: doublePrecision("household_unit_grams"),
    // Druh (Maso, Ryby, Pečivo, Přílohy, ...): how the client's meal tables
    // group this macro's foods, see FOOD_GROUP_ORDER in
    // lib/nutrition-food-groups.ts. Null = "Ostatní".
    foodGroup: text("food_group"),
  },
  () => [
    // Shared reference data, managed via seed for now — same pattern as
    // service_types.
    pgPolicy("nutrition_foods_select_authenticated", {
      for: "select",
      to: "authenticated",
      using: sql`true`,
    }),
    // Shared catalog, not provider-scoped — any authenticated provider can
    // grow it (mirrors the open select policy above). No delete policy,
    // same reasoning as nutritionPlans: avoid FK-restrict headaches.
    pgPolicy("nutrition_foods_insert_authenticated", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`true`,
    }),
    pgPolicy("nutrition_foods_update_authenticated", {
      for: "update",
      to: "authenticated",
      using: sql`true`,
      withCheck: sql`true`,
    }),
  ]
).enableRLS();

export const nutritionRecipes = pgTable(
  "nutrition_recipes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    mealType: text("meal_type").notNull(), // one of MEAL_ORDER (lib/nutrition-meal-slugs.ts): "Snídaně", "Oběd", ...
    name: text("name").notNull(),
    description: text("description").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  () => [
    pgPolicy("nutrition_recipes_select_authenticated", {
      for: "select",
      to: "authenticated",
      using: sql`true`,
    }),
    // Shared across every client's plan for that meal type (grown in place
    // from the admin nutrition-plan editor, same reasoning as
    // nutrition_foods) — unlike nutrition_foods, nothing else references a
    // recipe row by id, so unlike foods, deleting one back out is safe too.
    pgPolicy("nutrition_recipes_insert_authenticated", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`true`,
    }),
    pgPolicy("nutrition_recipes_update_authenticated", {
      for: "update",
      to: "authenticated",
      using: sql`true`,
      withCheck: sql`true`,
    }),
    pgPolicy("nutrition_recipes_delete_authenticated", {
      for: "delete",
      to: "authenticated",
      using: sql`true`,
    }),
  ]
).enableRLS();

export const nutritionSubstitutions = pgTable(
  "nutrition_substitutions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ingredientName: text("ingredient_name").notNull(),
    changeNote: text("change_note").notNull(),
    weightBeforeG: integer("weight_before_g").notNull(),
    weightAfterG: integer("weight_after_g").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  () => [
    pgPolicy("nutrition_substitutions_select_authenticated", {
      for: "select",
      to: "authenticated",
      using: sql`true`,
    }),
  ]
).enableRLS();

export const nutritionPlans = pgTable(
  "nutrition_plans",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // No longer unique — a service can carry several plans at once (e.g.
    // "všední dny" + "víkend"), distinguished by status below, not just one
    // ever-reset plan. See NutritionPlanCard/status.
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => clientServiceAssignments.id, { onDelete: "cascade" }),
    // active = shown on the client overview + to the client. archived =
    // kept (never deleted) but hidden behind "Starší plány" — a deliberate
    // admin action (see setNutritionPlanStatus), never automatic.
    status: nutritionPlanStatusEnum("status").notNull().default("active"),
    title: text("title").notNull().default("Výživový přehled"),
    subtitle: text("subtitle"),
    dailyKcal: integer("daily_kcal").notNull(),
    proteinG: integer("protein_g").notNull(),
    carbG: integer("carb_g").notNull(),
    fatG: integer("fat_g").notNull(),
    // The two CEP-calculator inputs that aren't otherwise recoverable from
    // the client's current measurement data (weight/height/age/sex/FFM are
    // re-read live from anamnesis/InBody on every edit — see macroPrefill
    // in nutrition-plan/[assignmentId]/page.tsx) — persisted purely so
    // reopening "Upravit CEP" can prefill PAL and deficit/surplus with what
    // was actually used last time, instead of blank/zero.
    pal: text("pal"),
    deficitSurplus: integer("deficit_surplus").notNull().default(0),
    // Null = koncept: Martin is still working on it and the client can't see
    // it (nutrition_plans_select_client below). Set by "Zveřejnit klientovi"
    // (publishNutritionPlan), which also notifies the client.
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    pgPolicy("nutrition_plans_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy("nutrition_plans_select_client", {
      for: "select",
      to: "authenticated",
      using: sql`published_at is not null and assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      )`,
    }),
    pgPolicy("nutrition_plans_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy("nutrition_plans_update_provider", {
      for: "update",
      to: "authenticated",
      using: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
      withCheck: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy("nutrition_plans_delete_provider", {
      for: "delete",
      to: "authenticated",
      using: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
  ]
).enableRLS();

// A snapshot of nutrition_plans' editable fields taken right before each
// overwrite (see updateNutritionPlanMacros) — nutritionPlans.assignmentId is
// unique, so editing a plan's daily kcal/macros is otherwise a silent
// in-place overwrite with no way to see what they used to be (e.g. before a
// hubnutí→udržení váhy transition). Read-only from the app's point of view —
// nothing ever updates or deletes a row here. Reuses
// assignmentScopedChildPolicies since only the provider ever edits macros
// today, same as every other nutrition-plan child table.
export const nutritionPlanMacroHistory = pgTable(
  "nutrition_plan_macro_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => nutritionPlans.id, { onDelete: "cascade" }),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => clientServiceAssignments.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    dailyKcal: integer("daily_kcal").notNull(),
    proteinG: integer("protein_g").notNull(),
    carbG: integer("carb_g").notNull(),
    fatG: integer("fat_g").notNull(),
    // Retired: was only ever populated by "+ Nový plán" (startNewNutritionPlan,
    // removed — a service can now carry several separate plans at once
    // instead of archiving-and-resetting one in place, see
    // nutritionPlans.status and NutritionPlanCard). Existing rows are kept
    // as historical data; nothing writes new ones. Shape (for existing
    // rows): MealSnapshotEntry[], formerly defined in actions.ts — write-once, read-only, never queried by
    // column, so jsonb over a normalized table is the simpler fit here.
    mealSnapshot: jsonb("meal_snapshot"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => assignmentScopedChildPolicies("nutrition_plan_macro_history")
).enableRLS();

// One row per jídlo a plan defines (Snídaně, Dopolední svačina, Oběd,
// Odpolední svačina, Večeře, Druhá večeře: MEAL_ORDER in
// lib/nutrition-meal-slugs.ts, the same names nutritionRecipes uses). Denormalizes
// assignmentId for single-hop RLS, same reasoning as the training-plan child
// tables above.
export const nutritionPlanMealTargets = pgTable(
  "nutrition_plan_meal_targets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => nutritionPlans.id, { onDelete: "cascade" }),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => clientServiceAssignments.id, { onDelete: "cascade" }),
    mealType: text("meal_type").notNull(), // one of MEAL_ORDER (lib/nutrition-meal-slugs.ts)
    pctOfDaily: integer("pct_of_daily").notNull(),
    // Null = no explicit per-meal split yet, falls back to pctOfDaily applied
    // uniformly to the plan's daily macros (see mealMacroTargetGrams).
    proteinG: integer("protein_g"),
    carbG: integer("carb_g"),
    fatG: integer("fat_g"),
    requiredScore: integer("required_score"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => assignmentScopedChildPolicies("nutrition_plan_meal_targets")
).enableRLS();

export const nutritionPlanFoodItems = pgTable(
  "nutrition_plan_food_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    mealTargetId: uuid("meal_target_id")
      .notNull()
      .references(() => nutritionPlanMealTargets.id, { onDelete: "cascade" }),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => clientServiceAssignments.id, { onDelete: "cascade" }),
    foodId: uuid("food_id")
      .notNull()
      .references(() => nutritionFoods.id, { onDelete: "restrict" }),
    // Null score = "na doplnění" tier (no fixed score, listed as extra options).
    score: integer("score"),
    portionNote: text("portion_note"),
    // The client's own "u mě je to jinak" note (e.g. their brand of šunka
    // has thinner plátky than portionNote assumes) — never touches
    // grams/energyKcal/portionNote, purely a personal aside the client sees
    // instead of (not alongside) the trainer's computed portionNote, with
    // the trainer seeing it too as a read-only aside on their own row (see
    // updateMyClientPortionNote in client/actions.ts). Column-scoped trust
    // boundary — RLS below
    // grants the client row-level UPDATE, the server action is what keeps
    // it from ever writing any other column.
    clientPortionNote: text("client_portion_note"),
    grams: integer("grams").notNull(),
    energyKcal: integer("energy_kcal").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    // Retired: was the client's "I'm using this today" pick, toggled from
    // the client zone's meal table to drive a live score tally. The client
    // meal table is a plain reference list now (MVP simplification, no more
    // checking off foods) — nothing writes this column anymore, kept as-is
    // for existing rows. Same column-scoped trust boundary as
    // clientPortionNote: RLS below still grants the client row-level
    // UPDATE, there's just no app code left that exercises it.
    selectedByClient: boolean("selected_by_client").notNull().default(false),
  },
  () => [
    ...assignmentScopedChildPolicies("nutrition_plan_food_items"),
    pgPolicy("nutrition_plan_food_items_update_client", {
      for: "update",
      to: "authenticated",
      using: sql`assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      )`,
      withCheck: sql`assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      )`,
    }),
  ]
).enableRLS();

// Foods Martin removed from one jídlo on purpose (an allergy, vegan, ...).
// The client's meal page tops a jídlo up with any catalog food it's missing
// (backfillMissingMealFoodItems), so a food added to the catalog later
// reaches every plan; this is what keeps it from putting a removed food
// straight back. Written by deleteNutritionFoodItem, cleared by
// addNutritionFoodItem ("přidat zpět").
export const nutritionPlanRemovedFoods = pgTable(
  "nutrition_plan_removed_foods",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    mealTargetId: uuid("meal_target_id")
      .notNull()
      .references(() => nutritionPlanMealTargets.id, { onDelete: "cascade" }),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => clientServiceAssignments.id, { onDelete: "cascade" }),
    foodId: uuid("food_id")
      .notNull()
      .references(() => nutritionFoods.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("nutrition_plan_removed_foods_meal_target_food_unique").on(table.mealTargetId, table.foodId),
    ...assignmentScopedChildPolicies("nutrition_plan_removed_foods"),
  ]
).enableRLS();

// Recepty: one shared library written with Martin and stored by migration
// (0114). Ingredients name foods and their share of each slot (bílkoviny /
// sacharidy / tuky), never amounts: each client gets their own grams from
// their plan, see recipeForClient in src/lib/recipe-library.ts.
export const nutritionRecipeLibrary = pgTable(
  "nutrition_recipe_library",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    mealTypes: text("meal_types").array().notNull(),
    title: text("title").notNull(),
    intro: text("intro"),
    minutes: integer("minutes").notNull(),
    extras: text("extras"),
    tip: text("tip"),
    // Photo path under /public, e.g. "/recepty/losos-batat.jpg"; null = none yet.
    image: text("image"),
    steps: jsonb("steps").notNull(), // string[]
    ingredients: jsonb("ingredients").notNull(), // { foodId, slot, share, label? }[]
    tukyScore: integer("tuky_score"),
    // Null = our shared library; set = this client's own recipe.
    clientId: uuid("client_id").references(() => clients.id, { onDelete: "cascade" }),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    pgPolicy("nutrition_recipe_library_select_client", {
      for: "select",
      to: "authenticated",
      using: sql`client_id is null or client_id = current_client_id()`,
    }),
    pgPolicy("nutrition_recipe_library_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`client_id is null or client_id in (
        select id from clients
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy("nutrition_recipe_library_insert_client", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`client_id = current_client_id()`,
    }),
    pgPolicy("nutrition_recipe_library_update_client", {
      for: "update",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
      withCheck: sql`client_id = current_client_id()`,
    }),
    pgPolicy("nutrition_recipe_library_delete_client", {
      for: "delete",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
    }),
  ]
).enableRLS();

// A client's saved recipes (the heart on a recipe), the "Oblíbené" filter
// on the Recepty page.
export const clientRecipeFavorites = pgTable(
  "client_recipe_favorites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => nutritionRecipeLibrary.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("client_recipe_favorites_client_recipe_unique").on(table.clientId, table.recipeId),
    pgPolicy("client_recipe_favorites_select_client", {
      for: "select",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
    }),
    pgPolicy("client_recipe_favorites_insert_client", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`client_id = current_client_id()`,
    }),
    pgPolicy("client_recipe_favorites_delete_client", {
      for: "delete",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
    }),
  ]
).enableRLS();

// "Moje jídla": a combination the client put together in the meal builder
// ("Poskládat") and saved for one meal type, as a jsonb snapshot of the
// foods with their grams at that time. Read and written by the client
// (saveMyMealCombo / deleteMyMealCombo in client/actions.ts).
export const clientNutritionFavorites = pgTable(
  "client_nutrition_favorites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => clientServiceAssignments.id, { onDelete: "cascade" }),
    mealType: text("meal_type").notNull(),
    name: text("name").notNull(),
    // Optional free-text aside — "jak si to připravuju", a quick recipe
    // note, whatever the client wants attached to the combo. Purely a
    // label, never parsed.
    note: text("note"),
    // Array of { foodId, name, macro, grams, energyKcal, tier }.
    items: jsonb("items").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    pgPolicy("client_nutrition_favorites_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy("client_nutrition_favorites_select_client", {
      for: "select",
      to: "authenticated",
      using: sql`assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      )`,
    }),
    pgPolicy("client_nutrition_favorites_insert_client", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      )`,
    }),
    // Unlike clientMeasurements (provider-only delete, a history log), a
    // favorite combo is the client's own saved preference — they're the
    // one who should be able to remove it.
    pgPolicy("client_nutrition_favorites_delete_client", {
      for: "delete",
      to: "authenticated",
      using: sql`assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      )`,
    }),
  ]
).enableRLS();

// --- Client measurements (progress tracking) ---
//
// Admin-entered body measurements a client's progress chart is built from
// (client zone overview, "Měření"). Scoped directly through clients.id
// (like clientServiceAssignments), not through a specific assignment — a
// client's weight trend isn't tied to any one service.
export const clientMeasurements = pgTable(
  "client_measurements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    // Calendar date the measurement was taken on, not when the row was
    // entered — an admin may log it a day or two late.
    measuredAt: date("measured_at").notNull(),
    weightKg: doublePrecision("weight_kg").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    pgPolicy("client_measurements_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    // A client can see their own measurements (client zone progress chart).
    pgPolicy("client_measurements_select_client", {
      for: "select",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
    }),
    pgPolicy("client_measurements_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    // A client can log their own weigh-ins (client zone "+ Přidat měření") —
    // this used to be admin-only (see the comment on the anamnesis bootstrap
    // insert in app/client/actions.ts), opened up on request so clients
    // aren't dependent on the provider to log a home scale reading.
    pgPolicy("client_measurements_insert_client", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`client_id = current_client_id()`,
    }),
    pgPolicy("client_measurements_delete_provider", {
      for: "delete",
      to: "authenticated",
      using: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
  ]
).enableRLS();

// --- Client InBody measurements (body composition) ---
//
// A richer, less-frequent sibling of clientMeasurements — one row per
// InBody scan (admin transcribes the printout), not a substitute for the
// plain weight log. Kept as its own table rather than nullable columns on
// clientMeasurements: every field here is filled in together from one scan,
// so nullable columns would just mean "not an InBody row," which is exactly
// what a separate table already expresses for free. All fields required —
// an InBody printout always reports the full standard set together.
export const clientInbodyMeasurements = pgTable(
  "client_inbody_measurements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    measuredAt: date("measured_at").notNull(),
    weightKg: doublePrecision("weight_kg").notNull(),
    smmKg: doublePrecision("smm_kg").notNull(), // skeletal muscle mass
    fatMassKg: doublePrecision("fat_mass_kg").notNull(),
    bodyFatPercent: doublePrecision("body_fat_percent").notNull(),
    bmi: doublePrecision("bmi").notNull(),
    visceralFatLevel: integer("visceral_fat_level").notNull(),
    totalBodyWaterL: doublePrecision("total_body_water_l").notNull(),
    inbodyScore: integer("inbody_score").notNull(),
    note: text("note"),
    // Original InBody printout (PDF or photo) in the private "inbody-reports"
    // Storage bucket, keyed "<clientId>/<uuid>.<ext>". Served only through
    // short-lived signed URLs (/inbody-report/[id]), never a public link.
    reportPath: text("report_path"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    pgPolicy("client_inbody_measurements_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    // A client can see their own InBody history (client zone progress charts).
    pgPolicy("client_inbody_measurements_select_client", {
      for: "select",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
    }),
    pgPolicy("client_inbody_measurements_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    // A client can log their own InBody scan (client zone "+ Přidat InBody
    // měření") — same reasoning as client_measurements_insert_client above.
    pgPolicy("client_inbody_measurements_insert_client", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`client_id = current_client_id()`,
    }),
    // Attaching the InBody printout to an existing measurement (admin
    // "Nahrát protokol"); the app only ever writes report_path.
    pgPolicy("client_inbody_measurements_update_provider", {
      for: "update",
      to: "authenticated",
      using: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
      withCheck: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy("client_inbody_measurements_delete_provider", {
      for: "delete",
      to: "authenticated",
      using: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
  ]
).enableRLS();

// Persisted, Instagram-style notification feed for the client zone —
// unlike the single derived "1 thing to do" bell this replaces, rows stay
// here once created; opening the notification sheet only clears the unread
// dot (readAt), it never deletes anything. `type` is a free-text
// discriminator (see NOTIFICATION_COPY in notification-center.tsx) — a new
// trigger point just needs a new type string, no schema change. `body`/
// `link` are optional per-notification extras (e.g. the plan's own title,
// or where tapping the notification should navigate).
export const clientNotifications = pgTable(
  "client_notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    body: text("body"),
    link: text("link"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    pgPolicy("client_notifications_select_client", {
      for: "select",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
    }),
    // Providers don't have their own notification inbox UI yet, but they're
    // the ones triggering most of these (new plan, new měření) — this is
    // the insert side of that, not a read grant.
    pgPolicy("client_notifications_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    // The client's own actions (submitting the intake dotazník) also create
    // a notification about themselves.
    pgPolicy("client_notifications_insert_client", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`client_id = current_client_id()`,
    }),
    // Marking notifications as read (readAt) — the only update a client
    // ever makes here.
    pgPolicy("client_notifications_update_client", {
      for: "update",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
      withCheck: sql`client_id = current_client_id()`,
    }),
  ]
).enableRLS();

// --- Training plans ---
//
// A client can have several training plans to choose between (e.g. "Plán pro
// posilovnu" vs. "Plán na doma") — unlike nutritionPlans, assignmentId is not
// unique here. Structure is plan → days → exercises → sets, all
// admin-authored targets (label/reps/weight) — this is a read-only
// prescription for the client, not a workout log: there's no per-session
// history, actual-performed values, or completion tracking here. A future
// integration is expected to hand this structure off to a real logging app
// (e.g. Hevy) rather than building logging into this app.
//
// Every child table denormalizes assignmentId (in addition to its direct
// parent FK) so RLS stays a single hop everywhere, matching the dominant
// pattern elsewhere in this schema (calendarEvents, clientServiceAssignments
// itself) rather than nutrition_plan_food_items' nested-subquery style —
// simpler policies, and the admin actions are the only writers so keeping
// assignmentId in sync with the parent chain is a non-issue.
export const trainingPlans = pgTable(
  "training_plans",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => clientServiceAssignments.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("Tréninkový plán"),
    notes: text("notes"),
    // Short label ("Nohy", "Horní tělo") — the focus a booked training shows
    // in the client zone when it carries this plan's content.
    focus: text("focus"),
    // Null = this is a rutina (reusable template, shown in the normal plans
    // list). Non-null = this is a one-off instance generated for a single
    // scheduled day (see scheduleTrainingRecurrence/duplicateTrainingPlan)
    // — a full independent copy of the rutina's days/exercises/sets at the
    // moment it was generated, editable on its own without touching the
    // rutina or any other day's instance. Instances are excluded from
    // getTrainingPlansForClient/getTrainingPlansForAssignment so they never
    // show up as a pickable "rutina" or clutter the plán list.
    sourcePlanId: uuid("source_plan_id").references((): AnyPgColumn => trainingPlans.id, {
      onDelete: "set null",
    }),
    sortOrder: integer("sort_order").notNull().default(0),
    // Null = koncept: a plán Martin is still working on, hidden from the
    // client (training_plans_select_client below) until "Zveřejnit klientovi"
    // (publishTrainingPlan). A booked training's content (source_plan_id
    // set) is never a koncept, it's written already published.
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    pgPolicy("training_plans_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy("training_plans_select_client", {
      for: "select",
      to: "authenticated",
      using: sql`(published_at is not null or source_plan_id is not null) and assignment_id in (
        select id from client_service_assignments where client_id = current_client_id()
      )`,
    }),
    pgPolicy("training_plans_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy("training_plans_update_provider", {
      for: "update",
      to: "authenticated",
      using: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
      withCheck: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy("training_plans_delete_provider", {
      for: "delete",
      to: "authenticated",
      using: sql`assignment_id in (
        select id from client_service_assignments
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
  ]
).enableRLS();

export const trainingPlanDays = pgTable(
  "training_plan_days",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => trainingPlans.id, { onDelete: "cascade" }),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => clientServiceAssignments.id, { onDelete: "cascade" }),
    name: text("name").notNull(), // "Den A", "Push", "Nohy", ...
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => assignmentScopedChildPolicies("training_plan_days")
).enableRLS();

// Standing poznámky per client per cvik (Martin, 2026-10: "napíšu a vždycky
// se propíše u tohoto cviku"), e.g. "Bacha na kolena" for this client's dřep:
// a private one for the trainer and a vzkaz for the client (`audience`) —
// shown on every booked training with that cvik, past and future, and
// edited from any of them. Matched by name, the way cviky are matched
// everywhere (they copy exercise_library's name, see ExercisePicker).
// Plány keep their own per-cvik notes (training_plan_exercises.notes).
export const clientExerciseNotes = pgTable(
  "client_exercise_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    exerciseName: text("exercise_name").notNull(),
    // "private" = the trainer's own note, never readable by the client;
    // "client" = a vzkaz shown to the client in their training diary.
    audience: text("audience").notNull().default("private"),
    note: text("note").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("client_exercise_notes_client_exercise_audience_unique").on(
      table.clientId,
      table.exerciseName,
      table.audience
    ),
    pgPolicy("client_exercise_notes_all_provider", {
      for: "all",
      to: "authenticated",
      using: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
      withCheck: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    // Only vzkazy, a private note never reaches the client.
    pgPolicy("client_exercise_notes_select_client", {
      for: "select",
      to: "authenticated",
      using: sql`client_id = current_client_id() and audience = 'client'`,
    }),
  ]
).enableRLS();

// Shared cvik catalogue, same reasoning as nutrition_foods (Fáze 3+ note
// above) — one consistent name per exercise across every client's plan,
// searchable via a combobox when adding a cvik, growable in place from that
// same UI (see createLibraryExercise). training_plan_exercises.name stays a
// plain text copy, not an FK — nothing needs to join back to this table.
export const exerciseLibrary = pgTable(
  "exercise_library",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    muscleGroup: text("muscle_group").notNull(), // "Nohy" | "Záda" | "Hrudník" | "Ramena" | "Biceps" | "Triceps" | "Předloktí" | "Core / břicho" | "Lýtka" | "Celé tělo"
    equipment: text("equipment").notNull(), // "Velká činka" | "Jednoručky" | "Stroj" | "Kladka" | "Guma" | "Vlastní váha" | "Kettlebell" | "TRX" | "Jiné"
    sortOrder: integer("sort_order").notNull().default(0),
  },
  () => [
    pgPolicy("exercise_library_select_authenticated", {
      for: "select",
      to: "authenticated",
      using: sql`true`,
    }),
    // Grown in place from the admin training-plan editor — no delete policy,
    // same reasoning as nutrition_foods (avoid FK-restrict headaches).
    pgPolicy("exercise_library_insert_authenticated", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`true`,
    }),
    pgPolicy("exercise_library_update_authenticated", {
      for: "update",
      to: "authenticated",
      using: sql`true`,
      withCheck: sql`true`,
    }),
  ]
).enableRLS();

export const trainingPlanExercises = pgTable(
  "training_plan_exercises",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    dayId: uuid("day_id")
      .notNull()
      .references(() => trainingPlanDays.id, { onDelete: "cascade" }),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => clientServiceAssignments.id, { onDelete: "cascade" }),
    name: text("name").notNull(), // "Bench press", ...
    notes: text("notes"), // optional cue, e.g. "pomalá excentrická fáze"
    // How every série of this exercise is entered/shown — one setting per
    // exercise, not per série (see training-plan-days-editor.tsx's mode
    // selects). "single" = one number, "range" = od-do, and (reps only)
    // "amrap" = no number at all, every série just reads "AMRAP".
    repsMode: text("reps_mode").notNull().default("single"), // "single" | "range" | "amrap"
    restMode: text("rest_mode").notNull().default("range"), // "single" | "range"
    rpeMode: text("rpe_mode").notNull().default("single"), // "single" | "range"
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => assignmentScopedChildPolicies("training_plan_exercises")
).enableRLS();

export const trainingPlanSets = pgTable(
  "training_plan_sets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => trainingPlanExercises.id, { onDelete: "cascade" }),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => clientServiceAssignments.id, { onDelete: "cascade" }),
    // No free-text "label" — a série is either a warm-up ("W") or a working
    // set, and working sets are always numbered by position among the
    // *other working sets* of the same exercise (sortOrder order, warm-ups
    // skipped), so the sequence can never drift after a delete.
    isWarmup: boolean("is_warmup").notNull().default(false),
    // A range (each end optional on its own) — same shape as the rest
    // columns below. Only meaningful when the parent exercise's repsMode
    // isn't "amrap" (see schema comment on trainingPlanExercises); "single"
    // mode just leaves repsTo null. Editing this on the first working série
    // cascades forward to every later working série that hasn't been
    // individually edited yet (repsOverridden) — see updateTrainingSet.
    repsFrom: integer("reps_from"),
    repsTo: integer("reps_to"),
    repsOverridden: boolean("reps_overridden").notNull().default(false),
    // A range (m:ss–m:ss); either end alone is a valid "just a floor/ceiling"
    // rest time. Same cascade-from-first-working-série behavior as reps
    // above (restIntervalOverridden) — see updateTrainingSet.
    restFromSeconds: integer("rest_from_seconds"),
    restToSeconds: integer("rest_to_seconds"),
    restIntervalOverridden: boolean("rest_interval_overridden").notNull().default(false),
    // Free text, not integer — RPE runs in half-points ("7.5"). A range
    // (each end optional on its own). Same cascade-from-first-working-série
    // behavior as reps/rest above (rpeOverridden) — see updateTrainingSet.
    rpeFrom: text("rpe_from"),
    rpeTo: text("rpe_to"),
    rpeOverridden: boolean("rpe_overridden").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    // Mini-log: what was actually lifted on this one série, this one day —
    // only meaningful on an instance (see trainingPlans.sourcePlanId),
    // never on a rutina template, which was never actually performed.
    // Per-série (not per-cvik): a trainer adjusts weight/reps set by set,
    // not once for the whole exercise. Looked up across a client's past
    // instances by matching the *exercise's* name (cviky aren't FK'd to
    // exercise_library, just copy its name — see ExercisePicker) plus this
    // série's position within it, so "co jsme dělali naposledy" still
    // works even months later in a completely different rutina.
    actualWeightKg: doublePrecision("actual_weight_kg"),
    actualReps: integer("actual_reps"),
    actualNote: text("actual_note"),
    // Logged RPE of this série (text, half-points like "7.5"); the planned
    // one is rpeFrom/rpeTo above.
    actualRpe: text("actual_rpe"),
  },
  () => assignmentScopedChildPolicies("training_plan_sets")
).enableRLS();


// --- Client anamnesis (intake questionnaire) ---
//
// One row per client (1:1, unique clientId) — the initial health/lifestyle
// intake. Filled in either by the provider (/admin/clients/[id]/anamneza)
// or by the client themselves via the "Něco o mě" wizard, opened from the
// notification-center drawer in the client zone header — same row, same
// columns either way. Multi-select fields are stored as jsonb string arrays
// rather than normalized tables, same pattern as nutritionPlans.meals —
// these are free-form checklists, not queried/filtered on.
// adminNotes is provider-private, same convention as calendarEvents.notes:
// RLS allows the client to read/write their own row, but the app layer
// never selects or accepts adminNotes back through the client zone.
// submittedByClientAt is set once, when the client finishes their own
// wizard — distinct from a provider having jotted down partial notes —
// and is what the notification center checks to decide whether the
// "Něco o mě" notification still shows.
export const clientAnamnesis = pgTable(
  "client_anamnesis",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .unique()
      .references(() => clients.id, { onDelete: "cascade" }),

    // Základní údaje
    birthDate: date("birth_date"),
    sex: text("sex"),
    heightCm: integer("height_cm"),
    currentWeightKg: doublePrecision("current_weight_kg"),
    waistCm: doublePrecision("waist_cm"),
    hipCm: doublePrecision("hip_cm"),

    // Cíle
    primaryGoal: text("primary_goal"),
    targetWeightKg: doublePrecision("target_weight_kg"),
    secondaryGoals: jsonb("secondary_goals").notNull().default([]),

    // Zdravotní stav
    healthIssues: jsonb("health_issues").notNull().default([]),
    healthIssuesOther: text("health_issues_other"),
    medications: text("medications"),
    supplements: text("supplements"),

    // Rodinná anamnéza
    // "ano" | "ne" | "nevim" — plain text like the rest of this table's
    // enum-ish columns (sex, primaryGoal, …), not a boolean, so it can
    // hold "nevím" (don't know) as its own answer, not just yes/no.
    familyHistoryExists: text("family_history_exists"),
    familyHistoryTypes: jsonb("family_history_types").notNull().default([]),
    familyHistoryDetail: text("family_history_detail"),

    // Stravování
    allergies: text("allergies"),
    intolerances: text("intolerances"),
    dietDirection: text("diet_direction"),
    dietDirectionOther: text("diet_direction_other"),
    pastDiets: text("past_diets"),
    pastDietsExperience: text("past_diets_experience"),

    // Životní styl
    workType: text("work_type"),
    shiftWork: text("shift_work"),
    sleepTime: time("sleep_time"),
    wakeTime: time("wake_time"),
    sleepQuality: text("sleep_quality"),
    // Only meaningful alongside "Dobře"/"Špatně" — "Výborně" has nothing to
    // add detail to, so the wizard doesn't even show this field then.
    sleepIssues: text("sleep_issues"),
    exerciseFrequency: text("exercise_frequency"),
    sports: text("sports"),
    trainingFrequencyPerWeek: integer("training_frequency_per_week"),

    // Stravovací návyky
    mealRegularity: text("meal_regularity"),
    mealTypesPerDay: jsonb("meal_types_per_day").notNull().default([]),
    whereEats: text("where_eats"),
    eatingOutFrequency: text("eating_out_frequency"),

    // Popis jídel
    breakfastDescription: text("breakfast_description"),
    morningSnackDescription: text("morning_snack_description"),
    lunchDescription: text("lunch_description"),
    afternoonSnackDescription: text("afternoon_snack_description"),
    dinnerDescription: text("dinner_description"),
    secondDinnerDescription: text("second_dinner_description"),
    // Which of the 6 daily meal slots (see MEAL_ORDER, nutrition-meal-slugs.ts)
    // the client wants the plan itself to include — distinct from
    // mealTypesPerDay above, which is about current habits, not what the new
    // plan should contain. Seeds AddMealsWizard's step-1 default selection.
    desiredMealTypes: jsonb("desired_meal_types").notNull().default([]),
    unwantedFoods: text("unwanted_foods"),

    // Zvyky
    fluidIntakeLiters: doublePrecision("fluid_intake_liters"),
    coffeeType: text("coffee_type"),
    coffeeCupsPerDay: integer("coffee_cups_per_day"),
    alcoholFrequency: text("alcohol_frequency"),
    smoking: text("smoking"),

    // Motivace
    whyNow: text("why_now"),
    commitmentLevel: text("commitment_level"),
    foundVia: text("found_via"),
    additionalNotes: text("additional_notes"),

    // Provider-private — never surfaced to the client zone (app-layer rule).
    adminNotes: text("admin_notes"),

    // Set once the client finishes their own "Něco o mě" wizard — null
    // means either nobody's touched this row yet, or only the provider has
    // (e.g. jotted down notes from a call). Gates the /client redirect.
    submittedByClientAt: timestamp("submitted_by_client_at", {
      withTimezone: true,
    }),

    // Provider clicked "Hotovo" on the dashboard's "Vstupní dotazník
    // odeslán" item — compared against submittedByClientAt, not just
    // checked for null, so a later resubmission (a fresher
    // submittedByClientAt than this) makes the item reappear instead of
    // staying dismissed forever.
    intakeAcknowledgedAt: timestamp("intake_acknowledged_at", {
      withTimezone: true,
    }),

    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    pgPolicy("client_anamnesis_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy("client_anamnesis_select_client", {
      for: "select",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
    }),
    pgPolicy("client_anamnesis_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    // The client fills this in themselves via the "Něco o mě" wizard —
    // insert covers their very first save, update covers re-saving mid-wizard
    // or amending it later. The app layer is what keeps adminNotes and
    // submittedByClientAt out of the client's own write payload; RLS here
    // only scopes *which row*, not which columns.
    pgPolicy("client_anamnesis_insert_client", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`client_id = current_client_id()`,
    }),
    pgPolicy("client_anamnesis_update_client", {
      for: "update",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
      withCheck: sql`client_id = current_client_id()`,
    }),
    pgPolicy("client_anamnesis_update_provider", {
      for: "update",
      to: "authenticated",
      using: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
      withCheck: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
  ]
).enableRLS();

// An append-only log of primaryGoal/targetWeightKg changes on the row above
// — clientAnamnesis itself is a single mutable row (upserted in place by
// both saveClientAnamnesis and submitMyAnamnesis), so without this there's
// no way to see what a client's goal used to be or when it changed. Each
// row stores the value being *replaced*, at the moment of replacement — the
// "new" value for the most recent row is the live clientAnamnesis row, and
// for any older row it's the next-newer row's stored value (see
// pairGoalHistory, src/lib/goal.ts). Read-only from the app's point of
// view — nothing ever updates or deletes a row here, same policy shape as
// clientMeasurements since either the provider or the client themselves can
// be the one who changed it.
export const clientGoalHistory = pgTable(
  "client_goal_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    primaryGoal: text("primary_goal"),
    targetWeightKg: doublePrecision("target_weight_kg"),
    // 'admin' | 'client' — whichever side's save triggered this snapshot.
    changedBy: text("changed_by").notNull(),
    // Admin-only annotation (e.g. "dosáhla cílové váhy, přechod na
    // udržovací fázi") — never set from the client's own wizard.
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    pgPolicy("client_goal_history_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy("client_goal_history_select_client", {
      for: "select",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
    }),
    pgPolicy("client_goal_history_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`client_id in (
        select id from clients where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy("client_goal_history_insert_client", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`client_id = current_client_id()`,
    }),
  ]
).enableRLS();

// --- Lectures / workshops (přednášky a workshopy) ---
//
// One-off group events, not the 1:1 service catalog (serviceTypes) — a
// client never "books" one through the assignment/calendar flow, they're
// informational/marketing content shown on the public site and in the
// client zone. isPublished lets the provider save a draft before it's
// visible anywhere. No currency column (unlike clientServiceAssignments/
// payments, priceCents here isn't snapshotted from anything else to travel
// with — same reasoning serviceTypes has no currency column either).
export const lectures = pgTable(
  "lectures",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    type: lectureTypeEnum("type").notNull(),
    title: text("title").notNull(),
    location: text("location").notNull(),
    description: text("description"),
    // Short bullet list — "co si z toho odneseš" — admin types one line per
    // item (see LectureFormFields), shown on the public detail page
    // (/prednasky/[id]) as a nudge toward registering. Free-text jsonb
    // array, same convention clientAnamnesis's checklist fields use, just
    // authored a line at a time instead of picked from checkboxes.
    takeaways: jsonb("takeaways").notNull().default([]),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    // Null = free (zdarma).
    priceCents: integer("price_cents"),
    // Set by the admin's photo upload (Supabase Storage, "lecture-photos"
    // bucket — see the accompanying custom migration), never typed in.
    imageUrl: text("image_url"),
    isPublished: boolean("is_published").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    pgPolicy("lectures_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    // The one place in this schema that grants `anon` a direct SELECT —
    // every other public-facing read goes through a SECURITY DEFINER
    // function (get_public_available_slots, etc.) because it has to
    // cross-reference privacy-sensitive rows. Lectures don't: this is
    // publish-intent marketing content with no such concern.
    pgPolicy("lectures_select_published", {
      for: "select",
      to: ["anon", "authenticated"],
      using: sql`is_published = true`,
    }),
    pgPolicy("lectures_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("lectures_update_provider", {
      for: "update",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
      withCheck: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("lectures_delete_provider", {
      for: "delete",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
  ]
).enableRLS();

// A client signing up for a lecture/workshop. No insert/update/delete
// policy for authenticated/anon here — every write goes through
// register_for_lecture() (SECURITY DEFINER, see the accompanying custom
// migration), same "client can request, only the trusted function
// executes" split as create_client_booking_for_service/create_client_payment.
// The unique constraint is the actual "no double registration" guard; the
// RPC's own EXISTS check just turns that into a friendly error first.
export const lectureRegistrations = pgTable(
  "lecture_registrations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    lectureId: uuid("lecture_id")
      .notNull()
      .references(() => lectures.id, { onDelete: "cascade" }),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    // Denormalized convenience flag, same role as
    // clientServiceAssignments.paidAt — set by confirm_mock_lecture_payment()
    // alongside the payments ledger row it settles, so pages that just need
    // "did this registration get paid" don't have to join payments.
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique().on(table.lectureId, table.clientId),
    pgPolicy("lecture_registrations_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`lecture_id in (
        select id from lectures
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy("lecture_registrations_select_client", {
      for: "select",
      to: "authenticated",
      using: sql`client_id = current_client_id()`,
    }),
    // Manual registration management from the admin lecture page
    // (registerClientForLecture / unregisterClientFromLecture,
    // admin/lectures/actions.ts) — separate from register_for_lecture()
    // (0035 migration), which is the public/client self-service path and
    // deliberately blocks unpublished or already-started lectures; the
    // admin isn't subject to either restriction.
    pgPolicy("lecture_registrations_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`lecture_id in (
        select id from lectures
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
    pgPolicy("lecture_registrations_delete_provider", {
      for: "delete",
      to: "authenticated",
      using: sql`lecture_id in (
        select id from lectures
        where provider_id in (select id from providers where auth_user_id = auth.uid())
      )`,
    }),
  ]
).enableRLS();

// Dárkové poukazy (0102 migration, see its header for the whole life of a
// voucher). The public side (/poukaz) never reads this table: anon goes
// through get_gift_voucher / buy_gift_voucher / redeem_gift_voucher, which
// only look a voucher up by its full, random code.
export const giftVoucherStatusEnum = pgEnum("gift_voucher_status", [
  "inactive",
  "pending_payment",
  "active",
  "redeemed",
  "cancelled",
]);

export const giftVouchers = pgTable(
  "gift_vouchers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    // MP-26-7KQ4, from generate_gift_voucher_code().
    code: text("code").notNull().unique(),
    // Running number for Martin's own records („č. 042“), from
    // gift_voucher_serial_seq.
    serial: integer("serial").notNull().unique(),
    // Null only on a printed voucher not sold yet.
    serviceTypeId: uuid("service_type_id").references(() => serviceTypes.id, {
      onDelete: "restrict",
    }),
    // The service's price when the voucher was bought.
    priceCents: integer("price_cents"),
    status: giftVoucherStatusEnum("status").notNull().default("inactive"),
    // print (a batch for a counter), web (bought on /poukaz/koupit), admin
    // (Martin issued it to a known buyer).
    source: text("source").notNull().default("print"),
    buyerName: text("buyer_name"),
    buyerEmail: text("buyer_email"),
    buyerPhone: text("buyer_phone"),
    dedication: text("dedication"),
    // When a web purchase was started (pending_payment since then).
    requestedAt: timestamp("requested_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    // 12 months from activation (GIFT_VOUCHER_VALID_MONTHS).
    validUntil: date("valid_until"),
    redeemedAt: timestamp("redeemed_at", { withTimezone: true }),
    redeemedClientId: uuid("redeemed_client_id").references(() => clients.id, {
      onDelete: "set null",
    }),
    redeemedEventId: uuid("redeemed_event_id").references(() => calendarEvents.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => [
    pgPolicy("gift_vouchers_select_provider", {
      for: "select",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("gift_vouchers_insert_provider", {
      for: "insert",
      to: "authenticated",
      withCheck: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("gift_vouchers_update_provider", {
      for: "update",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
      withCheck: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
    pgPolicy("gift_vouchers_delete_provider", {
      for: "delete",
      to: "authenticated",
      using: sql`provider_id in (select id from providers where auth_user_id = auth.uid())`,
    }),
  ]
).enableRLS();
