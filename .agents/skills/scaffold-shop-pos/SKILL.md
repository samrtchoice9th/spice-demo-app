---
name: scaffold-shop-pos
description: Build a fresh shop POS and accounts app using the Spice Pvt Ltd feature blueprint. Use when asked to create this shop app for another business, replicate its sales and inventory workflows, or scaffold shop billing with repeat-customer orders, customer/supplier payments, PDF receipts and WhatsApp sharing.
---

# Scaffold Shop POS

Create a reusable shop-management experience, not a copy of the original shop's identity or records. This skill is instructions for building an app; it does not bundle working app source or automatically clone a project.

## Required inputs

Read the request and destination project knowledge first. Ask only for missing business facts:
- Shop name and business type.
- Owner sign-up email or existing owner account.
- Currency, country/locale and timezone.
- Address, phone/WhatsApp and logo, if these should appear on receipts.
- Desired colors, if not already specified.

Offer a single-shop fresh start unless the user requests shared multi-shop operation or a records import. Do not invent owner credentials, contact details, tax rules or opening balances. Optional missing receipt details can be omitted while work continues; hold privilege assignment until the owner is identified. Use destination design defaults when no palette was provided.

## Workflow

1. Inspect the destination app, active instructions and backend state. Reuse its supported router, auth, design system and schema where appropriate. Read [the shop blueprint](references/shop-blueprint.md) before implementation.
2. Separate new-shop configuration from reusable behavior. Use the configured identity consistently in navigation, settings, page metadata, invoices, payment receipts and WhatsApp text.
3. Provision a fresh destination database through Lovable Cloud when needed. Never reuse the source shop's database, project identifiers, shop UUID, owner email, users, secrets, balances or transaction records. Do not overwrite an existing destination's data without explicit permission.
4. Retrieve current platform schema/grant, roles, auth and server-runtime guidance before backend implementation. Enable RLS and explicit grants; enforce shop membership and privileges on the server. Bootstrap the agreed owner through protected setup, not editable metadata or first-visitor privilege escalation.
5. Build the blueprint's operational screens and workflows. Preserve automatic editable last-order sync and selector-adjacent transaction history; implement payment tables, PDF documents and honest WhatsApp sharing behavior.
6. Route financial and stock mutations through one authenticated service boundary and verify consistency under edits, deletes, payments and retries. Do not blindly transplant legacy privileged-handler or rollback patterns.
7. Run the blueprint's acceptance checks with signed-in test users and persisted test records, plus focused tests for configured permissions and accounting rules. Report unsupported device checks as unverified rather than passed.
8. Summarize what is usable and any missing user-supplied information. Publishing is a separate user decision.

## Scope guardrails

- Build the usable shop app first, not a promotional landing page, launch guide or video. Add these only if requested.
- Preserve the destination's design choices; the reference shop's navy/teal look is not mandatory for another business.
- Do not promise native printing, offline operation, migrated passwords, automatic WhatsApp delivery or a real screen-recorded walkthrough unless specifically implemented and verified.
- When improving an existing shop app, apply only the requested portion of the blueprint; do not recreate its database or replace unrelated screens.