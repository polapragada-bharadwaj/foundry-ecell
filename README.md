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

## Authentication and access

Sign-in is Google or LinkedIn only (OpenID Connect); there are no passwords. Copy `.env.example` to `.env` and fill it in.

| Role | How they sign in | Access |
| --- | --- | --- |
| Student, Faculty | Google, **IIM Trichy Workspace account only** (checked with Google's `hd` claim, not just the email suffix) | Immediate |
| Alumni | Google or LinkedIn | Immediate with an IIM Trichy Google account, otherwise after admin approval |
| Investor, Founder, Partner | Google or LinkedIn | After admin approval (`/admin` → Users) |
| Admin | Any linked sign-in | Granted by another admin, or via `ADMIN_EMAILS` |

- The rule for a role is re-checked on **every** sign-in, so a student account can't be reached through LinkedIn or a personal Google account with the same address.
- Existing users are linked automatically the first time they sign in with a provider that has verified the same email.
- Sessions are re-validated against the database on every request. Deactivating a user, changing their role or removing admin rights signs them out everywhere (`User.sessionVersion`).
- Policy lives in `lib/access.ts`; OAuth in `lib/oauth.ts`; route guards in `proxy.ts`.
