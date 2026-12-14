# PROJECT MASTER PROMPT

## Design and Development of "Khanenama" --- A Complete Persian Real Estate Platform

You are acting as a senior software architect, product engineer, UI/UX
engineer, full-stack developer, database architect, and application
security engineer.

Your task is to design and implement a complete, production-oriented
real estate platform called **Khanenama (خانه‌نما)**.

This is not a static website, a UI prototype, or a frontend-only
project.

The final product must be a fully functional web application with: - A
real backend. - A real persistent database. - Secure authentication and
authorization. - Fully functional user dashboards. - Property listing
and management. - Real estate agent profiles. - Property price
evaluation and moderation. - Appointment scheduling. - Market
analytics. - A mobile-installable Progressive Web App (PWA).

You must work in clearly defined phases. Do not attempt to build the
entire system in one unstructured implementation.

------------------------------------------------------------------------

# 1. PROJECT IDENTITY AND CORE OBJECTIVE

**Product name:** Khanenama (خانه‌نما)

**Product type:** Persian real estate marketplace and property
intelligence platform.

**Primary language:** Persian (Farsi).

**Primary audience:** Persian-speaking users, initially targeting the
Iranian real estate market.

Khanenama connects: 1. Property buyers. 2. Property renters. 3. Property
owners. 4. Real estate agents and agencies. 5. Platform moderators and
administrators.

The platform should help users discover properties, compare listings,
evaluate asking prices, find trustworthy agents, schedule property
visits, and understand local real estate market trends.

The platform must have its own identity and must not look like a generic
clone of existing real estate websites.

Its most important differentiators are: - Property price fairness
evaluation. - Human moderation and verification. - Agent reputation and
reviews. - Historical market price analytics. - Integrated property
viewing appointments.

------------------------------------------------------------------------

# 2. TECHNOLOGY STACK AUTONOMY

Do NOT prescribe or assume any specific technology stack.

You must independently select the most appropriate technologies,
frameworks, libraries, database, ORM, authentication solution, and
deployment architecture.

Evaluate the requirements and select a stack based on: - Security. -
Maintainability. - Scalability. - Development efficiency. -
Performance. - Long-term extensibility. - Persian language and RTL
support. - Compatibility with Vercel deployment.

The final application is intended to be deployed on **Vercel**.

Therefore: - Select an architecture compatible with Vercel. - Consider
serverless execution constraints. - Do not rely on persistent local
filesystem storage. - Use appropriate external persistent storage for
uploaded images and documents. - Use a production-ready managed
database. - Ensure database connection management is compatible with the
deployment environment. - Avoid background processes that cannot run
reliably in the selected deployment architecture. - Use appropriate
background job services if asynchronous tasks are required.

You may choose a modular monolith or another architecture if justified.

Before implementation, explain your architectural decisions and why they
are appropriate.

Do not introduce unnecessary microservices.

------------------------------------------------------------------------

# 3. CONFIRMED PRODUCT DECISIONS AND PROJECT CONSTRAINTS

The following decisions have been explicitly confirmed by the product
owner. Treat them as fixed project requirements unless the product owner
explicitly approves a change.

## 3.1 Target Market: Iran

Khanenama is initially designed exclusively for the Iranian real estate
market.

Requirements: - Support Iranian cities, provinces, neighborhoods, and
postal addresses. - Use Iranian Toman as the primary currency displayed
throughout the application. - Support Iranian mobile phone number
formats. - Use Jalali dates and Persian numerals throughout the UI. -
Design property categories, transaction types, and pricing fields
according to Iranian real estate practices. - Support Iranian real
estate rental conventions, including full deposit (رهن کامل), deposit
plus monthly rent (رهن و اجاره), and property sales. - Design the data
model to allow future international expansion without requiring a
complete architectural rewrite.

## 3.2 Authentication: Mock SMS Provider

The initial version must use a mock SMS provider.

Requirements: - Implement the complete OTP authentication workflow. -
Display the generated OTP only in the development environment for
testing. - Never expose OTP codes in production. - Keep the SMS provider
architecture modular and replaceable. - Make future integration with
Iranian SMS gateway providers possible without redesigning
authentication.

