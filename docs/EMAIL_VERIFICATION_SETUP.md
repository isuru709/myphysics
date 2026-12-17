# Email Verification Setup

This document covers the configuration required to ensure Firebase Authentication verification emails are delivered reliably on the free Spark plan.

## Firebase Console & DNS Setup (Owner Actions)

The developer has configured the code to correctly handle the email verification flow using the `verifyEmail` mode. However, actual email delivery depends heavily on Firebase project settings and DNS configurations which only the project owner can access.

### 1. App Name and Sender Domain
By default, Firebase sends emails from `noreply@[project-id].firebaseapp.com`.
- To change the sender name, update the "Public-facing name" in Firebase Console -> Project Settings -> General.
- Without a Blaze upgrade, you cannot easily connect external SMTP servers (e.g., SendGrid). However, you *can* customize the sender domain in Firebase Console -> Authentication -> Templates -> Email address.

### 2. Customizing the Sender Domain
If you choose to use a custom domain (e.g., `noreply@myphysics.lk`):
1. Go to Authentication -> Templates.
2. Click the pencil icon next to the "Sender" email address.
3. Enter your custom email (e.g., `noreply@myphysics.lk`).
4. Firebase will generate DNS TXT and CNAME records.
5. Add these records to your domain's DNS settings (e.g., via Cloudflare or your domain registrar).
6. Wait for Firebase to verify the domain.

> **Note**: Do not invent SPF/DKIM records or add a second SPF record manually. Use exactly the DNS values supplied by Firebase during the domain verification process.

### 3. Action URL Configuration
To ensure links in the email return to the correct page in the app:
1. Go to Authentication -> Templates -> Email address.
2. Edit the Action URL to: `https://myphysics.lk/` (or your actual production domain).
3. The custom action handler built into the app will intercept the `?mode=verifyEmail` parameter and route it correctly.

### 4. Authorized Domains
Ensure that `myphysics.lk` (or your actual domain) is added to the **Authorized domains** list under Authentication -> Settings -> Authorized domains.

## Limits and Constraints
- The Spark plan relies on Firebase's shared IP pool for sending emails. Inbox placement cannot be guaranteed without live testing.
- The verification email template text can be modified in the Firebase Console, but full HTML customization is restricted.
- The 60-second cooldown in the browser is a UI feature to prevent accidental double-clicks. It is *not* a secure rate limiter; Firebase enforces its own backend quotas for emails.

## Testing Required (NEEDS_OWNER_ACTION)
- [ ] Set up the sender domain in Firebase Console.
- [ ] Add the DNS records provided by Firebase.
- [ ] Verify the custom Action URL is set.
- [ ] Send a test registration using an owner-controlled Gmail/Outlook account to check inbox placement and Authentication-Results headers (SPF/DKIM/DMARC alignment).
