import type { Metadata } from 'next'
import Link from 'next/link'
import LegalPage, { ContactLine, Section } from '@/components/legal/LegalPage'

export const metadata: Metadata = {
  title: 'Privacy Policy · Foundry',
  description: 'What Foundry, the E-Cell IIM Trichy collaboration portal, collects and how it is used.',
}

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="What Foundry collects, why, and who can see it."
    >
      <p>
        Foundry is the stakeholder collaboration portal run by the Entrepreneurship Cell (E-Cell) of
        IIM Tiruchirappalli. It connects students, faculty, alumni, founders, investors and industry partners.
        This policy explains how we handle your information when you use it.
      </p>

      <Section title="What we collect">
        <p><strong>When you sign in with Google or LinkedIn</strong>, we receive and store:</p>
        <ul>
          <li>your name and email address;</li>
          <li>your profile picture link, if the provider shares one;</li>
          <li>the provider&apos;s account identifier, so we can recognise you next time;</li>
          <li>for Google, your organisation domain (for example iimtrichy.ac.in), which we use to confirm student and faculty accounts.</li>
        </ul>
        <p>
          We do <strong>not</strong> receive or store your Google or LinkedIn password, and we do not keep
          access tokens to your Google or LinkedIn account after sign-in. We cannot post on your behalf or read your email, contacts or connections.
        </p>
        <p><strong>What you add yourself:</strong> your role, and optional profile details (bio, title, organisation,
          location, LinkedIn and website links); listings you post; applications, expressions of interest and
          cover notes; and collaboration requests and their messages.</p>
        <p><strong>What we record automatically:</strong> when your account was created and when you last signed in,
          notifications sent to you, and a record of actions administrators take on accounts and listings.</p>
      </Section>

      <Section title="Cookies">
        <p>We use two strictly necessary cookies, and no advertising or analytics cookies:</p>
        <ul>
          <li>an encrypted session cookie that keeps you signed in (up to 7 days);</li>
          <li>a short-lived cookie (10 minutes) that protects the sign-in process from forgery.</li>
        </ul>
      </Section>

      <Section title="How we use it">
        <ul>
          <li>to sign you in and decide what you can access based on your role;</li>
          <li>to verify that student and faculty accounts belong to IIM Trichy;</li>
          <li>to let the E-Cell team review new external accounts and new listings;</li>
          <li>to run the features you use: listings, applications, requests and notifications.</li>
        </ul>
        <p>We do not sell your information or use it for advertising.</p>
      </Section>

      <Section title="Who can see it">
        <ul>
          <li><strong>Other people on Foundry and visitors</strong> can see your name, role and the profile details you add,
            in the <Link href="/people" style={{ color: 'var(--text)' }}>People</Link> directory, unless you make your profile private.
            Your email address is not shown there.</li>
          <li><strong>People you connect with</strong> (when a collaboration request, application or expression of interest is accepted)
            can see your email address and profile links, so you can contact each other.</li>
          <li><strong>Posters</strong> see the applications and notes you send to their listings.</li>
          <li><strong>E-Cell administrators</strong> can see account details and roles in order to approve and manage accounts.</li>
          <li><strong>Service providers</strong> that host the website and database process data on our behalf, only to run Foundry.</li>
        </ul>
      </Section>

      <Section title="How long we keep it">
        <p>
          We keep your account while it is active. If you ask us to delete it, we remove your account, profile,
          applications, requests and notifications. Listings you posted may be removed at the same time.
          Records of administrator actions may be kept for accountability.
        </p>
      </Section>

      <Section title="Your choices and rights">
        <ul>
          <li>You can edit your profile, or make it private, at any time from your profile page.</li>
          <li>You can ask for a copy of your data, for corrections, or for your account to be deleted, by contacting <ContactLine />.</li>
          <li>You can remove Foundry&apos;s access from your Google or LinkedIn account settings at any time.</li>
        </ul>
      </Section>

      <Section title="Security">
        <p>
          Sessions are encrypted and checked against our database on every request, and access is limited by role.
          Student and faculty access requires an IIM Trichy Google account. No system is perfectly secure, but we
          work to protect your information and will act promptly on any issue we find.
        </p>
      </Section>

      <Section title="Changes and contact">
        <p>
          If we change this policy we will update the date at the top of this page. Questions about your data can
          be sent to <ContactLine />. See also our <Link href="/terms" style={{ color: 'var(--text)' }}>Terms of Service</Link>.
        </p>
      </Section>
    </LegalPage>
  )
}