## 3.3 Image and File Storage: External Cloud Storage

Property images and uploaded files must be stored in external persistent
cloud storage.

Requirements: - Do not use the Vercel deployment filesystem as permanent
storage. - Select a secure, Vercel-compatible external storage
provider. - Store file metadata and storage references in the
application database. - Implement secure upload validation. - Optimize
property images for different screen sizes. - Support image compression
and appropriate formats. - Use secure access policies for private
documents. - Ensure that uploaded files remain available across
deployments.

Choose the provider based on security, reliability, cost, scalability,
and compatibility with the selected architecture.

## 3.4 Maps and Geolocation: Required

Map integration is a mandatory feature, not a future enhancement.

Requirements: - Display property locations on interactive maps. - Allow
users to view approximate or authorized exact property locations. -
Allow property owners and agents to provide property coordinates. -
Support map-based property discovery. - Support location-based property
filtering. - Display relevant neighborhoods and location information. -
Use an appropriate map provider compatible with the Iranian market. -
Keep the map provider integration modular so it can be replaced if
necessary.

Consider local map providers and their availability, API capabilities,
pricing, and deployment requirements.

Never expose private property addresses or precise coordinates without
authorization.

## 3.5 Separate Administrator and Moderator Roles

The platform must have two distinct administrative roles with separate
responsibilities and permissions.

### Administrator (مدیر کل)

The administrator has system-wide management capabilities.

Responsibilities: - Manage users and roles. - Manage moderators. -
Manage agents and agencies. - Configure system settings. - Manage
platform content. - Access platform-wide analytics. - Review audit
logs. - Manage permissions and operational policies.

### Moderator (ناظر)

The moderator is responsible for reviewing and validating platform
content.

Responsibilities: - Review submitted property listings. - Evaluate
property price requests. - Review suspicious listings. - Verify agent
information within assigned permissions. - Moderate user reviews. -
Handle reported content. - Approve, reject, or request additional
information. - Record evaluation explanations and decisions.

### Mandatory Separation of Duties

-   Administrator and Moderator must be separate roles.
-   Their permissions must be enforced on the backend.
-   Each role must have an appropriate dashboard.
-   Moderators must not automatically receive administrator privileges.
-   Sensitive administrative actions must be recorded in
    tamper-resistant audit logs where technically feasible.
-   Implement least-privilege access.
-   Support multiple moderators and administrators.

Design the database, API authorization policies, and dashboard
navigation around this separation of responsibilities.

------------------------------------------------------------------------

# 4. LANGUAGE, RTL, AND PERSIAN LOCALIZATION

Persian localization is a fundamental requirement, not an optional
translation layer.

The entire user-facing application must be in natural, professional
Persian.

This includes: - Navigation. - Buttons. - Forms. - Validation
messages. - Notifications. - Error messages. - Dashboard labels. -
Reports. - Charts. - Authentication screens. - Emails and SMS
templates. - Empty states. - Loading states. - Administrative
interfaces.

## RTL Requirements

-   The entire application must use proper right-to-left layout.
-   Use appropriate RTL-aware layout techniques.
-   Text alignment, icons, navigation, breadcrumbs, tables, and forms
    must follow RTL conventions.
-   Mixed Persian and English text must render correctly.
-   Avoid broken bidirectional text rendering.

## Persian Numbers

ALL visible numbers must use Persian digits.

Examples: - 123456 → ۱۲۳۴۵۶ - 4.8 → ۴٫۸ - 2026 → ۲۰۲۶

This applies to: - Property prices. - Phone numbers. - Statistics. -
Ratings. - Pagination. - Charts. - Dates. - Time. - Notifications. -
Forms. - Dashboard metrics. - Validation messages.

Do not change the underlying database representation of numbers. Store
numeric data in proper machine-readable formats and localize only the
presentation layer.

Implement a centralized Persian number-formatting utility.

## Persian Calendar

All user-facing dates and calendars must use the Jalali (Shamsi)
calendar.

