import type { CardStatus } from "@/lib/types";

export type SampleCard = {
  title: string;
  description: string;
  client_name: string | null;
  status: CardStatus;
  notes: string[];
};

export type SampleBoard = { name: string; cards: SampleCard[] };

/** Limits for guest accounts. The database enforces the same numbers (migration 0004). */
export const GUEST_LIMITS = { boards: 10, cardsPerBoard: 100, maxAgeHours: 24 } as const;

/** Copied into every new guest's account. Company names are fictional. */
export const SAMPLE_BOARDS: SampleBoard[] = [
  {
    name: "Start here",
    cards: [
      {
        title: "Drag me to In Progress",
        description: "Grab this card with your mouse and drop it in another column. On a phone, press and hold for a moment first.",
        client_name: null,
        status: "backlog",
        notes: [],
      },
      {
        title: "Open me to see notes and history",
        description: "Click a card to open it. You can edit the title and description, add notes, and see every change in the activity log.",
        client_name: null,
        status: "backlog",
        notes: ["Notes like this one keep a running record on each card.", "Add your own note below."],
      },
      {
        title: "Try the keyboard",
        description: "Press Tab until this card is focused. Press Space to pick it up, use the arrow keys to move it, then Space to drop it. Escape cancels. Enter opens the card.",
        client_name: null,
        status: "icebox",
        notes: [],
      },
      {
        title: "Switch to dark mode",
        description: "Use the moon or sun button at the top of the boards page.",
        client_name: null,
        status: "icebox",
        notes: [],
      },
      {
        title: "Make your own board",
        description: "Go back to Boards and type a name in the box at the top. Your demo is private and is cleared after a day.",
        client_name: null,
        status: "in_progress",
        notes: [],
      },
      {
        title: "Sign in to the guest demo",
        description: "Done already. You're in.",
        client_name: null,
        status: "done",
        notes: [],
      },
    ],
  },
  {
    name: "Client website launch",
    cards: [
      {
        title: "Add blog search",
        description: "Search posts by title and tag. Nice to have after launch.",
        client_name: "Harbor Lane Bakery",
        status: "icebox",
        notes: [],
      },
      {
        title: "Online gift card page",
        description: "Client wants this for the holidays next year. Needs a payment provider decision first.",
        client_name: "Harbor Lane Bakery",
        status: "icebox",
        notes: ["Parked until the client picks a payment provider."],
      },
      {
        title: "Build the menu page from the Figma design",
        description: "Responsive layout, prices pulled from the CMS, allergy icons with text labels.",
        client_name: "Harbor Lane Bakery",
        status: "backlog",
        notes: ["Design approved on the last call."],
      },
      {
        title: "Contact form with spam protection",
        description: "Send messages to the shop inbox. Add a honeypot field and rate limiting.",
        client_name: "Harbor Lane Bakery",
        status: "backlog",
        notes: [],
      },
      {
        title: "Set up redirects from the old site",
        description: "Map the old page addresses to the new ones so search results keep working.",
        client_name: "Harbor Lane Bakery",
        status: "backlog",
        notes: [],
      },
      {
        title: "Home page hero and opening hours",
        description: "Hours come from one place in the CMS so the footer and home page always match.",
        client_name: "Harbor Lane Bakery",
        status: "in_progress",
        notes: ["Hero image is in. Waiting on final hours from the owner."],
      },
      {
        title: "Fix layout on small phones",
        description: "The header wraps onto two lines below 360px wide.",
        client_name: "Harbor Lane Bakery",
        status: "in_progress",
        notes: [],
      },
      {
        title: "Accessibility pass",
        description: "Check color contrast, alt text, focus order and form labels.",
        client_name: "Harbor Lane Bakery",
        status: "in_progress",
        notes: ["Contrast fixed on buttons. Form labels next."],
      },
      {
        title: "Pick fonts and colors",
        description: "Two fonts and a warm palette that matches the shop sign.",
        client_name: "Harbor Lane Bakery",
        status: "done",
        notes: ["Client signed off."],
      },
      {
        title: "Set up hosting and staging site",
        description: "Staging site for client review, production goes live on launch day.",
        client_name: "Harbor Lane Bakery",
        status: "done",
        notes: [],
      },
    ],
  },
  {
    name: "Mobile app bug fixes",
    cards: [
      {
        title: "Dark mode text hard to read on settings screen",
        description: "Gray text on a dark gray background. Use the theme's secondary text color.",
        client_name: "Trailhead Fitness",
        status: "backlog",
        notes: [],
      },
      {
        title: "App crashes when a workout has no exercises",
        description: "Steps: create a workout, delete every exercise, open it. Expected: an empty state. Actual: crash.",
        client_name: "Trailhead Fitness",
        status: "backlog",
        notes: ["Reproduced on Android and iOS."],
      },
      {
        title: "Push notification opens the wrong screen",
        description: "Tapping a reminder should open today's workout, not the home screen.",
        client_name: "Trailhead Fitness",
        status: "backlog",
        notes: [],
      },
      {
        title: "Login button stays disabled after password autofill",
        description: "The form doesn't notice autofilled values until the user types.",
        client_name: "Trailhead Fitness",
        status: "in_progress",
        notes: ["Found the cause: the change event doesn't fire on autofill."],
      },
      {
        title: "Timer drifts when the app is in the background",
        description: "Use the start time instead of counting ticks.",
        client_name: "Trailhead Fitness",
        status: "in_progress",
        notes: [],
      },
      {
        title: "Profile photo upload fails on large images",
        description: "Resize on the device before upload.",
        client_name: "Trailhead Fitness",
        status: "done",
        notes: ["Fixed and tested with 12 MP photos."],
      },
    ],
  },
];
