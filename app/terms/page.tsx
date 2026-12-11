import type { Metadata } from 'next'
import Link from 'next/link'
import LegalPage, { ContactLine, Section } from '@/components/legal/LegalPage'

export const metadata: Metadata = {
  title: 'Terms of Service · Foundry',
  description: 'The terms for using Foundry, the E-Cell IIM Trichy collaboration portal.',
}

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro="The rules for using Foundry."
    >
      <p>
        Foundry is operated by the Entrepreneurship Cell (E-Cell) of IIM Tiruchirappalli. By signing in you agree
        to these terms and to our <Link href="/privacy" style={{ color: 'var(--text)' }}>Privacy Policy</Link>.
      </p>

      <Section title="Accounts">
        <ul>
          <li>You sign in with Google or LinkedIn. Students and faculty must use their IIM Trichy Google account.</li>
          <li>Choose the role that truly describes you. Accounts for alumni, founders, investors and industry partners
            are reviewed by the E-Cell team before they are activated, and roles may be corrected by administrators.</li>
          <li>You are responsible for activity on your account. Keep your Google or LinkedIn account secure.</li>
        </ul>
      </Section>

      <Section title="Acceptable use">
        <p>You agree not to:</p>
        <ul>
          <li>impersonate anyone or misrepresent your role, organisation or affiliation;</li>
          <li>post listings that are false, misleading, unlawful, or that ask for payment to apply;</li>
          <li>harass, spam or send unsolicited bulk messages to other members;</li>
          <li>collect other members&apos; information for purposes unrelated to Foundry;</li>
          <li>attempt to access accounts, data or areas you are not authorised to use, or disrupt the service.</li>
        </ul>
      </Section>

      <Section title="Listings and introductions">
        <p>
          Listings are reviewed before they are published, but E-Cell does not verify every claim and is not a party to
          any internship, job, investment, mentorship or other arrangement made between members. Do your own due
          diligence. Nothing on Foundry is investment, legal or financial advice.
        </p>
      </Section>

      <Section title="Your content">
        <p>
          You keep ownership of what you post. You allow E-Cell to display it on Foundry for the purpose of running
          the service. You confirm you have the right to share it.
        </p>
      </Section>

      <Section title="Suspension">
        <p>
          E-Cell may decline, suspend or remove accounts and listings that break these terms or put other members at
          risk. You can stop using Foundry at any time and ask for your account to be deleted.
        </p>
      </Section>

      <Section title="The service">
        <p>
          Foundry is provided as is, without guarantees of availability or fitness for a particular purpose. To the
          extent permitted by law, E-Cell and IIM Tiruchirappalli are not liable for losses arising from use of the
          service or from dealings between members.
        </p>
      </Section>

      <Section title="Changes and contact">
        <p>
          We may update these terms; the date at the top shows the latest version. Questions can be sent to <ContactLine />.
        </p>
      </Section>
    </LegalPage>
  )
}