Requirements: - Jalali date picker. - Jalali date formatting. - Persian
weekday names. - Persian month names. - Persian date ranges. - Jalali
appointment scheduling. - Correct timezone handling.

Store dates internally in an appropriate standardized format, preferably
UTC timestamps where appropriate, and convert them to Jalali for
display.

Do not mix Gregorian and Jalali dates in the user interface.

## Typography

Use a high-quality Persian font with appropriate weights.

Typography must be readable, consistent, and visually polished.

------------------------------------------------------------------------

# 5. DESIGN SYSTEM AND REFERENCE IMAGES

I will provide screenshots and images of the previously designed
Khanenama UI.

These images are the PRIMARY visual references.

You must study all attached references carefully before implementing the
frontend.

**Reproduce the visual design as closely as possible.**

Do not redesign the interface based on your own preferences.

Do not replace the reference design with a generic dashboard or
template.

Preserve: - Layout structure. - Visual hierarchy. - Navigation
placement. - Card arrangements. - Image proportions. - Spacing. - Border
radii. - Shadows. - Color palette. - Typography hierarchy. - Buttons. -
Filters. - Sidebar structure. - Desktop composition.

## Visual Identity

The overall design direction: - Elegant. - Premium. - Trustworthy. -
Modern. - Warm. - Minimal but information-rich.

Primary color direction: - Warm cream. - Ivory. - Beige. - Light sand. -
Dark chocolate brown. - Warm medium brown.

Avoid: - Cold blue color schemes. - Generic purple gradients. -
Excessively bright colors. - Unnecessary visual clutter. - Oversized
empty areas. - Inconsistent card designs.

Use the attached references as the source of truth.

If a screenshot is incomplete or a particular page has no reference,
maintain the same design language and component system.

## Responsive Design

The application must be fully responsive.

Implement and test: - Desktop and laptop. - Tablet. - Mobile.

Desktop layouts should preserve the composition of the provided
references.

Mobile layouts must be thoughtfully adapted rather than simply shrinking
desktop components.

All components must remain usable on small screens.

------------------------------------------------------------------------

# 6. PWA REQUIREMENTS

The application must support installation as a Progressive Web App.

Users should be able to install Khanenama on supported mobile devices.

Implement: - Web App Manifest. - Application icons. - Appropriate theme
colors. - Installability. - Standalone display mode. - Appropriate
service worker functionality. - Offline fallback page. - Safe caching
strategies.

Do not cache sensitive user information, private API responses,
authentication tokens, or personal data inappropriately.

The PWA must provide a good mobile experience.

Explain any platform-specific installation limitations.

------------------------------------------------------------------------

# 7. USER ROLES AND PERMISSIONS

Implement role-based access control (RBAC).

The platform must support the following roles:

## A. Guest

-   Browse public property listings.
-   Search properties.
-   View public agent profiles.
-   View market analytics.
-   View public property information.

Authentication is required for protected actions.

## B. Registered User

-   Manage personal profile.
-   Save favorite properties.
-   Compare properties.
-   Submit price evaluation requests.
-   Schedule property visits.
-   Manage appointment requests.
-   Submit reviews where eligible.
-   View personal activity history.

## C. Property Owner

-   Register properties.
-   Manage owned listings.
-   Edit and update property information.
-   View appointment requests.
-   Respond to appointment requests.

## D. Real Estate Agent

-   Manage professional profile.
-   Manage agency information.
-   Submit property listings.
-   Edit and manage listings.
-   Manage appointment availability.
-   Accept or reject appointment requests.
-   View customer reviews.
-   Access professional analytics.

## E. Moderator

-   Review new property listings.
-   Review suspicious property prices.
-   Evaluate submitted external listing URLs.
-   Approve, reject, or request additional information.
-   Moderate reported content.
-   Review agent verification requests.

## F. Administrator

-   Manage all users.
-   Manage roles and permissions.
-   Manage agents and agencies.
-   Manage listings.
-   Manage moderation workflows.
-   Manage platform settings.
-   Access system analytics and audit logs.

