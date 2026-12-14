# VeloPay — Cross-Border Payment Prototype

An interactive fintech prototype focused on transparent, low-friction international money transfers. Designed and built as a UX/UI & Frontend portfolio case study.

🔗 **Live Demo:** [velopay-prototype.vercel.app](https://velopay-prototype.vercel.app/)

---

## Overview & UX Goals

International bank transfers often suffer from hidden fees, fluctuating exchange rates, and anxiety-inducing form errors. **VeloPay** addresses these friction points through a guided 4-step flow:

1. **Amount & Fees:** Real-time FX conversion (`USD` to `EUR` / `GBP`), upfront fee calculation (`0.09%`, min. `$4.50`), estimated savings vs. traditional SWIFT wires, and a live **30-minute guaranteed exchange rate timer**.
2. **Recipient & Validation:** Business vs. Individual recipient toggle, automatic IBAN formatting, and real-time **ISO 13616 (MOD 97) checksum validation** with bank/network recognition (`SEPA Instant`) and one-click test IBANs.
3. **Review & Confirm:** Clear breakdown of total cost, guaranteed rate, editable payment reference, and final confirmation state.
4. **Tracking & Receipt:** Live transfer status timeline and downloadable transaction receipt (`.txt`).

---

## Tech Stack

- **React 19** & **TypeScript**
- **Vite**
- **Tailwind CSS**
- **Lucide React** (icons)

---

## Running Locally

```bash
npm install
npm run dev
