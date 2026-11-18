-- E-mails switched to tykání („Ahoj Jano,“). Oslovení saved for the old
-- vykání e-mails („paní Nováková“, „pane Nováku“) don't fit any more: the
-- app ignores them (usableSalutation), but the Supabase auth templates read
-- the auth user's metadata directly, so they're cleared in both places.
-- Martin sets the new first-name form the next time he sends an invite.
UPDATE "public"."clients" SET "salutation" = NULL
WHERE "salutation" ~* '^(paní|pane|pan|slečno)( |$)';--> statement-breakpoint
UPDATE "auth"."users" SET "raw_user_meta_data" = "raw_user_meta_data" - 'salutation'
WHERE "raw_user_meta_data"->>'salutation' ~* '^(paní|pane|pan|slečno)( |$)';