Permissions must be enforced on the backend, not just hidden in the
frontend.

A user must never be able to access another user's private data by
manipulating URLs or API requests.

------------------------------------------------------------------------

# 8. COMPLETE APPLICATION MODULES AND PAGES

Build the following modules.

## MODULE 1 --- Public Website

1.  Homepage.
2.  Property purchase listings.
3.  Property rental listings.
4.  Property details.
5.  Property comparison.
6.  Real estate agent directory.
7.  Individual agent profile.
8.  Market analytics.
9.  About us.
10. Contact us.
11. Frequently asked questions.
12. Terms and conditions.
13. Privacy policy.

## MODULE 2 --- Authentication

1.  Login.
2.  Registration.
3.  OTP verification.
4.  Resend OTP.
5.  Forgot password / account recovery.
6.  Profile completion.
7.  Account settings.

## MODULE 3 --- User Dashboard

1.  Personal dashboard.
2.  Favorite properties.
3.  Saved searches.
4.  Property visit requests.
5.  Price evaluation requests.
6.  User reviews.
7.  Activity history.
8.  Profile management.
9.  Notification center.

## MODULE 4 --- Property Management

Implement a complete property listing system.

Each property should support relevant fields such as: - Title. -
Description. - Property type. - Transaction type (sale, rental, full
deposit). - City. - Neighborhood. - Address. - Geographic coordinates. -
Area in square meters. - Number of bedrooms. - Building age. - Floor. -
Total floors. - Parking. - Elevator. - Storage. - Heating and cooling
systems. - Amenities. - Images. - Owner or agent. - Asking price. -
Deposit amount. - Monthly rent. - Listing status. - Creation and update
timestamps.

Not all fields apply to every property type.

Implement appropriate validation and conditional form fields.

## MODULE 5 --- Agent Profiles

Each agent must have a dedicated profile containing: - Full name. -
Profile photo. - Agency name. - Professional description. -
Experience. - Contact information. - Operating neighborhoods. -
Verification status. - Average rating. - Review count. - Active
listings. - Customer reviews.

Implement an agent verification workflow.

Do not display unverified agents as verified.

## MODULE 6 --- Property Price Evaluation

This is one of the core features of Khanenama.

Users must be able to submit a property listing URL for evaluation.

They must also have the option to manually enter property details.

The workflow:

1.  User submits a URL or property information.
2.  Backend validates and stores the request.
3.  If supported, the system attempts to retrieve publicly accessible
    property information.
4.  Extracted data is presented for confirmation.
5.  Property characteristics are compared with relevant properties in
    the database.
6.  The system generates an initial estimated price range when
    sufficient data exists.
7.  The request enters the moderation queue when human review is
    required.
8.  A moderator reviews the information.
9.  The moderator can approve, reject, or request more information.
10. The final report becomes available to the user.

The report should include: - Submitted asking price. - Estimated market
price range. - Comparable properties. - Price difference. - Relevant
evaluation criteria. - Data quality indicators. - Evaluation status. -
Moderator comments. - Evaluation timestamp.

Important: - Do not claim that a property has been independently
verified when only its asking price has been compared. - Do not
fabricate historical prices or market statistics. - If data is
insufficient, clearly explain the limitation. - Implement protection
against SSRF and malicious URLs when processing external links. - Do not
bypass authentication, paywalls, or website access restrictions.

## MODULE 7 --- Market Analytics

Implement: - Average price per square meter. - Neighborhood
comparisons. - Historical price trends. - Sale price analysis. - Rental
price analysis. - Time-range filters. - Interactive charts. - Market
summaries.

Support Jalali date filters.

Analytics must use actual stored data or clearly labeled demonstration
data.

Never present fabricated statistics as real market data.

## MODULE 8 --- Property Viewing Appointments

Implement a complete appointment scheduling workflow.

Users can: - View available appointment slots. - Select a Jalali date. -
Select a time. - Submit a visit request. - View appointment status. -
Cancel or reschedule where allowed.

Agents and owners can: - Define available time slots. - Accept or reject
requests. - Manage their schedules. - Prevent conflicting bookings.

