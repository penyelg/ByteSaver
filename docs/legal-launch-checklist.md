# Legal and privacy launch checklist

The in-app policies describe this repository's current demo behavior. They are not a substitute for a review of the actual operator, database, hosting, and production settings.

Before inviting real buyers or sellers:

- Set `VITE_LEGAL_OPERATOR_NAME` to the actual individual or registered entity responsible for ByteSaver.
- Set `VITE_LEGAL_OPERATOR_ADDRESS` to the operator's appropriate registered or business address for public notices.
- Set `VITE_PRIVACY_CONTACT_EMAIL` to a monitored address and test that it reaches the responsible person.
- Set `VITE_DATA_RETENTION_SUMMARY` to the approved, record-specific retention periods. Configure deletion and backup expiry to follow that schedule; the app currently has no automated account or ID deletion workflow.
- Set `VITE_DATA_HOSTING_REGION` after checking the actual Supabase project region and each provider's relevant processing locations. Review Supabase, Google, Xendit, and web-push provider terms and international transfer safeguards.
- Have Philippine privacy counsel or the responsible privacy officer verify the lawful basis and safeguards for processing government ID photos, the notice shown before each collection, data-subject request handling, incident response, and whether a DPO or NPC registration is required.
- Confirm the production payment flow, reservation fee, hold duration, cancellation, refund, failed-payment, dispute, seller-contact, and seller-settlement rules. The current reservation function accepts only Xendit development credentials and staging checkout hosts; its fees are test transactions.
- Confirm the minimum user age and whether minors may access any part of the service. The current policy defaults to 18 via `VITE_MINIMUM_USER_AGE`.
- Check current DTI requirements for the operator and marketplace, including E-Commerce Philippine Trustmark registration and applicable seller-information disclosures. DTI has published mandatory Trustmark registration guidance for e-marketplaces and digital platforms; confirm the current scope and implementation with DTI before commercial launch.
- Review terms and policy acceptance records. The current checkbox blocks registration and Google sign-in, but does not persist the accepted policy version or timestamp.
- Confirm the operator's consumer redress process and required business, seller, price, delivery/handover, and complaint disclosures for the actual transaction model.

Do not treat configuring the visible policy pages as completion of these operational requirements.
