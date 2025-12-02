# Kalari School Management System - Design Guidelines

## Design Approach: Utility-First Dashboard System

**Selected Approach:** Design System-based (Material Design + Ant Design patterns)  
**Rationale:** Administrative school management system prioritizing data clarity, efficient workflows, and professional credibility. Drawing from Material Design's form patterns and Ant Design's dashboard conventions.

**Core Principles:**
1. **Data Clarity First** - Information hierarchy optimized for quick scanning
2. **Workflow Efficiency** - Minimal clicks to complete common admin tasks
3. **Professional Trust** - Clean, institutional aesthetic appropriate for educational software
4. **Responsive Administration** - Full functionality across desktop and tablet devices

---

## Typography System

**Font Families:** 
- Primary: Inter (UI elements, body text) via Google Fonts CDN
- Secondary: system-ui fallback stack

**Hierarchy:**
- Page Titles: text-3xl font-bold (32px)
- Section Headers: text-xl font-semibold (20px)
- Card/Panel Titles: text-lg font-medium (18px)
- Body/Form Labels: text-base font-normal (16px)
- Helper Text/Metadata: text-sm text-gray-600 (14px)
- Table Data: text-sm (14px, medium weight for numbers)

---

## Layout System

**Spacing Primitives:** Tailwind units of **2, 4, 6, 8, 12** (e.g., p-4, gap-6, mt-8, mb-12)

**Container Strategy:**
- Admin Dashboard: Full-width with max-w-7xl centered container
- Registration Form: max-w-2xl centered with generous padding
- Data Tables: Full-width within container, horizontal scroll on mobile
- Cards/Panels: Consistent p-6 internal padding

**Grid Patterns:**
- Dashboard Stats: 3-column grid (grid-cols-1 md:grid-cols-3 gap-6)
- Student Cards: 2-column grid on tablet+ (grid-cols-1 md:grid-cols-2 lg:grid-cols-3)
- Forms: Single column with max-w-md for optimal input scanning

---

## Component Library

### Navigation
**Admin Sidebar:**
- Fixed left sidebar (w-64) with collapsible mobile drawer
- Icon + label navigation items with hover state
- Active state: subtle background + border accent
- Icons: Heroicons (solid variants) via CDN
- Sections: Dashboard, Students, Fees, Pending Payments, Settings, Notifications

**Top Bar:**
- Full-width with user profile dropdown (right-aligned)
- School name/logo (left), breadcrumb navigation (center), user menu (right)
- Height: h-16 with shadow-sm for subtle depth

### Forms & Inputs
**Registration Form:**
- Vertical label placement for clarity
- Input fields: h-12 with rounded-lg borders
- Photo upload: Dashed border dropzone (200px × 200px) with camera icon placeholder
- Validation: Inline error messages below fields (text-sm text-red-600)
- Submit button: Full-width on mobile, auto-width on desktop (min-w-40)

**Admin Forms:**
- Compact inline labels for data-dense editing
- Input groups: Related fields in same row (flex gap-4)
- Toggle switches for boolean values (paid/unpaid status)

### Data Display

**Student List Table:**
- Alternating row backgrounds for scannability
- Sticky header row with sort indicators
- Avatar thumbnail (w-10 h-10 rounded-full) + name in first column
- Action column (right-aligned): View/Edit icon buttons
- Mobile: Card-based layout replacing table structure
- Pagination: Bottom-aligned with page numbers + prev/next

**Dashboard Stat Cards:**
- Elevation: shadow-md with rounded-xl corners
- Structure: Large number (text-4xl font-bold) + label + trend indicator
- Icon: Top-right corner, subtle background circle
- Grid: 3-across on desktop, stack on mobile

**Pending Fees List:**
- Month filter dropdown (top-left) + CSV export button (top-right)
- Visual urgency: Badge system (Overdue: red, Due Soon: yellow, Paid: green)
- Expandable rows showing payment history
- Clear CTA: "Generate Payment QR" button per unpaid row

### Interactive Elements

**Payment QR Code Modal:**
- Centered modal (max-w-md) with QR code display (300px × 300px)
- Student info header (name, month, amount due)
- QR code centered with download/print buttons below
- Copy payment link button with success feedback

**Image Upload:**
- Drag-and-drop zone with visual feedback
- Preview thumbnail after upload
- Replace/remove buttons overlaid on hover
- Max file size indicator (e.g., "Max 5MB")

**CSV Export:**
- Primary button with download icon
- Success toast notification after generation
- Filename format: "pending-fees-YYYY-MM.csv"

### Overlays & Feedback

**Modals:**
- Backdrop: semi-transparent with blur effect
- Content: max-w-2xl with rounded-xl and shadow-2xl
- Close button: top-right corner (X icon)
- Actions: Right-aligned button group at bottom

**Toast Notifications:**
- Top-right positioning (fixed)
- Auto-dismiss after 4 seconds
- Success (green accent), Error (red), Info (blue)
- Slide-in animation from right

**Loading States:**
- Skeleton screens for table rows and cards
- Spinner for button actions (inline)
- Progress bar for file uploads

---

## Page Layouts

### Public Registration Page
- Centered single-column form (max-w-2xl)
- School branding header with logo
- Form card: elevated (shadow-lg), generous padding (p-8)
- Two-column layout for Name/Age fields on desktop
- Photo upload prominent in right column on wider screens

### Admin Dashboard
- Sidebar navigation (left) + main content area
- Top stats row: 4 metric cards (Total Students, Pending Fees, Monthly Revenue, Active)
- Recent activity feed below stats
- Quick action buttons: "Add Student", "Record Payment"

### Student Detail Page
- Two-column layout: Student info card (left, w-2/5) + Tabbed content (right, w-3/5)
- Student card: Photo, name, contact, enrollment details
- Tabs: Fee History, Documents, Edit Profile
- Fee history: Timeline view with payment status badges

### Pending Fees Page
- Filter bar: Month selector, student search, status filter
- Data table with sortable columns
- Bulk action checkbox for multi-payment marking
- Export CSV button (top-right)

---

## Images

**Landing/Registration Page:**
- Hero Section: Educational environment image showing Kalari training/students in action (full-width, h-96)
  - Image should convey energy, discipline, tradition
  - Blurred background treatment for hero text overlay
  - CTA buttons over image with backdrop-blur-sm

**Admin Dashboard:**
- No hero image (utility focus)
- Student profile photos: Circular thumbnails throughout
- Empty states: Illustrative icons (students icon when no data)

**Placeholder Strategy:**
- Student photos: Use initials in colored circles as fallback
- Missing content: Icon + helpful message (e.g., "No pending fees this month")

---

## Accessibility & Polish

- All interactive elements: min-h-12 for touch targets
- Form inputs: Associated labels with proper `for` attributes
- Error states: ARIA live regions for screen readers
- Keyboard navigation: Visible focus states (ring-2 ring-offset-2)
- Skip navigation link for keyboard users
- Alt text for all student photos and icons

**Consistent Implementation:**
- All text inputs maintain same height (h-12) and border styling
- Buttons use same padding scale (px-6 py-3 for primary)
- Cards consistently use rounded-xl and shadow-md
- Spacing between sections: mb-12 consistently applied