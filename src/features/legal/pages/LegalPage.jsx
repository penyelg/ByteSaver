import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ShieldCheck, X } from 'lucide-react'
import BrandLogo from '../../../components/theme/BrandLogo'
import '../styles/LegalPage.css'

const operatorName = import.meta.env.VITE_LEGAL_OPERATOR_NAME?.trim()
const operatorAddress = import.meta.env.VITE_LEGAL_OPERATOR_ADDRESS?.trim()
const privacyEmail = import.meta.env.VITE_PRIVACY_CONTACT_EMAIL?.trim() || 'bytesaver@gmail.com'
const retentionSummary = import.meta.env.VITE_DATA_RETENTION_SUMMARY?.trim()
const hostingRegion = import.meta.env.VITE_DATA_HOSTING_REGION?.trim()
const minimumAge = import.meta.env.VITE_MINIMUM_USER_AGE?.trim() || '18'
const updated = '10 December 2026'
const policyTabs = [['privacy', 'Privacy policy'], ['terms', 'Terms and conditions'], ['cookies', 'Cookie policy']]

const policyContent = {
  '/privacy': {
    title: 'Privacy policy',
    intro: 'This notice explains how ByteSaver handles information when you create an account, browse hardware, list an item, reserve it, or contact another member.',
    sections: [
      ['Who is responsible', <>The personal information controller is <strong>{operatorName || 'the ByteSaver operator (legal name not yet configured)'}</strong>{operatorAddress ? <> at {operatorAddress}</> : ' (operator address not yet configured)'}. Privacy contact: {privacyEmail ? <a href={`mailto:${privacyEmail}`}>{privacyEmail}</a> : <strong>not yet configured</strong>}.</>],
      ['Information we use', 'Account information such as your email address and authentication/session records (passwords are handled by Supabase Auth); display and legal name, phone number, and Isabel, Leyte address; ID type and ID photo for manual account verification; listing photos, descriptions, price, and hardware specifications; saved cart items; reservation, payment reference, and transaction status; and push-notification subscription details if you enable alerts. ByteSaver does not ask for or store your card number or security code.'],
      ['Why we use it', 'We use information to create and secure accounts, review identity submissions, operate listings and carts, prevent misuse, manage reservations, confirm payments with the payment provider, provide transaction notices, and meet applicable legal obligations. We use an ID photo only for account verification and restrict it to the account holder and authorized reviewers.'],
      ['Processing basis', 'Account, listing, cart, and reservation information is used to provide the service you request, take steps before a transaction, and meet applicable legal duties. We use limited information to protect the service and members from misuse where the law permits. Browser push alerts are optional and are enabled only after you grant permission. The operator must confirm and document the lawful basis and safeguards for government ID information before collecting real ID images.'],
      ['Who may receive it', 'Supabase provides authentication, database, and file storage services. Google receives information when you choose Google sign-in. Xendit receives reservation checkout details; this app is currently configured for Xendit Test Mode. Buyers and sellers receive the contact and transaction information shown to them in the app: a seller’s phone number is revealed to the buyer during an active paid reservation. Authorized ByteSaver administrators can review identity submissions and account records. Browser push providers deliver alerts only after you enable notifications.'],
      ['Public listing information', 'Your approved listing details and listing photos are visible to other marketplace visitors. Your ID photo, legal name, home address, and phone number are not shown on public listings. A display name may appear as the seller identity.'],
      ['How long information is kept', retentionSummary || 'Information is kept only as long as needed to run your account and transactions, review disputes or misuse, and meet legal requirements. This build has no approved, fixed retention schedule for account, identity, payment, and transaction records. The operator must set and publish retention periods and configure deletion before collecting real identity documents or accepting real payments.'],
      ['Your choices and rights', <>You may change your display name, turn off browser notifications, and ask for access to or correction, objection to, blocking, deletion, or a copy of your personal information. Where processing relies on consent, you may withdraw it; some records may need to be retained for legal duties or another person’s rights. Contact the privacy contact above. You may also contact the <a href="https://privacy.gov.ph/data-subject-rights/" target="_blank" rel="noreferrer">National Privacy Commission</a>.</>],
      ['Security and service providers', <>Access controls and private storage are used for identity documents. No online service can promise perfect security. {hostingRegion ? `ByteSaver’s configured primary data hosting region is ${hostingRegion}.` : 'The operator has not yet published the actual hosting region. Some service providers may process information outside the Philippines; verify provider locations and terms before production.'}</>],
      ['Changes', 'We will update this notice when the service’s data practices change. The date at the top shows the latest published revision.'],
    ],
  },
  '/terms': {
    title: 'Terms and conditions',
    intro: 'These terms describe the rules for using ByteSaver to browse, list, save, and reserve pre-owned computer hardware.',
    sections: [
      ['Who can use ByteSaver', `You must be at least ${minimumAge} years old to create an account or transact. Use accurate information, keep your sign-in credentials private, and use only an account you are authorized to control. Buying and selling features require account identity review and approval.`],
      ['Marketplace listings', 'Members are responsible for having the right to sell an item and for giving accurate descriptions, condition, photos, specifications, and price. Do not list illegal, stolen, unsafe, counterfeit, or prohibited goods. ByteSaver may hide or remove listings and restrict accounts to protect members and comply with law.'],
      ['Reservations and payment status', 'The current app is configured to use Xendit Test Mode and virtual funds. Test checkouts are not real payments. Do not enter real payment credentials or treat a test checkout as a completed purchase. Before any live payment is enabled, ByteSaver must publish the production fee, hold duration, cancellation, failed-payment, refund, dispute, and seller-contact rules.'],
      ['How the current reservation flow works', 'The current test flow displays a reservation fee equal to 5% of the listed price, deducted from that price, and holds an item during checkout. A confirmed reservation allows the buyer and seller to coordinate the remaining price and handover directly. These test settings are not an offer to accept real money.'],
      ['Member-to-member transactions', 'Buyers and sellers must confirm item condition, price, payment arrangements, and safe handover before completing a transaction. Do not share another member’s private information outside the transaction. ByteSaver does not waive rights or remedies available under applicable consumer, privacy, or other laws.'],
      ['Service changes and account action', 'ByteSaver may change, pause, or remove features and may restrict an account or listing when necessary for safety, suspected misuse, account eligibility, or legal compliance. Where practical, we will provide a reason and a way to contact the operator.'],
      ['No waiver of legal rights', 'Nothing in these terms excludes a consumer right, privacy right, or remedy that cannot lawfully be excluded. If a provision is unenforceable, the remaining provisions continue to apply to the extent permitted by law.'],
      ['Questions or complaints', <>Contact the ByteSaver operator at {privacyEmail ? <a href={`mailto:${privacyEmail}`}>{privacyEmail}</a> : <strong>the contact email has not been configured</strong>}. The operator’s legal name and contact details must be completed before public or commercial launch.</>],
      ['Updates', 'We may revise these terms as the service changes. We will post the updated version and date here.'],
    ],
  },
  '/cookies': {
    title: 'Cookie policy',
    intro: 'ByteSaver currently uses browser storage for sign-in and basic app preferences. We do not configure advertising or analytics cookies in this build.',
    sections: [
      ['What this app stores', 'Supabase sign-in keeps your session in browser storage so you do not need to sign in on every page. ByteSaver stores your selected color theme in local storage and a one-session flag to avoid replaying the first-launch splash. The service worker caches two splash-screen assets for the app experience. These are browser storage mechanisms, not advertising cookies.'],
      ['Third-party pages', 'When you choose Google sign-in or open a Xendit checkout, your browser connects to that provider. The provider may use its own cookies or similar technology under its own privacy and cookie notices. The current Xendit integration is in Test Mode.'],
      ['Your choices', 'You can clear site data or block storage in your browser settings. Clearing authentication storage signs you out; blocking it may prevent sign-in or some app features from working. You can revoke push-notification permission in your browser or device settings.'],
      ['Changes', 'If ByteSaver adds analytics, advertising, or other non-essential tracking, this policy must be updated and any consent required by law must be collected before that tracking starts.'],
    ],
  },
}

