# RentX — Full Product Requirements Document

> **Peer-to-Peer Rental Marketplace**  
> Version 2.0 · March 2026 · Status: Final Specification · Priority: High

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement](#2-problem-statement)
3. [Goals & Success Metrics](#3-goals--success-metrics)
4. [User Personas](#4-user-personas)
5. [Feature Requirements](#5-feature-requirements)
6. [Deposit Handling & State Machine](#6-deposit-handling--state-machine)
7. [Security Architecture](#7-security-architecture)
8. [Technical Architecture](#8-technical-architecture)
9. [MongoDB Schema — Complete](#9-mongodb-schema--complete)
   - [9.1 Users Collection](#91-users-collection)
   - [9.2 Listings Collection](#92-listings-collection)
   - [9.3 Bookings Collection](#93-bookings-collection)
   - [9.4 Reviews Collection](#94-reviews-collection)
   - [9.5 Disputes Collection](#95-disputes-collection)
   - [9.6 Payments Collection](#96-payments-collection)
   - [9.7 Notifications Collection](#97-notifications-collection)
   - [9.8 Messages Collection](#98-messages-collection-booking-chat)
   - [9.9 AdminUsers Collection](#99-adminusers-collection)
10. [Collection Relationships](#10-collection-relationships)
11. [REST API Endpoints](#11-rest-api-endpoints)
12. [Core User Flows](#12-core-user-flows)
13. [Edge Cases & Risk Handling](#13-edge-cases--risk-handling)
14. [Phased Roadmap](#14-phased-roadmap)
15. [Open Questions & Assumptions](#15-open-questions--assumptions)

---

## 1. Executive Summary

RentX is a peer-to-peer rental marketplace enabling users to rent everyday items — cameras, tools, electronics, sporting gear — from people nearby. The platform is purpose-built around **security, trust, and booking reliability**, making misuse economically irrational and technically traceable.

| Attribute | Detail |
|---|---|
| **Product** | RentX — Peer-to-Peer Rental Marketplace |
| **Core Idea** | List items for rent · Discover by geolocation · Book with conflict prevention · Pay with escrow deposits |
| **Target Market** | Urban India (primary) — metros aged 18–45 with underutilised assets or need for short-term access |
| **Business Model** | Commission per transaction (8–12%) + premium listing fees + optional insurance add-on |
| **Key Differentiator** | Mandatory deposit escrow, late-fee engine, non-return workflow, layered identity verification |
| **Tech Stack** | React/Next.js · Node.js · MongoDB · Redis · AWS S3 · Stripe / Razorpay · Mapbox |
| **DevOps** | AWS (EC2, S3, CloudFront) · Docker · GitHub Actions CI/CD · Prometheus + Grafana |

---

## 2. Problem Statement

| Problem | Impact |
|---|---|
| **Non-return & Fraud Risk** | No financial deterrent prevents borrowers from keeping or damaging items. Lenders lose assets with no recourse. |
| **Double-Booking Chaos** | Availability managed manually leads to calendar conflicts, broken trust, and poor UX. |
| **Opaque Trust Signals** | Star ratings alone are insufficient — no identity verification layer exists in informal channels. |
| **Fragmented Discovery** | Items listed across WhatsApp groups, Facebook Marketplace, OLX — no unified location-aware search. |
| **No Dispute Resolution** | Informal rentals have no structured escalation path when conflicts arise. |

---

## 3. Goals & Success Metrics

| KPI | Baseline | Month 3 | Month 12 |
|---|---|---|---|
| Monthly Active Users | 0 | 5,000 | 50,000 |
| Listed Items | 0 | 10,000 | 100,000 |
| Gross Transaction Value | 0 | INR 20L | INR 2Cr |
| Booking Conversion Rate | 0% | 8% | 15% |
| Booking Conflict Rate | — | < 1% | < 0.5% |
| Dispute Rate | — | < 3% | < 1% |
| Average Review Score | — | 4.2 / 5 | 4.5 / 5 |
| Non-Return Incidents | — | < 0.2% | < 0.05% |
| Deposit Release Time | — | < 5 days | < 3 days |

---

## 4. User Personas

### Rohan — The Lender
- **Age:** 32 · Freelance Photographer · Mumbai
- **Goals:** Earn from idle camera gear between shoots · Ensure items return undamaged · Minimal calendar management effort
- **Pain Points:** Fear of non-return with no recourse · Manual availability conflicts · Difficulty identifying trustworthy renters
- **Needs:** Deposit protection · Identity-verified renters · Auto-conflict detection

### Priya — The Renter
- **Age:** 27 · Travel Blogger · Bengaluru
- **Goals:** Access premium gear affordably for short trips · Find items nearby for same-day pickup · Book with confidence
- **Pain Points:** Uncertainty about item condition · Opaque deposit and return policies · No dispute resolution when things go wrong
- **Needs:** Verified lender profiles · Transparent cost breakdown · Fair deposit refund process

---

## 5. Feature Requirements

### 5.1 Geolocation Search
- Radius-based search (1km–50km) using Mapbox or Google Maps API
- Map view with clustered item pins showing real-time availability
- List view with distance-sorted results
- Filters: category, price range, availability dates, minimum trust score
- Address autocomplete via Places API
- Save favourite items; search history

### 5.2 Listing Management
- Multi-photo upload (up to 10 images) stored on AWS S3
- Item title, description, category, condition (New / Like New / Good / Fair)
- Daily rental price + configurable security deposit (10–100% of item value)
- Availability calendar with manually blocked date ranges
- Booking mode: **Instant-book** OR **Request-to-book** (lender approval required)
- Cancellation policy tiers: Flexible / Moderate / Strict
- AI-assisted duplicate detection on submission
- Manual content review queue for flagged listings

### 5.3 Booking System
- **Redis-based atomic slot lock** during checkout (10-minute hold prevents race conditions)
- Multi-day bookings with time-slot granularity
- Calendar UI with unavailable dates greyed out in real-time
- Booking confirmation + reminder notifications (email + push)
- Lender approval workflow for request-to-book (48h response window)
- Auto-cancel if lender non-responsive within 48h — full refund issued
- Cancellation refund rules: Flexible (full >24h), Moderate (50% <24h), Strict (no refund)

### 5.4 Secure Payment & Deposit System
- Rental fee + security deposit collected upfront at booking via Stripe / Razorpay
- Deposit **held in escrow** — never transferred until return confirmed
- Rental fee disbursed to lender 24h after successful return confirmation
- Deposit refunded to renter within 3–5 business days post-return
- **Late fee engine**: automated accrual at configurable rates per hour of delay
- Non-return: deposit seized after 24h grace period → lender compensated
- Dispute hold: all funds frozen in escrow pending admin resolution
- PCI-DSS compliant — no raw card data stored on RentX servers
- UPI support via Razorpay for INR transactions

### 5.5 Trust & Verification System
- Email + phone OTP verification (mandatory for all users)
- Government ID verification: Aadhaar / PAN (optional but prominently surfaced)
- Biometric liveness check on Aadhaar for high-value listings (>INR 10K/day)
- **Profile trust score**: weighted average of completed rentals, dispute history, response rate, review average
- Badges: Verified Identity · Top Lender · Trusted Renter · New Member · Superhost
- Mutual post-rental review system (1–5 stars + written review, both directions)
- Flag system for suspicious listings or profiles
- Repeat offenders: automatic suspension after 3 dispute losses

### 5.6 Dispute Resolution
- Renter or lender raises dispute within 24h of return deadline
- Evidence submission: photos, timestamps, message logs
- 72h window for mutual resolution before admin escalation
- Admin decisions: **refund renter** / **pay lender** / **split amount**
- SLA: admin resolution within 5 business days
- All decisions audit-logged for legal defensibility
- One appeal per dispute, reviewed by senior admin

---

## 6. Deposit Handling & State Machine

### 6.1 Deposit Flow

| Step | Description |
|---|---|
| **Step 1 — Payment** | Renter pays rental fee + security deposit. Deposit is HELD — not transferred. Booking not confirmed until payment captured. |
| **Step 2 — During Rental** | Deposit in escrow. Neither party can access it. `depositStatus = 'held'`. Background job monitors deadlines. |
| **Step 3A — Return OK** | Owner marks "Returned". Optional photo proof. `depositStatus → released`. Refund within 24h. |
| **Step 3B — Not Returned** | Owner marks "Not Returned". 24–48h dispute window opens. If renter silent → `depositStatus → forfeited`. |
| **Step 3C — Dispute** | Renter raises dispute within window. Both submit evidence. Admin decides. `depositStatus → admin_decision`. |

### 6.2 Deposit State Machine

```
HELD
  │
  ├──[returnStatus = 'returned']──────────────────► RELEASED  →  renter refund
  │
  ├──[not_returned + no dispute after deadline]──► FORFEITED  →  lender payout
  │
  └──[returnStatus = 'disputed']─────────────────► ADMIN DECISION
                                                       ├── refund_renter
                                                       ├── pay_lender
                                                       └── split
```

### 6.3 Transition Rules
- `HELD → RELEASED`: `returnStatus = 'returned'` AND lender confirms within 24h grace period
- `HELD → FORFEITED`: `returnStatus = 'not_returned'` AND `disputeDeadline` elapsed AND no dispute raised
- `HELD → ADMIN DECISION`: `returnStatus = 'disputed'` (renter raises within window)
- All transitions are **atomic** — processed via Redis-backed BullMQ background queue
- Late fees deducted before deposit release (reduces refund to renter)
- Every transition is **audit-logged**: actor, timestamp, reason, IP address

> **Interview framing:** *"Deposit is held and released based on booking state transitions, with a dispute window before final settlement — using atomic background jobs backed by Redis to prevent race conditions."*

---

## 7. Security Architecture

| Control | Implementation |
|---|---|
| **Mandatory Deposits** | Every booking requires a deposit (10–100% of item value). Held via Stripe PaymentIntent capture flow. |
| **Late Fee Engine** | Automated accrual at tiered rates per hour post-deadline. Configurable per item category. |
| **Non-Return Workflow** | Grace period alert at T+1h. Deposit seized at T+24h. Account flagged. Admin alerted. |
| **Identity Verification** | Phone OTP + email mandatory. Government ID optional but surfaced. Biometric liveness for >INR 10K/day listings. |
| **Reputation System** | Trust score penalises disputes and non-returns. Users below 3.0 restricted from new bookings. |
| **Admin Controls** | Freeze accounts, override transactions, adjudicate disputes, generate audit reports. |
| **Payment Security** | PCI-DSS via Stripe/Razorpay. No raw card data on RentX. Tokenisation for saved cards. |
| **API Security** | JWT (RS256), HTTPS enforced, rate limiting, CORS policy, Helmet.js headers, input sanitisation. |
| **Data at Rest** | AWS S3 AES-256 encryption. MongoDB Atlas encryption at rest. ID documents in separate encrypted bucket. |
| **Fraud Detection** | AI duplicate listing detection. Velocity checks on payments. Manual review queue for flagged content. |

---

## 8. Technical Architecture

### 8.1 Technology Stack

| Layer | Technology | Rationale |
|---|---|---|
| Frontend | React 18 / Next.js 14 | SSR for SEO; fast initial load; excellent map/UI ecosystem |
| Backend | Node.js 20 + Express | Non-blocking I/O ideal for real-time availability and concurrent bookings |
| Database | MongoDB Atlas | Flexible schema; native geospatial indexing (`$near`, `$geoWithin`) |
| Cache / Queue | Redis + BullMQ | Session management, slot locking, rate limiting, background deposit jobs |
| File Storage | AWS S3 + CloudFront | Scalable; CDN for item images; encrypted bucket for ID documents |
| Payments | Stripe + Razorpay | PCI-DSS; Razorpay for UPI/INR; Stripe for international expansion |
| Maps | Mapbox / Google Maps | Geolocation search, radius filter, interactive discovery, address autocomplete |
| Search | MongoDB Atlas Search | Full-text search on listings; faceted filtering; geo-search via 2dsphere index |
| Auth | JWT (RS256) + bcrypt | Asymmetric JWT for microservice compatibility; bcrypt 12 rounds |
| Email / SMS | SendGrid + Twilio | Transactional emails; OTP delivery; booking notifications |

### 8.2 DevOps & Infrastructure

| Component | Solution |
|---|---|
| Cloud Platform | AWS: EC2 (App), S3 (Storage), CloudFront (CDN), Route 53 (DNS), SES (Email) |
| Containerisation | Docker — all services containerised for environment parity |
| CI/CD | GitHub Actions — automated test, lint, build, deploy on merge to main |
| Monitoring | Prometheus (metrics) + Grafana (dashboards + alerting) + Sentry (error tracking) |
| Scaling | Horizontal scaling via AWS Auto Scaling Groups; Redis cluster for session affinity |
| Environments | Dev / Staging / Production with feature flags (LaunchDarkly) |
| Backup | Daily automated MongoDB Atlas backup; S3 versioning enabled |

---

## 9. MongoDB Schema — Complete

> All schemas use Mongoose. Timestamps (`createdAt`, `updatedAt`) are auto-managed via `{ timestamps: true }` unless noted.

---

### 9.1 Users Collection

```javascript
const userSchema = new Schema({
  // ── Identity ──────────────────────────────────────────────────
  _id:             ObjectId,
  email:           { type: String, required, unique, lowercase, trim },
  phone:           { type: String, required, unique },        // E.164 format
  passwordHash:    { type: String, required },                // bcrypt 12 rounds
  username:        { type: String, required, unique, minlength: 3, maxlength: 30 },
  fullName:        { type: String, required, trim },

  // ── Profile ───────────────────────────────────────────────────
  avatar:          { type: String },                          // S3 URL
  bio:             { type: String, maxlength: 500 },
  city:            { type: String },
  state:           { type: String },

  // ── Verification ──────────────────────────────────────────────
  emailVerified:   { type: Boolean, default: false },
  phoneVerified:   { type: Boolean, default: false },
  idVerified:      { type: Boolean, default: false },
  idType:          { type: String, enum: ['aadhaar','pan','passport','driving_license'] },
  idDocumentUrl:   { type: String },                          // Encrypted S3 bucket
  idVerifiedAt:    { type: Date },

  // ── Trust Score ───────────────────────────────────────────────
  trustScore:      { type: Number, default: 5.0, min: 0, max: 10 },
  totalRentals:    { type: Number, default: 0 },
  totalListings:   { type: Number, default: 0 },
  disputesLost:    { type: Number, default: 0 },
  disputesWon:     { type: Number, default: 0 },
  responseRate:    { type: Number, default: 100 },            // percentage

  // ── Badges ────────────────────────────────────────────────────
  badges: [{ type: String,
    enum: ['verified_identity','top_lender','trusted_renter','new_member','superhost'] }],

  // ── Account Status ────────────────────────────────────────────
  status: { type: String,
    enum: ['active','suspended','banned','pending_verification'], default: 'active' },
  suspensionReason: { type: String },
  suspendedUntil:  { type: Date },

  // ── Preferences ───────────────────────────────────────────────
  notificationPrefs: {
    email: { type: Boolean, default: true },
    sms:   { type: Boolean, default: true },
    push:  { type: Boolean, default: true },
  },

  // ── Payment ───────────────────────────────────────────────────
  stripeCustomerId:   { type: String },
  razorpayCustomerId: { type: String },

  lastLoginAt:     { type: Date },
  createdAt:       { type: Date, default: Date.now },
  updatedAt:       { type: Date },
}, { timestamps: true });
```

**Indexes**

```javascript
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ phone: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true });
userSchema.index({ trustScore: -1, status: 1 });  // high-trust active users
userSchema.index({ createdAt: -1 });              // admin pagination
```

| Field | Type | Required | Description |
|---|---|---|---|
| `email` | String | ✓ | Unique, lowercase. Used for login and notifications. |
| `phone` | String | ✓ | Unique, E.164. Required for OTP verification. |
| `passwordHash` | String | ✓ | bcrypt (12 rounds). Never exposed in responses. |
| `trustScore` | Number | — | 0–10. Weighted: reviews 40%, completion 30%, disputes 30%. |
| `idVerified` | Boolean | — | True after government ID flow completes. |
| `status` | Enum | — | `active` \| `suspended` \| `banned` \| `pending_verification` |
| `badges` | [String] | — | Array of earned badge identifiers. |
| `stripeCustomerId` | String | — | Set on first payment. Used for saved cards. |

---

### 9.2 Listings Collection

```javascript
const listingSchema = new Schema({
  // ── Core Info ─────────────────────────────────────────────────
  _id:             ObjectId,
  ownerId:         { type: ObjectId, ref: 'User', required },
  title:           { type: String, required, minlength: 10, maxlength: 100 },
  description:     { type: String, required, minlength: 30, maxlength: 2000 },
  category:        { type: String, required,
                     enum: ['cameras','electronics','tools','sports','vehicles',
                            'furniture','clothing','musical_instruments','other'] },
  subcategory:     { type: String },
  condition:       { type: String, enum: ['new','like_new','good','fair'], required },

  // ── Pricing ───────────────────────────────────────────────────
  pricePerDay:     { type: Number, required, min: 1 },        // INR
  pricePerWeek:    { type: Number },                          // optional discount
  securityDeposit: { type: Number, required, min: 0 },        // INR, held in escrow
  lateFeePerHour:  { type: Number, default: 0 },              // INR/hour after deadline

  // ── Booking Settings ──────────────────────────────────────────
  bookingMode:     { type: String, enum: ['instant','request'], default: 'instant' },
  minRentalDays:   { type: Number, default: 1 },
  maxRentalDays:   { type: Number, default: 30 },
  cancellationPolicy: { type: String,
                     enum: ['flexible','moderate','strict'], default: 'moderate' },

  // ── Media ─────────────────────────────────────────────────────
  images: [{ url: String, isPrimary: Boolean, uploadedAt: Date }], // S3 URLs
  videoUrl:        { type: String },

  // ── Location (GeoJSON Point) ──────────────────────────────────
  location: {
    type:        { type: String, enum: ['Point'], default: 'Point' },
    coordinates: [Number],                                    // [longitude, latitude]
    address:     { type: String },
    city:        { type: String, required },
    state:       { type: String, required },
    pincode:     { type: String },
  },

  // ── Availability ──────────────────────────────────────────────
  blockedDates:    [{ start: Date, end: Date }],
  availableFrom:   { type: Date },
  availableTo:     { type: Date },

  // ── Status & Moderation ───────────────────────────────────────
  status: { type: String,
    enum: ['active','inactive','under_review','rejected','deleted'],
    default: 'under_review' },
  moderationNote:  { type: String },
  isFeatured:      { type: Boolean, default: false },

  // ── Aggregate Stats ───────────────────────────────────────────
  totalBookings:   { type: Number, default: 0 },
  avgRating:       { type: Number, default: 0 },
  totalReviews:    { type: Number, default: 0 },
  viewCount:       { type: Number, default: 0 },
  favouriteCount:  { type: Number, default: 0 },

  createdAt:       { type: Date, default: Date.now },
  updatedAt:       { type: Date },
}, { timestamps: true });
```

**Indexes**

```javascript
listingSchema.index({ location: '2dsphere' });                       // REQUIRED — geo queries
listingSchema.index({ ownerId: 1, status: 1 });                      // user's listings
listingSchema.index({ category: 1, status: 1, pricePerDay: 1 });     // browse + price filter
listingSchema.index({ status: 1, isFeatured: 1 });                   // featured listings
listingSchema.index({ title: 'text', description: 'text' });         // full-text search
listingSchema.index({ createdAt: -1 });                              // latest feed
```

| Field | Type | Required | Description |
|---|---|---|---|
| `location` | GeoJSON Point | ✓ | `{ type: 'Point', coordinates: [lng, lat] }`. Required for geo-search. |
| `pricePerDay` | Number | ✓ | Daily rental price in INR. Must be ≥ 1. |
| `securityDeposit` | Number | ✓ | Held in escrow. Set by owner. |
| `lateFeePerHour` | Number | — | Accrued by background job after return deadline. |
| `bookingMode` | Enum | — | `instant` = auto-confirm. `request` = owner approves within 48h. |
| `status` | Enum | — | Defaults to `under_review`. Goes `active` after moderation. |
| `images` | [Object] | ✓ | Min 1, max 10. Each: S3 `url`, `isPrimary`, `uploadedAt`. |

---

### 9.3 Bookings Collection

```javascript
const bookingSchema = new Schema({
  // ── Parties ───────────────────────────────────────────────────
  _id:              ObjectId,
  renterId:         { type: ObjectId, ref: 'User', required },
  lenderId:         { type: ObjectId, ref: 'User', required },
  listingId:        { type: ObjectId, ref: 'Listing', required },

  // ── Rental Period ─────────────────────────────────────────────
  startDate:        { type: Date, required },
  endDate:          { type: Date, required },
  totalDays:        { type: Number, required },

  // ── Pricing Snapshot (immutable after confirmation) ───────────
  pricePerDay:      { type: Number, required },
  rentalFee:        { type: Number, required },        // pricePerDay × totalDays
  platformFee:      { type: Number, required },        // 8–12% commission
  securityDeposit:  { type: Number, required },
  totalAmountPaid:  { type: Number, required },        // rentalFee + deposit + platformFee
  lateFeeAccrued:   { type: Number, default: 0 },
  lateFeePerHour:   { type: Number, default: 0 },

  // ── Booking Status ────────────────────────────────────────────
  bookingStatus: { type: String, required,
    enum: ['pending_payment','pending_approval','confirmed',
           'active','completed','cancelled','disputed'],
    default: 'pending_payment' },

  // ── Deposit State Machine ─────────────────────────────────────
  depositStatus: { type: String,
    enum: ['held','released','forfeited','admin_decision'], default: 'held' },
  returnStatus: { type: String,
    enum: ['pending','returned','not_returned','disputed'], default: 'pending' },

  // ── Critical Deadlines ────────────────────────────────────────
  returnDeadline:   { type: Date, required },          // endDate + 2h grace
  disputeDeadline:  { type: Date },                    // returnDeadline + 48h

  // ── Payment References ────────────────────────────────────────
  paymentIntentId:     { type: String },               // Stripe PaymentIntent ID
  paymentOrderId:      { type: String },               // Razorpay Order ID
  paymentMethod:       { type: String, enum: ['stripe','razorpay'] },
  paymentCapturedAt:   { type: Date },
  rentalFeeReleasedAt: { type: Date },
  depositRefundedAt:   { type: Date },
  depositForfeitedAt:  { type: Date },

  // ── Handover Proof ────────────────────────────────────────────
  pickupProof: {
    photos:      [String],                             // S3 URLs
    confirmedAt: Date,
    confirmedBy: ObjectId,
  },
  returnProof: {
    photos:      [String],
    confirmedAt: Date,
    confirmedBy: ObjectId,
  },

  // ── Dispute ───────────────────────────────────────────────────
  disputeRaisedBy:  { type: ObjectId, ref: 'User' },
  disputeRaisedAt:  { type: Date },
  adminDecision:    { type: String,
    enum: ['refund_renter','pay_lender','split','pending'] },
  adminDecisionAt:  { type: Date },
  adminDecisionBy:  { type: ObjectId, ref: 'Admin' },
  adminNotes:       { type: String },
  splitAmount:      { type: Number },                  // if adminDecision = 'split'

  // ── Cancellation ──────────────────────────────────────────────
  cancelledBy:        { type: ObjectId, ref: 'User' },
  cancelledAt:        { type: Date },
  cancellationReason: { type: String },
  refundAmount:       { type: Number },

  createdAt:          { type: Date, default: Date.now },
  updatedAt:          { type: Date },
}, { timestamps: true });
```

**Status Flow**

```
pending_payment ──► pending_approval ──► confirmed ──► active ──► completed
                                     └──► cancelled
                                                   └──► disputed
```

**Indexes**

```javascript
bookingSchema.index({ renterId: 1, bookingStatus: 1 });           // renter history
bookingSchema.index({ lenderId: 1, bookingStatus: 1 });           // lender dashboard
bookingSchema.index({ listingId: 1, startDate: 1, endDate: 1 });  // conflict detection
bookingSchema.index({ depositStatus: 1, disputeDeadline: 1 });    // auto-forfeit job
bookingSchema.index({ returnDeadline: 1, returnStatus: 1 });      // late fee job
bookingSchema.index({ createdAt: -1 });                           // admin + analytics
```

| Field | Type | Required | Description |
|---|---|---|---|
| `bookingStatus` | Enum | ✓ | Full lifecycle from `pending_payment` to `completed` \| `cancelled` \| `disputed` |
| `depositStatus` | Enum | ✓ | `held` → `released` \| `forfeited` \| `admin_decision` |
| `returnStatus` | Enum | ✓ | `pending` → `returned` \| `not_returned` \| `disputed` |
| `returnDeadline` | Date | ✓ | `endDate + 2h`. After this, late fee accrual begins. |
| `disputeDeadline` | Date | — | Set when `returnStatus = not_returned`. Auto-forfeit after expiry. |
| `pricePerDay` | Number | ✓ | **Snapshot** at booking time. Immutable after confirmation. |
| `paymentIntentId` | String | — | Stripe PaymentIntent. Used to capture / refund deposit. |
| `splitAmount` | Number | — | Populated only when `adminDecision = 'split'`. |

---

### 9.4 Reviews Collection

```javascript
const reviewSchema = new Schema({
  _id:          ObjectId,
  bookingId:    { type: ObjectId, ref: 'Booking', required },
  listingId:    { type: ObjectId, ref: 'Listing', required },
  reviewerId:   { type: ObjectId, ref: 'User', required },    // who wrote
  revieweeId:   { type: ObjectId, ref: 'User', required },    // who is reviewed
  role:         { type: String,
    enum: ['renter_reviews_lender','lender_reviews_renter'], required },

  // Ratings (1–5 each)
  overallRating:       { type: Number, required, min: 1, max: 5 },
  communicationRating: { type: Number, min: 1, max: 5 },
  accuracyRating:      { type: Number, min: 1, max: 5 },  // item as described
  conditionRating:     { type: Number, min: 1, max: 5 },  // item condition on return
  valueRating:         { type: Number, min: 1, max: 5 },

  reviewText:   { type: String, maxlength: 1000 },
  isPublic:     { type: Boolean, default: true },
  status:       { type: String,
    enum: ['pending','approved','rejected','flagged'], default: 'approved' },
  flagReason:   { type: String },

  createdAt:    { type: Date, default: Date.now },
}, { timestamps: false });
```

**Indexes**

```javascript
reviewSchema.index({ revieweeId: 1, isPublic: 1, status: 1 });    // user profile
reviewSchema.index({ listingId: 1, overallRating: -1 });           // listing avg rating
reviewSchema.index({ bookingId: 1, role: 1 }, { unique: true });   // one review per role
```

---

### 9.5 Disputes Collection

```javascript
const disputeSchema = new Schema({
  _id:            ObjectId,
  bookingId:      { type: ObjectId, ref: 'Booking', required, unique },
  raisedBy:       { type: ObjectId, ref: 'User', required },
  raisedAgainst:  { type: ObjectId, ref: 'User', required },
  reason:         { type: String, required,
    enum: ['item_not_returned','item_damaged','item_not_as_described',
           'renter_refused_return','other'] },
  description:    { type: String, required, maxlength: 2000 },

  // Evidence
  renterEvidence: { photos: [String], description: String, submittedAt: Date },
  lenderEvidence: { photos: [String], description: String, submittedAt: Date },

  // Timeline
  mutualResolutionDeadline: { type: Date },   // 72h after raise
  adminEscalatedAt:         { type: Date },
  resolutionDeadline:       { type: Date },   // 5 business days SLA

  status: { type: String,
    enum: ['open','mutual_pending','admin_review','resolved','appealed'],
    default: 'open' },

  // Resolution
  resolution: { type: String,
    enum: ['refund_renter','pay_lender','split','dismissed'] },
  splitPercentRenter: { type: Number },       // 0–100
  resolutionNotes:    { type: String },
  resolvedBy:         { type: ObjectId, ref: 'Admin' },
  resolvedAt:         { type: Date },

  // Appeal
  appealedBy:       { type: ObjectId, ref: 'User' },
  appealedAt:       { type: Date },
  appealReason:     { type: String },
  appealResolvedAt: { type: Date },

  createdAt:        { type: Date, default: Date.now },
}, { timestamps: true });
```

**Indexes**

```javascript
disputeSchema.index({ bookingId: 1 }, { unique: true });    // one dispute per booking
disputeSchema.index({ status: 1, adminEscalatedAt: 1 });    // admin review queue
disputeSchema.index({ raisedBy: 1, status: 1 });            // user's dispute history
```

---

### 9.6 Payments Collection

> Records are **immutable** once created — intentionally no `updatedAt`. Every financial event gets its own document.

```javascript
const paymentSchema = new Schema({
  _id:          ObjectId,
  bookingId:    { type: ObjectId, ref: 'Booking', required },
  userId:       { type: ObjectId, ref: 'User', required },   // who paid / received

  type: { type: String, required,
    enum: [
      'booking_charge',       // renter pays upfront
      'deposit_hold',         // deposit escrow hold
      'rental_fee_release',   // fee released to lender
      'deposit_refund',       // deposit returned to renter
      'deposit_forfeit',      // deposit to lender on non-return
      'late_fee_charge',      // late fee deducted
      'cancellation_refund',  // on cancellation
      'dispute_resolution',   // admin-decided payment
      'platform_fee',         // commission
    ]},

  amount:        { type: Number, required },  // INR paise (avoids float errors)
  currency:      { type: String, default: 'INR' },
  platformFee:   { type: Number, default: 0 },

  gateway:       { type: String, enum: ['stripe','razorpay'] },
  gatewayTxnId:  { type: String, unique: true, sparse: true }, // webhook dedup
  gatewayStatus: { type: String },

  status: { type: String,
    enum: ['pending','processing','succeeded','failed','refunded'],
    default: 'pending' },
  failureReason: { type: String },

  initiatedBy:   { type: String, enum: ['system','admin','user'] },
  metadata:      { type: Map, of: String },  // audit KV store

  createdAt:     { type: Date, default: Date.now },
  processedAt:   { type: Date },
}, { timestamps: false });
```

**Indexes**

```javascript
paymentSchema.index({ bookingId: 1, type: 1 });
paymentSchema.index({ gatewayTxnId: 1 }, { unique: true, sparse: true }); // webhook dedup
paymentSchema.index({ userId: 1, status: 1 });
paymentSchema.index({ createdAt: -1 });
```

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | Enum | ✓ | Financial event discriminator. Drives gateway action. |
| `amount` | Number | ✓ | In paise (smallest INR unit). Avoids floating-point errors. |
| `gatewayTxnId` | String | — | Sparse unique. Null until gateway confirms. Prevents duplicate processing. |
| `initiatedBy` | Enum | — | `system` (background job) \| `admin` (manual) \| `user` (explicit) |

---

### 9.7 Notifications Collection

```javascript
const notificationSchema = new Schema({
  _id:    ObjectId,
  userId: { type: ObjectId, ref: 'User', required },

  type: { type: String, required,
    enum: ['booking_confirmed','booking_request','booking_cancelled',
           'rental_started','return_reminder','return_overdue',
           'deposit_released','deposit_forfeited','late_fee_charged',
           'dispute_raised','dispute_resolved','dispute_evidence_needed',
           'review_received','listing_approved','listing_rejected',
           'account_suspended','new_message','promo'] },
  title:     { type: String, required },
  body:      { type: String, required },
  imageUrl:  { type: String },

  refType:   { type: String, enum: ['booking','listing','dispute','review','user'] },
  refId:     { type: ObjectId },       // polymorphic reference
  actionUrl: { type: String },         // deep link

  channels:     [{ type: String, enum: ['in_app','email','sms','push'] }],
  sentChannels: [{ channel: String, sentAt: Date, status: String }],

  isRead:    { type: Boolean, default: false },
  readAt:    { type: Date },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date },           // TTL — auto-delete old notifications
}, { timestamps: false });
```

**Indexes**

```javascript
notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL: 90 days
notificationSchema.index({ type: 1, userId: 1 });
```

---

### 9.8 Messages Collection (Booking Chat)

```javascript
const messageSchema = new Schema({
  _id:         ObjectId,
  bookingId:   { type: ObjectId, ref: 'Booking', required },
  senderId:    { type: ObjectId, ref: 'User', required },
  recipientId: { type: ObjectId, ref: 'User', required },

  messageType: { type: String, enum: ['text','image','system'], default: 'text' },
  content:     { type: String, required, maxlength: 2000 },
  mediaUrls:   [String],               // S3 URLs for image messages

  isRead:      { type: Boolean, default: false },
  readAt:      { type: Date },
  isDeleted:   { type: Boolean, default: false },

  createdAt:   { type: Date, default: Date.now },
}, { timestamps: false });
```

**Indexes**

```javascript
messageSchema.index({ bookingId: 1, createdAt: 1 }); // chronological thread
messageSchema.index({ recipientId: 1, isRead: 1 });  // unread badge count
```

---

### 9.9 AdminUsers Collection

```javascript
const adminSchema = new Schema({
  _id:          ObjectId,
  email:        { type: String, required, unique },
  passwordHash: { type: String, required },
  fullName:     { type: String, required },
  role:         { type: String, enum: ['super_admin','admin','support'], required },
  permissions:  [{ type: String,
    enum: ['view_disputes','resolve_disputes','view_users','suspend_users',
           'manage_listings','view_payments','process_refunds','generate_reports'] }],
  isActive:     { type: Boolean, default: true },
  lastLoginAt:  { type: Date },
  createdAt:    { type: Date, default: Date.now },
}, { timestamps: true });
```

---

## 10. Collection Relationships

| Relationship | Query Pattern |
|---|---|
| User → Listings | One user → many listings. `{ ownerId: userId, status: 'active' }` |
| User → Bookings | Users appear as `renterId` or `lenderId`. Two separate indexes per role. |
| Listing → Bookings | One listing → many bookings. Conflict detection: find bookings with overlapping dates. |
| Booking → Payments | One booking → multiple payment events (deposit hold, fee release, refund, etc.). |
| Booking → Dispute | **One-to-one.** `bookingId` is unique in disputes collection. |
| Booking → Reviews | Up to two reviews per booking (one per direction: renter ↔ lender). |
| Booking → Messages | One-to-many. Messages scoped to `bookingId` for dispute evidence chain. |
| Booking → Notifications | Notifications reference `bookingId` (`refType: 'booking'`) for deep-linking. |

---

## 11. REST API Endpoints

### Authentication

| Endpoint | Description |
|---|---|
| `POST /api/auth/register` | Register new user |
| `POST /api/auth/login` | Login — returns JWT access token + refresh token |
| `POST /api/auth/refresh` | Refresh access token |
| `POST /api/auth/logout` | Invalidate refresh token |
| `POST /api/auth/send-otp` | Send phone OTP |
| `POST /api/auth/verify-otp` | Verify OTP — sets `phoneVerified: true` |
| `POST /api/auth/forgot-password` | Initiate password reset |
| `POST /api/auth/reset-password` | Reset password with token |

### Users

| Endpoint | Description |
|---|---|
| `GET  /api/users/me` | Get current user profile |
| `PUT  /api/users/me` | Update profile |
| `GET  /api/users/:userId` | Get public profile + reviews |
| `POST /api/users/me/verify-id` | Submit government ID for verification |
| `GET  /api/users/me/bookings` | Booking history |
| `GET  /api/users/me/listings` | User's listings |

### Listings

| Endpoint | Description |
|---|---|
| `GET  /api/listings` | Search (`lat`, `lng`, `radius`, `category`, `price`, `dates`) |
| `POST /api/listings` | Create listing (enters `under_review`) |
| `GET  /api/listings/:id` | Get listing + availability calendar |
| `PUT  /api/listings/:id` | Update listing (owner only) |
| `DELETE /api/listings/:id` | Soft-delete (owner only) |
| `POST /api/listings/:id/favourite` | Toggle favourite |
| `GET  /api/listings/:id/availability` | Availability for date range |

### Bookings

| Endpoint | Description |
|---|---|
| `POST /api/bookings` | Create booking request |
| `GET  /api/bookings/:id` | Get booking details |
| `POST /api/bookings/:id/approve` | Lender approves request |
| `POST /api/bookings/:id/reject` | Lender rejects request |
| `POST /api/bookings/:id/cancel` | Cancel booking |
| `POST /api/bookings/:id/confirm-pickup` | Lender confirms handover |
| `POST /api/bookings/:id/confirm-return` | Lender confirms return |
| `POST /api/bookings/:id/report-not-returned` | Lender reports non-return — starts dispute window |

### Payments, Disputes & Reviews

| Endpoint | Description |
|---|---|
| `POST /api/payments/webhook/stripe` | Stripe webhook handler |
| `POST /api/payments/webhook/razorpay` | Razorpay webhook handler |
| `POST /api/disputes` | Raise dispute (within dispute window) |
| `GET  /api/disputes/:id` | Get dispute details |
| `POST /api/disputes/:id/evidence` | Submit evidence |
| `POST /api/reviews` | Submit post-rental review |
| `GET  /api/reviews/listing/:listingId` | Reviews for a listing |
| `GET  /api/reviews/user/:userId` | Reviews for a user |

---

## 12. Core User Flows

### 12.1 Lender: List an Item

1. Sign up → verify phone via OTP → complete profile
2. Navigate to "List an Item" → select category and subcategory
3. Upload 1–10 photos → write title, description, set condition
4. Set daily price, security deposit, late fee per hour
5. Choose booking mode (instant / request-to-book) and cancellation policy
6. Set availability calendar (block specific date ranges)
7. Submit → `status: under_review` → admin approves → listing goes live

### 12.2 Renter: Book an Item

1. Search by location on map or browse category grid
2. Filter by price, dates, distance, trust score
3. Open listing: photos, description, lender profile, reviews, calendar
4. Select rental dates → review full cost breakdown
5. Pay via Stripe / Razorpay — deposit held in escrow
6. `bookingStatus → confirmed` (instant) or `pending_approval` (request-to-book)
7. Receive confirmation with lender contact details
8. Pick up item → confirm pickup with photo proof
9. Return item by deadline → lender confirms return
10. Deposit refunded; review prompt sent to both parties

### 12.3 Deposit & Return Flow

1. Booking: deposit held via Stripe PaymentIntent authorisation
2. Return: lender marks "Returned" → optional proof → deposit release initiated
3. If not returned by deadline: late fee accrual begins (background job, hourly)
4. At `returnDeadline + 2h`: "Return Overdue" notification sent
5. Lender marks "Not Returned" → `disputeDeadline` set to +48h
6. Renter can raise dispute within 48h → both submit evidence → admin reviews (5-day SLA)
7. If no dispute within 48h: `depositStatus → forfeited` → deposit to lender
8. Admin decision triggers immediate payment action

---

## 13. Edge Cases & Risk Handling

| Scenario | Mitigation |
|---|---|
| **Double Booking Race** | Redis atomic lock on date slot during checkout. 10-min hold. Released if payment fails. |
| **Payment Failure** | Booking not confirmed until payment captured. Auto-retry once. Slot released after 10min. |
| **Lender Cancellation** | Full refund + deposit released. 3+ cancellations → listing suspension + admin review. |
| **Renter No-Show** | Partial rental fee kept per cancellation policy. Lender reports after grace period. |
| **Item Damaged on Return** | Lender raises dispute within 24h with photo evidence. Funds in escrow pending admin. |
| **Fraudulent Listing** | AI duplicate detection at submission. Manual review queue. User report system. |
| **Identity Fraud** | Phone OTP + email mandatory. ID + biometric liveness for >INR 10K/day listings. |
| **Unresponsive Lender** | Auto-cancel with full refund if no response within 48h (request-to-book). |
| **Platform Fee Dispute** | Non-refundable except fraudulent listing. Clearly disclosed at checkout. |
| **Timezone Issues** | All deadlines stored in UTC. Frontend converts to user's local timezone. |

---

## 14. Phased Roadmap

| Phase | Timeline | Scope |
|---|---|---|
| **Phase 1 — MVP** | Months 1–3 | User auth + OTP · Item listing · Geolocation search · Instant booking · Razorpay + deposit escrow · Trust ratings · Admin panel v1 |
| **Phase 2 — Growth** | Months 4–6 | Dispute resolution · Late fee engine · Non-return workflow · ID verification · Request-to-book · Push notifications · Booking chat · Admin panel v2 |
| **Phase 3 — Scale** | Months 7–9 | Native mobile apps (React Native) · Insurance API · AI fraud detection · Category expansion · Stripe international |
| **Phase 4 — Expansion** | Months 10–12 | Multi-city rollout · B2B rental accounts · Lender subscription tiers · Referral programme · Advanced analytics |

---

## 15. Open Questions & Assumptions

### Open Questions

- Should security deposit be a fixed platform-set percentage or fully lender-configurable?
- What is the minimum viable verification for MVP — phone only, or mandatory ID from day one?
- Should RentX offer item insurance as a paid add-on or self-insure high-value listings?
- How should the platform handle cross-city rentals where physical handover is impractical?
- Is a native mobile app required for launch or can a PWA suffice in Phase 1?
- What commission percentage (8–12%) maximises retention without deterring lenders?

### Assumptions

- India (urban metros: Mumbai, Bengaluru, Delhi, Pune) is the primary launch market; INR is the default currency
- Razorpay for Phase 1 INR/UPI payments; Stripe added in Phase 3 for international expansion
- Lenders are responsible for item condition at pickup; photo evidence mandatory for all handovers
- Platform holds no physical inventory — purely peer-to-peer
- MongoDB Atlas M10+ tier for production (required for geo-indexes and Atlas Search)
- Redis used for both caching and as BullMQ backing store for background jobs

---

*RentX — Product Requirements Document v2.0 · March 2026 · CONFIDENTIAL*
