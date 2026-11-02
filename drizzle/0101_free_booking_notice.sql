-- Dashboard notice for a newly booked Úvodní setkání (the one bookable
-- service priced at 0 Kč) — every PAID booking already surfaces on
-- "Vyžaduje pozornost" via the unpaid-assignment feed, but a free one never
-- did (and, after today's fix, correctly never will via that path either,
-- since there's nothing to collect). Without a signal of its own, a free
-- booking could land unnoticed until the admin happens to open the
-- calendar. See getRecentFreeBookings/acknowledgeFreeBooking.
ALTER TABLE "calendar_events" ADD COLUMN "free_booking_acked_at" timestamp with time zone;