export default function LegalPage({ policyKey = 'privacy', onClose = () => {} }) {
  const location = useLocation()
  const activePolicy = policyKey
  const policy = policyContent[`/${activePolicy}`] || policyContent['/privacy']
  const hasRequiredContact = Boolean(operatorName && operatorAddress && privacyEmail && retentionSummary && hostingRegion)

  return <main className="legal-page" aria-labelledby="legal-dialog-title">
    <div className="legal-shell">
      <header className="legal-header">
        <span className="legal-brand"><BrandLogo alt="ByteSaver" /></span>
        <span className="legal-header-label"><ShieldCheck aria-hidden="true" /> Trust &amp; safety</span>
        <button className="legal-close" type="button" aria-label="Close legal information" onClick={onClose}><X aria-hidden="true" /></button>
      </header>
      <nav className="legal-links legal-policy-tabs" aria-label="Choose a policy">
        {policyTabs.map(([key, label]) => <Link key={key} to={`/${key}`} state={location.state} aria-current={activePolicy === key ? 'page' : undefined}>{label}</Link>)}
      </nav>
      <article className="legal-document" aria-labelledby="legal-dialog-title">
        <div className="legal-document-heading"><span className="legal-eyebrow">BYTESAVER · MEMBER INFORMATION</span><h1 id="legal-dialog-title">{policy.title}</h1><p>Last updated {updated}</p></div>
        {!hasRequiredContact && activePolicy === 'privacy' && <aside className="legal-setup-notice" role="note"><strong>Privacy details still need setup.</strong><span>The operator name/address, retention schedule, and hosting region are not configured yet.</span></aside>}
        {activePolicy === 'terms' && <aside className="legal-setup-notice legal-setup-notice--info" role="note"><strong>Test checkout only.</strong><span>Xendit currently uses virtual funds. These terms do not cover live payments.</span></aside>}
        <p className="legal-intro">{policy.intro}</p>
        <div className="legal-sections">{policy.sections.map(([heading, body], index) => <section className="legal-section" key={heading} aria-labelledby={`legal-section-${index}`}><span className="legal-section-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><div><h2 id={`legal-section-${index}`}>{heading}</h2><p>{body}</p></div></section>)}</div>
        <p className="legal-source-note">This information reflects the current ByteSaver build and may change as the service changes.</p>
      </article>
      <footer className="legal-footer"><span>ByteSaver · Isabel, Leyte</span><button type="button" onClick={onClose}>Close</button></footer>
    </div>
  </main>
}
