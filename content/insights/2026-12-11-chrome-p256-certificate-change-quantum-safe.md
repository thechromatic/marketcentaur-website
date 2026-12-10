---
title: "Chrome's March 2027 Certificate Change: What Website Owners Should Check Now"
description: "Chrome plans to stop trusting ECDSA P-256 certificate authority keys on 15 March 2027. Who is affected, how to check, and the post-quantum steps to plan."
date: 2026-12-11
category: AI Brief
summary: "Google plans to stop trusting certificate authority keys that use ECDSA P-256 in Chrome from 15 March 2027. If any key in your site's certificate chain uses P-256, visitors would see a full-page warning. Check your chain now, ask your certificate provider for a replacement if needed, and start a short post-quantum plan with your suppliers."
seo_title: "Chrome P-256 Certificate Change: What to Check"
helps_offer: practices/cyber-privacy#quantum-safe-readiness-check
helps: "We list your public sites, certificates and the certificate authorities behind them, check each chain against Chrome's March 2027 change, ask your key suppliers about their post-quantum plans, and give you a dated switch plan with owners."
helps_tool: /website-enquiry-readiness
---

Google has announced that Chrome will stop trusting certificate authority (CA) keys that use ECDSA P-256 from 15 March 2027 ([Help Net Security](https://helpnetsecurity.com/2026/12/04/google-chrome-ca-trust-changes), [BleepingComputer](https://bleepingcomputer.com/news/security/google-chrome-to-block-ecdsa-p-256-ca-certs-amid-cryptography-warnings)). A site whose certificate chain includes such a key, including an intermediate CA, would show visitors a full-page security warning. For any business that sells, books or takes enquiries online, that is a lost customer at the first click.

## What happened, and why now?

In the same week, the US National Security Agency told operators of national security systems to speed up their move to post-quantum cryptography, and OpenAI and Anthropic confirmed that their researchers had found the underlying cryptography weaknesses while testing unreleased AI models ([The Hacker News](https://thehackernews.com/2026/12/openai-and-anthropic-confirm.html)). The agencies and both companies said the findings are not an immediate, widespread threat, and that NIST's post-quantum standards are unaffected. Both companies plan to move their own systems to post-quantum cryptography in the first half of 2027, and Cloudflare brought its full post-quantum target forward to 2027, according to the same report.

Google's reasoning, as reported: attackers can collect encrypted traffic now and decrypt it later, and a capable quantum computer could forge the signatures that prove a website or software update is genuine ([Google](https://blog.google/security/keeping-https-connections-safe-in-chrome/)).

Our view: this is the first post-quantum change with a hard date that touches ordinary business websites in every market, not only banks and governments.

## Am I affected?

You may be affected if any CA key in your site's certificate chain uses ECDSA P-256. Google says it has contacted every CA that uses affected keys. Three quick checks:

1. **Look at the chain.** In a browser, open the padlock, view the certificate and check the key algorithm of each issuer above your own certificate. Your hosting provider or certificate provider can also tell you.
2. **List every public hostname.** Shops, booking pages, client portals, help centres and email-sign-up pages often sit on different services with different certificates.
3. **Ask your providers.** Hosting, website builders, booking tools and payment pages handle certificates for you. Ask whether their chains are affected and when they will switch.

## Where does AI add value here?

- **Inventory:** AI-assisted scans and scripts can list your hostnames, certificates and issuers in hours instead of days.
- **Supplier questions:** a model can draft a short, consistent questionnaire for every SaaS supplier and summarise the answers into one register.
- **Monitoring:** automated checks can alert you when a certificate changes issuer or nears expiry, in operations, IT or compliance.
- **Plain-language briefings:** AI can turn the technical findings into a one-page summary for owners and boards.

## What should a business do now?

1. Check every public site's certificate chain before the end of January 2027.
2. Ask your CA or host for a replacement certificate if any chain key uses P-256, and install it well before 15 March 2027.
3. Ask your hosting and CDN providers whether hybrid post-quantum key exchange (X25519MLKEM768, which Google recommends) is on, or when it will be.
4. Add "post-quantum plan" to your supplier review: which suppliers protect sensitive data, and what their dates are.
5. Put one owner and one date on each item.

For the wider picture of AI-led security and privacy work, see our [Cybersecurity & Data Privacy Readiness practice](/practices/cyber-privacy).

## FAQ

### Does this affect sites that use Let's Encrypt or a website builder?

It depends on the chain your provider uses. Website builders and hosts usually manage certificates for you, so ask them directly whether any CA key in your chain uses ECDSA P-256 and when they will switch.

### Is my data at risk today?

The agencies and AI companies involved said the findings do not present an immediate, widespread threat. The risk Google describes is longer term: encrypted data collected now could be decrypted later.

### What is post-quantum cryptography?

It is a family of encryption and signature methods designed to resist attacks from future quantum computers. NIST published the first standards in 2024, and browsers, CDNs and operating systems are now adopting them.

Engagements are scoped and quoted after a short call.
