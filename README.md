This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Supabase Auth — jednorázové nastavení produkce

`supabase/config.toml` a `supabase/templates/invite.html` nastavují e-mailové
šablony a URL jen pro **lokální** Supabase CLI stack (`supabase start`) — na
hostovaný produkční projekt se nic z toho samo nepropíše. Bez ručního
nastavení v Supabase dashboardu klient po kliknutí na pozvánku skončí na
`{Site URL}/#error=access_denied&error_code=otp_expired...` místo na
`/auth/confirm` a pozvánku se nepodaří spárovat s jeho účtem.

Po založení (nebo obnovení) produkčního Supabase projektu je potřeba ručně
nastavit v **Authentication** sekci dashboardu:

1. **URL Configuration → Site URL** — nastavit na skutečnou produkční
   doménu appky (ne `localhost`). Appka toto nikdy nepřepisuje za běhu —
   odkaz v pozvánkovém e-mailu se staví výhradně z téhle hodnoty.
2. **Email Templates → Invite user** — vložit přesně obsah
   `supabase/templates/invite.html`:

   ```html
   <h2>Pozvánka do klientské zóny</h2>

   <p>Byl(a) jste pozván(a) do klientské zóny. Kliknutím na odkaz níže si nastavíte přístup:</p>

   <p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite">Přijmout pozvánku</a></p>
   ```

   Bez tohohle appka vůbec nedostane šanci spárovat pozvánku s klientským
   účtem (`claim_client_account()`, viz `src/app/auth/confirm/route.ts`) —
   defaultní Supabase šablona vede na jejich vlastní hostovaný ověřovací
   endpoint, ne na `/auth/confirm`.

Zkontrolovat lze přes **Authentication → Logs**, jestli se pozvánka vůbec
odeslala (vestavěná e-mailová služba Supabase je dost omezená — pro
produkci stojí za zvážení vlastní SMTP v **Authentication → SMTP Settings**).