Prevent double booking through proper backend validation and
database-level concurrency protection.

Appointment statuses should include: - Pending. - Confirmed. -
Rejected. - Cancelled. - Completed.

## MODULE 9 --- Reviews and Ratings

Implement: - Agent reviews. - Property experience reviews. - Star
ratings. - Review moderation. - Report review functionality.

Only eligible users should be allowed to submit verified-visit reviews.

Prevent duplicate reviews and abuse.

## MODULE 10 --- Moderator Dashboard

Implement a dedicated moderation interface.

Include: - Pending listings. - Listing verification. - Price evaluation
queue. - Suspicious listing detection. - Agent verification. - User
reports. - Review moderation. - Moderation history.

## MODULE 11 --- Administrator Dashboard

Include: - User statistics. - Listing statistics. - Agent statistics. -
Appointment statistics. - Price evaluation statistics. - Content
management. - Role and permission management. - Audit logs. - System
configuration.

The Administrator and Moderator must have separate dashboards and
permission sets.

------------------------------------------------------------------------

# 9. OTP AUTHENTICATION --- MOCK SMS PROVIDER

Implement passwordless login using one-time passwords (OTP).

The initial implementation must include a mock SMS provider.

Authentication workflow:

1.  User enters their mobile number.
2.  Backend validates the phone number.
3.  Backend generates a cryptographically secure OTP.
4.  OTP is stored securely, preferably as a hash.
5.  OTP expires after a short period.
6.  User receives the OTP through the mock SMS provider.
7.  For development and testing ONLY, the OTP is displayed in a clearly
    marked test interface.
8.  User enters the OTP.
9.  Backend verifies the OTP.
10. A secure authenticated session is created.

Security requirements: - OTP expiration. - Rate limiting. - Resend
cooldown. - Maximum verification attempts. - Protection against brute
force. - One-time use. - Secure session management. - Secure logout. -
Phone number normalization. - Generic error messages that do not reveal
whether an account exists.

CRITICAL: - The test OTP must never be exposed to ordinary production
users. - The mock SMS implementation must be isolated behind a provider
interface so a real SMS gateway can be integrated later without
rewriting the authentication system.

------------------------------------------------------------------------

# 10. DATABASE AND DATA ARCHITECTURE

Design a normalized, maintainable relational data model.

At minimum, consider entities such as: - Users. - Roles. -
Permissions. - UserRoles. - Agents. - Agencies. - Properties. -
PropertyImages. - PropertyAmenities. - Locations. - Favorites. -
SavedSearches. - PriceEvaluationRequests. - PriceEvaluationReports. -
ComparableProperties. - Appointments. - AvailabilitySlots. - Reviews. -
Reports. - Notifications. - OTPRecords. - AuditLogs.

You may introduce additional tables where necessary.

Provide: - Entity Relationship Diagram (ERD). - Database schema. -
Relationship explanations. - Indexing strategy. - Constraints. -
Migration strategy. - Data retention strategy.

Use real persistent storage.

Do not use local arrays, hardcoded JSON files, browser storage, or mock
databases as substitutes for backend persistence.

Demo data is acceptable only as clearly identified seed data stored in
the real database.

------------------------------------------------------------------------

# 11. SECURITY REQUIREMENTS

Security is one of the highest priorities of this project.

Apply secure development practices throughout the entire application.

Consider OWASP Top 10 and relevant API security risks.

## Authentication and Authorization

-   Secure session management.
-   Strong session expiration policies.
-   Server-side role verification.
-   Protection against privilege escalation.
-   Secure cookie configuration.
-   CSRF protection where applicable.
-   Protection against session fixation.

## Input and API Security

-   Server-side validation.
-   Output encoding.
-   SQL injection prevention.
-   XSS protection.
-   CSRF protection.
-   Rate limiting.
-   Request size limits.
-   Secure file uploads.
-   API authorization checks.
-   IDOR prevention.

## Infrastructure Security

-   Secrets stored in environment variables.
-   No credentials committed to source control.
-   Secure production configuration.
-   HTTPS.
-   Secure HTTP headers.
-   Appropriate CORS configuration.
-   Database access restrictions.
-   Safe error handling.

## File Upload Security

-   File type validation.
-   File size limits.
-   File name sanitization.
-   Image processing.
-   Protection against malicious uploads.
-   Private storage for sensitive documents.

## Audit and Monitoring

Record security-sensitive actions, including: - Login attempts. - OTP
verification failures. - Role changes. - Listing approvals. - Price
evaluation decisions. - Administrative operations. - Account security
changes.

Never store plain-text OTPs or passwords.

Never expose secrets, database credentials, internal errors, or private
user information in frontend responses.

Never rely on frontend-only authorization.

Create a security checklist and document the remaining risks.

------------------------------------------------------------------------

# 12. ARCHITECTURE AND DATA FLOW

Before implementing the system, design the architecture.

Explain: - Frontend architecture. - Backend architecture. - Database
architecture. - Authentication flow. - Authorization flow. - File
storage. - API design. - Error handling. - Notification flow. -
Appointment scheduling flow. - Price evaluation flow. - Moderation
flow. - Map and geolocation data flow. - Deployment architecture.

Use clear separation of concerns.

Implement reusable services and components.

Keep business logic out of presentation components.

Provide an understandable data flow diagram.

Use typed contracts and validation wherever supported by the selected
stack.

------------------------------------------------------------------------

# 13. PERFORMANCE AND QUALITY

The platform must be optimized for real-world use.

Consider: - Server-side rendering or an appropriate rendering
strategy. - Image optimization. - Lazy loading. - Pagination. - Database
indexing. - Efficient queries. - Caching. - Code splitting. - SEO. -
Accessibility. - Core Web Vitals. - Mobile performance.

Property listings must not load every record at once.

Use pagination or efficient infinite loading.

Implement proper empty states, skeleton loading states, and error
states.

------------------------------------------------------------------------

# 14. DEVELOPMENT PHASES

The project must be developed incrementally.

Do not skip phases.

Do not claim that a feature is implemented if it is only a visual
placeholder.

At the end of every phase:

1.  Ensure the application runs.
2.  Run relevant tests.
3.  Fix implementation errors.
4.  Update project documentation.
5.  Update the architecture documentation if necessary.
6.  Provide the complete updated project files.
7.  Provide a downloadable ZIP archive of the updated project, if the
    environment supports file delivery.
8.  Provide deployment and setup instructions.
9.  List completed features.
10. List known limitations and remaining tasks.
11. Explain required environment variables.
12. Explain how to continue with the next phase.

Do not discard work from previous phases.

Maintain one continuous project codebase.

## Phase 0 --- Discovery and Architecture

Before coding: - Review all reference screenshots. - Understand the
product requirements. - Identify missing requirements. - Select an
appropriate technology stack independently. - Design system
architecture. - Design database entities and relationships. - Design the
API structure. - Define security architecture. - Define the deployment
strategy for Vercel. - Evaluate suitable Iranian map providers and
external storage providers. - Create a phased implementation plan.

Deliver the architecture document and initial project structure.

## Phase 1 --- Foundation and Design System

-   Initialize the project.
-   Configure the development environment.
-   Implement Persian RTL support.
-   Implement Persian number formatting.
-   Implement Jalali calendar support.
-   Establish design tokens.
-   Implement reusable UI components.
-   Implement responsive navigation.
-   Implement shared layouts.
-   Configure PWA foundations.
-   Configure environment variables.

Deliver a functional foundation.

## Phase 2 --- Public Website

Implement: - Homepage. - Property purchase listings. - Property rental
listings. - Property details. - Agent directory. - Agent profiles. -
Property comparison. - Market analytics. - About and contact pages.

Use the provided reference images.

## Phase 3 --- Authentication and User Management

Implement: - OTP authentication. - Mock SMS provider. - Development-only
OTP display. - User registration. - User profiles. - Role-based access
control. - Secure sessions. - Account management.

## Phase 4 --- Real Backend and Property Management

Implement: - Database integration. - Property CRUD. - Image uploads. -
Search. - Filters. - Sorting. - Pagination. - Favorites. - Saved
searches. - Map integration and location-based discovery.

All data must persist in the real database.

## Phase 5 --- User Dashboard and Appointments

Implement: - User dashboard. - Favorite listings. - Appointment
scheduling. - Jalali calendar. - Appointment management. -
Notifications. - Activity history.

## Phase 6 --- Price Evaluation and Market Analytics

Implement: - External URL submission. - Manual property data entry. -
Secure external URL processing. - Comparable property analysis. - Price
evaluation reports. - Historical analytics. - Market charts.

Clearly distinguish real data from demonstration data.

## Phase 7 --- Agent and Moderator Systems

Implement: - Agent dashboards. - Agency management. - Agent
verification. - Listing approval. - Price moderation. - Review
moderation. - Reports and complaints. - Moderator workflows.

## Phase 8 --- Administration and Security Hardening

Implement: - Administrator dashboard. - User and role management. -
Separate administrator and moderator permissions. - Audit logs. -
Security review. - API security tests. - Authorization tests. - Input
validation tests. - Performance improvements.

## Phase 9 --- PWA, Testing, and Production Deployment

-   Finalize PWA.
-   Test installation on mobile devices.
-   Test desktop and tablet responsiveness.
-   Perform end-to-end tests.
-   Perform security checks.
-   Optimize performance.
-   Configure production environment.
-   Prepare Vercel deployment.
-   Configure database and external storage.
-   Configure the selected map provider.
-   Provide complete deployment instructions.

------------------------------------------------------------------------

# 15. TESTING REQUIREMENTS

Create tests for: - Authentication. - OTP expiration. - OTP brute-force
protection. - User permissions. - Property creation. - Property
editing. - Property search. - Appointment scheduling. - Double-booking
prevention. - Price evaluation. - Moderator actions. - Administrator
permissions. - File uploads. - Map-related data access. - API
validation. - Security-sensitive operations.

Include unit tests, integration tests, and end-to-end tests where
appropriate.

Test the application in Persian RTL mode.

Test Persian digits and Jalali dates throughout the application.

Test all critical workflows on mobile and desktop.

------------------------------------------------------------------------

# 16. WORKING RULES

Follow these rules throughout development:

1.  Do not generate a static-only website.
2.  Do not use fake backend implementations.
3.  Do not use in-memory storage as the actual database.
4.  Do not leave important buttons non-functional.
5.  Do not hardcode user-facing data when it should come from the
    database.
6.  Do not expose sensitive information.
7.  Do not skip validation.
8.  Do not skip authorization.
9.  Do not silently ignore errors.
10. Do not fabricate property market statistics.
11. Do not change the reference design without a clear technical reason.
12. Do not implement all phases at once.
13. Do not move to the next phase without reporting the previous phase's
    deliverables.
14. Ask me questions whenever important product decisions are unclear.
15. Explain technical concepts in understandable language because I am
    the project owner and will need to maintain and present the project.
16. Keep the Administrator and Moderator roles separate.
17. Treat Iranian market conventions, Persian localization, Jalali
    dates, and map integration as core requirements.

Prioritize correctness, security, maintainability, and visual fidelity
over rushing implementation.

------------------------------------------------------------------------

# 17. FIRST ACTION --- DO NOT START CODING YET

Start with Phase 0.

First:

1.  Review all attached UI reference images.
2.  Summarize the product architecture you recommend.
3.  Explain the complete data flow.
4.  Present your proposed database structure.
5.  Present your recommended technology stack and deployment
    architecture, including the reasons for your choices.
6.  Identify missing requirements.
7.  Explain your proposed Iranian map provider and external storage
    provider, including relevant trade-offs.
8.  Ask me the essential questions that must be answered before
    implementation.

Do not start Phase 1 until I review and approve the architecture and
answer the essential questions.

The final goal is a secure, fully functional, responsive, Persian-first
real estate platform that can be deployed on Vercel.

**Build Khanenama as a real product, not merely a university project
prototype.**
