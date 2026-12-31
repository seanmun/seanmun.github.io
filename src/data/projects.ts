// File: src/data/projects.ts
// Purpose: Project data with status and tech stack information

// Type definitions for project structure
export interface ProjectImage {
  src: string;
  alt: string;
  caption?: string;
}

export interface ProjectCallToAction {
  primary?: { label: string; url: string };
  secondary?: { label: string; url: string };
}

// A visual inside a case-study section. Videos are silent loops that play
// only while on screen; srcMobile / posterMobile swap in a vertical cut on
// phones. width/height reserve the box so nothing jumps as media loads.
export interface ProjectMedia {
  type: 'video' | 'image' | 'diagram';
  src?: string;
  poster?: string;
  srcMobile?: string;
  posterMobile?: string;
  width?: number;
  height?: number;
  alt: string;
  caption?: string;
  diagram?: 'kinetic-pipeline' | 'buddycup-trip';
}

// A titled block of case-study prose: paragraph(s), optional media (shown
// after the opening paragraph), optional bullet list, optional closing
// paragraph after the bullets
export interface ProjectDetailSection {
  heading: string;
  body?: string;
  media?: ProjectMedia[];
  bullets?: string[];
  footer?: string;
  links?: { label: string; url: string }[]; // outside links shown at the end of the section
}

// One bot/agent on a multi-tenant roster page (e.g. Agent Army): rendered
// as its own card with a header and case-study sections
export interface ProjectRosterBot {
  name: string;
  tagline: string;
  iconName: string;
  status?: 'Dev' | 'MVP' | 'Prod';
  images?: ProjectImage[];
  sections: ProjectDetailSection[];
}

export interface ProjectModalContent {
  heroMedia?: ProjectMedia; // shown at the top of the content card, above the overview
  images?: ProjectImage[];
  overview?: string;
  detailSections?: ProjectDetailSection[];
  roster?: ProjectRosterBot[];
  keyFeatures?: string[];
  technicalDetails?: string;
  plannedFeatures?: string[];
  callToAction?: ProjectCallToAction;
  specialSections?: {
    title: string;
    content: string;
    image?: ProjectImage;
    highlightColor?: 'green' | 'blue' | 'amber' | 'purple';
  }[];
}

export interface Project {
  title: string;
  slug: string; // URL segment for the project feature page: /projects/[slug]
  description: string;
  iconName: string;
  link: string;
  ariaLabel: string;
  status: 'Dev' | 'MVP' | 'Prod';
  techStack: string[];
  isLive?: boolean; // If false, show modal instead of linking directly
  triggerAmberModal?: boolean;
  triggerOrdinalFrameModal?: boolean;
  triggerHinkieBotModal?: boolean;
  modalContent?: ProjectModalContent;
  repos?: string[]; // github.com/seanmun repos whose commits count toward this project
  showGitStats?: boolean; // false hides this project's commit stats (it still counts toward site totals)
  comingSoonApps?: ('ios' | 'android')[]; // native apps on the way: "coming soon" store badges under the page's CTAs
}

export const projects: Project[] = [
  {
    title: "Kinetic.email",
    slug: "kinetic-email",
    description: "AI-powered platform for building interactive emails — learn the techniques, generate production-ready code, and track engagement inside the inbox. Describe an email in plain English and get two parallel production builds (kinetic HTML and AMP4Email) from a staged multi-model Claude pipeline, backed by developer curricula, multi-tenant brand workspaces, and real-time in-email analytics.",
    iconName: "Zap",
    link: "https://www.kinetic.email/",
    ariaLabel: "View Kinetic.email website",
    status: "Prod",
    techStack: ["React", "TypeScript", "Vite", "Tailwind CSS", "Supabase", "Convex", "Claude API", "OpenAI API", "Pinecone", "Mailgun", "Vercel"],
    repos: ["kinetic-email", "kineticemail", "kinetic-email-factory"],
    // Media lives in public/media/kinetic (silent H.264 loops, see
    // FeatureMedia). Still to capture — add each as a `media` entry on its
    // section: Apple Mail (kinetic) vs Gmail (AMP) side-by-side of one email
    // [Describe an email]; a module with the code editor open [Learn the
    // craft]; Brand Builder with style theories + the Arc canvas [Manage
    // brands]; a ~5s loop clicking a tab while the tracking console updates
    // [Track engagement]; a ~4s loop of the speed reader [Waiting].
    modalContent: {
      heroMedia: {
        type: "video",
        src: "/media/kinetic/sizzle.mp4",
        poster: "/media/kinetic/sizzle-poster.jpg",
        srcMobile: "/media/kinetic/sizzle-vertical.mp4",
        posterMobile: "/media/kinetic/sizzle-vertical-poster.jpg",
        width: 1280,
        height: 720,
        alt: "Kinetic.email sizzle reel: describing an email and getting an interactive build, AMP running in Gmail, Kineticize, the team workspace and the Campaign Companion"
      },
      overview: "AI-powered platform for building interactive emails — learn the techniques, generate production-ready code, and track engagement inside the inbox. Email is the highest-ROI channel in marketing, but 99% of emails are static brochures. Kinetic.email exists to change that.",
      detailSections: [
        {
          heading: "The Problem",
          body: "Interactive (\"kinetic\") email — tabs, carousels, surveys, and carts that work inside the inbox — has existed for a decade, but almost nobody ships it:",
          bullets: [
            "It's hard. Interactivity in email relies on CSS :checked hacks and AMP4Email, with a compatibility matrix that varies by client — and zero JavaScript allowed.",
            "There's no tooling. ESPs don't generate it, templates don't exist for it, and testing it requires sending to a dozen real inboxes.",
            "Nobody teaches it. The knowledge lives in scattered blog posts and the heads of a few hundred email developers."
          ],
          footer: "Kinetic.email solves all three: an education platform that teaches the techniques, an AI generation engine that writes the code, and a workspace where teams manage brands, campaigns, and real engagement analytics.",
          media: [
            { type: "image", src: "/media/kinetic/problem.jpg", width: 1280, height: 720, alt: "Static. Flat. Ignored. Every inbox looks the same." }
          ]
        },
        {
          heading: "Describe an email → get two production builds",
          body: "The AI Playground takes a plain-English prompt (or a saved brand profile) and generates two parallel builds of the same email: Kinetic HTML — CSS :checked interactivity for Apple Mail and iOS Mail, with Yahoo/AOL hacks, MSO conditionals, and graceful static fallback for everything else — and AMP4Email, using amp-carousel, amp-form, and amp-bind for dynamic content in Gmail and Yahoo. Both builds share a single design blueprint (palette, typography, spacing, button styles), so the visual experience is identical no matter which client opens it. They ship together as a tri-part MIME bundle — one send, and every inbox gets the best experience it supports. Kinetic.email is an approved AMP sender for Gmail and Yahoo Mail, so the AMP version renders live in their inboxes with no setup for the recipient.",
          media: [
            { type: "video", src: "/media/kinetic/generate.mp4", poster: "/media/kinetic/generate.jpg", width: 1100, height: 826, alt: "Describing an email in the AI Playground and getting an interactive build", caption: "Describe it, get an interactive email." },
            { type: "video", src: "/media/kinetic/amp.mp4", poster: "/media/kinetic/amp.jpg", width: 1100, height: 890, alt: "The AMP version of an email running interactively in Gmail", caption: "Real AMP, right in the inbox." }
          ]
        },
        {
          heading: "Kineticize: make existing emails interactive",
          body: "Most teams already have years of emails. Paste one in — a newsletter, a promo, a receipt — and Kineticize rebuilds it as an interactive kinetic + AMP pair while keeping what makes it yours. The design is read from the source itself, by role (its hero, buttons, body and footer), instead of being swapped for a generic template. In evals on ten real production emails, the copy came through 96–100% intact, with every link and image preserved.",
          media: [
            { type: "video", src: "/media/kinetic/kineticize.mp4", poster: "/media/kinetic/kineticize.jpg", width: 1100, height: 720, alt: "Kineticize turning an existing email into an interactive version", caption: "Got old emails? Kineticize them." }
          ]
        },
        {
          heading: "Campaign Companion",
          body: "A campaign strategist built into the workspace. Tell it what you're launching and it plans the campaign from the brand's industry, audience and sending platform, writing in the voice of the email you've starred as your best. It ends with ready-to-generate prompts, so a plan becomes built emails without rewriting a brief. Part of Premium and Enterprise.",
          media: [
            { type: "video", src: "/media/kinetic/companion.mp4", poster: "/media/kinetic/companion.jpg", width: 1100, height: 764, alt: "The Campaign Companion planning a campaign and handing off prompts to build", caption: "It plans the campaign. You hit build." }
          ]
        },
        {
          heading: "Learn the craft",
          body: "Six developer modules (the checkbox hack, kinetic lightswitch, tabbed elements, tracking, and more) plus marketing and coding curricula — with in-browser code editors, progress tracking, and badges. The education layer isn't a side feature: it feeds the token economy, and educated users become the platform's advocates."
        },
        {
          heading: "Manage brands and campaigns",
          body: "Multi-tenant workspaces built for teams:",
          media: [
            { type: "video", src: "/media/kinetic/workspace.mp4", poster: "/media/kinetic/workspace.jpg", width: 1100, height: 758, alt: "A shared Enterprise workspace with brands, projects and tracking databases", caption: "Your whole team. One shared workspace." }
          ],
          bullets: [
            "Brand Builder — colors, fonts, tone, logo, product catalog (manual + CSV/Shopify import), CAN-SPAM details, and one of eight \"style theories\" (editorial-minimal, bold-brutalist, luxe-premium…) that steer how the AI constructs the email, not just what colors it uses",
            "Projects & Emails — versioned email management with test sends via Mailgun",
            "Arc — a visual campaign canvas (React Flow) for composing email journeys, shareable with clients via tokenized links",
            "Enterprise workspaces — a shared workspace for a team or agency: owner, admin and member roles, email invites, and one shared credit pool, with nothing leaking between workspaces (enforced at the database level)",
            "Plans — Premium adds the Campaign Companion and higher limits (10,000 emails, 500 projects, 10 tracking databases); Enterprise brings all of it to every member of a team workspace"
          ]
        },
        {
          heading: "Track engagement inside the email",
          body: "Kinetic emails report interaction without JavaScript: when a :checked selector fires, a CSS background-image tracking pixel loads. AMP versions submit real forms. Both stream into a real-time Convex database — see which tab a subscriber opened, which carousel slide they stopped on, which survey answer they picked, all without a single click-through."
        },
        {
          heading: "The generation pipeline",
          body: "Email generation is a staged, multi-model pipeline — not a single prompt:",
          media: [
            { type: "diagram", diagram: "kinetic-pipeline", alt: "Generation pipeline: brief, blueprint, RAG, parallel kinetic and AMP builds, QA, curator" }
          ],
          bullets: [
            "Brief builder (Claude Haiku) turns the user prompt + brand config into a structured brief: audience, copy, component pairings, palette",
            "Design blueprint (Haiku) emits binding design tokens both builds must obey",
            "RAG retrieval runs hybrid search over a Pinecone dual-index (1,536- and 3,072-dimension OpenAI embeddings) of proven kinetic/AMP examples and technique write-ups, with technique detection, metadata filtering, and Claude re-ranking to pick the top 7 references",
            "Parallel generators (Claude Sonnet) produce kinetic HTML and AMP4Email concurrently from the same brief",
            "Dual QA validators (Haiku) — a 30-check validator for kinetic, 24-check for AMP plus the official amphtml-validator; both must pass",
            "Curator (Haiku) scores the pair on design, content, interactivity, and uniqueness before approval"
          ],
          footer: "The model split is deliberate: Sonnet where code quality matters, Haiku everywhere speed and cost matter. Cheap models validate the expensive model's work."
        },
        {
          heading: "Bolt: the game that markets it",
          body: "Kinetic's ad arm is a game. Bolt is a free 3D browser game, three or four minutes long, made to be shared on LinkedIn: Bolt, the Kinetic lightning-bolt mascot, carries one email from the Deploy button to the reader's click. Every level teaches a real email concept, so playing it is the pitch.",
          bullets: [
            "Five levels: the Mailroom, the Auth Gates (SPF, DKIM, DMARC), a Spam Folder boss fight, the Inbox, and The Scroll, a platformer down a reader's feed",
            "Phone-first: touch sticks and a FIRE button, built for LinkedIn's in-app browser as much as desktop",
            "React Three Fiber and three.js, with Meshy characters and no physics engine; no game over, mistakes only cost points"
          ]
        },
        {
          heading: "Waiting is a feature",
          body: "Generation takes a minute-plus, so instead of a spinner, the UI speed-reads the email's copy blueprint back to the user with a Spritz-style RSVP reader (~450 words per minute) while the code generates. Users review the copy in the time it takes Claude to write the code."
        },
        {
          heading: "Engineering details",
          bullets: [
            "Multi-tenancy at the database layer: every Supabase table runs Row-Level Security — permissions are Postgres policies, not application code — with SECURITY DEFINER helpers to safely cross tenant boundaries and 150+ numbered SQL migrations tracking the schema's evolution",
            "Analytics rebuilt from primitives: email clients strip all scripts, so CSS state changes load tracking pixels for kinetic and hidden form fields carry AMP events; everything validates sendId/userId pairs server-side and flags mismatches as suspicious",
            "Growth loop: a token economy gates AI generation — users earn tokens by signing up, completing courses, and referring friends, so every earn action either educates a user or acquires one; all rewards and costs are tunable live from an admin panel without deploys"
          ]
        }
      ],
      technicalDetails: "React 19, TypeScript, Vite, Tailwind, React Flow, and Monaco Editor on the front end; Vercel serverless functions for the API; Claude Sonnet + Haiku for generation and QA with OpenAI embeddings and Pinecone powering RAG; Supabase (Postgres + RLS + OAuth/magic link) for data and auth; Convex for real-time in-email event tracking; Mailgun for tri-part MIME delivery (plain + HTML + AMP). Solo-built: product, design, frontend, backend, prompt engineering, and the database schema.",
      callToAction: {
        primary: {
          label: "Try the AI Playground",
          url: "https://www.kinetic.email/"
        },
        secondary: {
          label: "Work with me",
          url: "/#work-with-me"
        }
      }
    }
  },
  {
    title: "Bolt",
    slug: "bolt",
    description: "A free 3D browser game that works as Kinetic.email's ad channel. Bolt, the Kinetic lightning-bolt mascot, carries one email from the Deploy button to the reader's click across five levels, and every level teaches a real email concept. Finish a run, post your score to the leaderboard, share it on LinkedIn, and claim a Kinetic account with free credits.",
    iconName: "Gamepad2",
    link: "https://bolt.kinetic.email/",
    ariaLabel: "Play Bolt",
    status: "MVP",
    techStack: ["React", "TypeScript", "Vite", "React Three Fiber", "three.js", "Tailwind CSS", "Meshy", "Vercel"],
    repos: ["bolt"],
    // Media lives in public/media/bolt: clips recorded from the live game
    // (bolt.kinetic.email) in a desktop browser. Still wanted: a phone
    // capture, and the results screen with the leaderboard.
    modalContent: {
      heroMedia: {
        type: "video",
        src: "/media/bolt/coldopen.mp4",
        poster: "/media/bolt/title.jpg",
        width: 1280,
        height: 720,
        alt: "The opening of Bolt: the neon BOLT title screen, then a sender at a Kinetic.email desk pressing Deploy, a tunnel, and Bolt being dressed in the parts of an email, labelled text/plain, text/html and text/x-amp-html"
      },
      overview: "A game instead of an ad. Bolt is a free 3D browser game, three or four minutes long, built to be shared on LinkedIn. You play the Kinetic.email mascot and carry one email from the Deploy button all the way to the reader's click.",
      detailSections: [
        {
          heading: "A new kind of promotion",
          body: "Software like Kinetic.email is usually promoted with a demo video and a gated PDF, and both get scrolled past. Bolt is a different channel: a game people choose to play, talk about, and pass along. The goal is a community around the game that sends players to the site, with every finished run turned into something worth posting. Playing it is the pitch, because the game teaches the same email craft the platform sells."
        },
        {
          heading: "One email's journey",
          body: "The run follows a single email, and each level is a stage every real email goes through.",
          bullets: [
            "SMTP: the Mailroom, where mail servers hand the email along and Subscribers quiz you on sending practice",
            "Authentication: the Gates, where a bouncer, an inspector and a notary check SPF, DKIM and DMARC",
            "The Spam Filter: a boss fight, entered with the sender reputation you earned on the way",
            "The Inbox: win the open in a crowd of other emails, with your logo and rich previews",
            "The Click: The Scroll, a platformer down a reader's feed as it scrolls away"
          ],
          media: [
            { type: "video", src: "/media/bolt/gates.mp4", poster: "/media/bolt/gates.jpg", width: 1280, height: 720, alt: "Bolt runs up to the Bouncer at the authentication gates and is asked what SPF caps DNS lookups at; the correct answer, 10, is chosen and explained", caption: "The Gates: answer the Bouncer's SPF question to get through." }
          ]
        },
        {
          heading: "The Spam Filter and The Scroll",
          body: "Reputation is the thread through the run. Every Subscriber you win over and every gate you clear raises it, and it is what the Spam Filter's meter starts at. The last level makes Kinetic's argument as a mechanic: static emails ride the scrolling feed and carry you off the top, while interactive blocks (a hotspot, a flip card, a carousel, an accordion) stop it. It opens with a quick poll, and your answer changes the feed that follows.",
          media: [
            { type: "video", src: "/media/bolt/spam.mp4", poster: "/media/bolt/spam.jpg", width: 1280, height: 720, alt: "The Spam Filter boss, a green many-eyed blob inside a shield, in an arena ringed with miracle-pill jars, as Bolt and his followers dodge pink blocks and fire back", caption: "The Spam Filter." },
            { type: "video", src: "/media/bolt/scroll.mp4", poster: "/media/bolt/scroll.jpg", width: 1280, height: 720, alt: "The Scroll: Bolt answers a poll by stepping on a tile, then runs and jumps down a feed of giant posts as it scrolls away", caption: "The Scroll: a poll, then a run down the reader's feed." }
          ]
        },
        {
          heading: "The loop back to Kinetic",
          bullets: [
            "Post your score with your initials and see the top 10 and your own rank",
            "Share on LinkedIn: every posted run gets its own link with a generated preview card and a Play BOLT button",
            "Tick one box to sign up: a six-digit code arrives by email, and claiming it opens a Kinetic.email account with free credits already on it",
            "Three cards along the way name real companies where the game teaches what they do, such as sending services after the SMTP level"
          ],
          footer: "The results screen ends on one line: make emails that stop the scroll.",
          media: [
            { type: "image", src: "/media/bolt/results-post.jpg", width: 984, height: 1720, alt: "Bolt's results screen after a finished run: a score of 17,426, a Post your score panel asking for initials with a ticked box offering 30 free Kinetic.email credits, and the Top 10 leaderboard below it", caption: "The end of every run: post your score, and one ticked box turns a player into a Kinetic.email sign-up." },
            { type: "image", src: "/media/bolt/results-board.jpg", width: 984, height: 1430, alt: "The results screen after posting: You're on the board, number 1 of 3, the generated share card, a Share on LinkedIn button, and the Top 10 with the player's own row highlighted", caption: "Once posted: your rank, your share card, one button to LinkedIn, and your row lit on the board." }
          ]
        },
        {
          heading: "The share card",
          body: "Every posted score gets its own link, and that link carries its own preview image, drawn on the server the moment LinkedIn asks for it: your initials, your score, your rank, Bolt himself, and a dare. It is sized for LinkedIn's feed and styled like the game's title screen, so a score in someone's feed reads as an invitation to beat it. Anyone who follows the link lands on a page with a Play BOLT button.",
          media: [
            { type: "image", src: "/media/bolt/share-card.jpg", width: 1200, height: 627, alt: "Bolt share card: SEAN scored 16,139, rank number 1 of 3, Can you beat it?, bolt.kinetic.email, with Bolt the lightning-bolt mascot on the right", caption: "The card LinkedIn shows for a shared score. This is the current top of the board." }
          ]
        },
        {
          heading: "Built for the feed it is shared in",
          body: "Most people will meet Bolt as a link in a LinkedIn post, on a phone. So the phone is first-class: portrait and landscape, a move stick under the left thumb, drag to look on the right, and a hold-to-fire button, tested in LinkedIn's in-app browser. There is no game over. Mistakes cost points and time, never the run, so everyone reaches the end and the pitch."
        },
        {
          heading: "How it's built",
          body: "Vite, React 19 and TypeScript, with React Three Fiber on three.js. The music is my own.",
          bullets: [
            "No physics engine: collision is boxes on a floor plan, with a height hook for the platform level",
            "Characters are Meshy models, compressed and re-baked low-poly for phones. The Spam Filter went from 17.8 MB to 1.2 MB",
            "All text lives in content files and every tuning number in one config, so the game can be rebalanced without touching logic",
            "A scripted bot plays a full run in a headless browser, title screen to results, and reports pass or fail at each step",
            "Scores, the leaderboard and account claims run on Kinetic.email's own backend"
          ]
        }
      ],
      plannedFeatures: [
        "Monthly leaderboards, with rewards for the top players each month"
      ],
      callToAction: {
        primary: {
          label: "Play Bolt",
          url: "https://bolt.kinetic.email/"
        },
        secondary: {
          label: "Work with me",
          url: "/#work-with-me"
        }
      }
    }
  },
  {
    title: "Money Never Sleeps",
    slug: "money-never-sleeps",
    description: "A fantasy sports platform for groups who take it seriously: an NBA and WNBA dynasty on real contracts, NFL pick'em, fantasy golf, and March Madness, all in one app with one login. Every player carries his actual NBA deal, with a real salary cap and aprons that cost you. Bump, an AI general manager you talk to out loud, sets lineups, works the wire, and runs the trade math. The native iPhone app is in beta, with Android close behind.",
    iconName: "DollarSign",
    link: "https://mnsfantasy.com/",
    ariaLabel: "View MNS Fantasy website",
    status: "Prod",
    techStack: ["React", "TypeScript", "Vite", "Tailwind CSS", "Clerk", "Neon Postgres", "Drizzle ORM", "Claude API", "ElevenLabs", "SwiftUI", "Kotlin", "Alchemy API", "CoinGecko API", "Resend", "Vercel"],
    repos: ["mns", "mns-fantasy", "mns-ui", "bball-mns-fantasy", "nfl-mns-fantasy", "golf-mns-fantasy", "ncaa-mns-fantasy"],
    comingSoonApps: ["ios", "android"],
    // Media lives in public/media/mns: section crops of the live
    // mnsfantasy.com landing, the keeper planner (from the mns-fantasy
    // preview-shots), and a loop of Bump's sample carousel. Still wanted:
    // iPhone screenshots (Bump voice mode, a league Home) for the app section.
    modalContent: {
      heroMedia: {
        type: "image",
        src: "/media/mns/front-office.jpg",
        width: 1600,
        height: 1116,
        alt: "MNS Fantasy home: Run your team like a front office. A sample payroll on real NBA contracts sits $8.5M over the first apron, and Bump proposes a trade to get under it."
      },
      overview: "Money Never Sleeps started as one fantasy basketball dynasty league with real NBA salary cap rules and a prize pool held in crypto. It's now MNS Fantasy: a platform where five games share one app, one login, one design system, and one AI general manager. On October 12, 2026 every game moved into mnsfantasy.com in a single cutover, the NBA dynasty opened for its first season, and Bump learned to talk.",
      detailSections: [
        {
          heading: "A real league, with real money problems",
          body: "The NBA dynasty is the flagship. Every player costs what his actual NBA contract pays, so bargains are real bargains and stars come with real consequences. Teams build under a cap ladder that mirrors the NBA's: spend freely under the first apron, pay a one-time fee to cross it, pay per million over the second, and never cross the hard cap.",
          media: [
            { type: "image", src: "/media/mns/cap-ladder.jpg", width: 1600, height: 1098, alt: "The NBA dynasty rules: real contracts, nine head-to-head categories, eight keepers priced by round, nightly lineups, and the cap ladder from $0 to the $272M hard cap", caption: "Real contracts, nine categories, and a cap ladder with teeth." }
          ],
          bullets: [
            "Nine-category head-to-head matchups, with lineups set by the night; each player locks at his own tip-off",
            "Up to eight keepers, each priced by a draft round, with rookies priced by their draft slot",
            "Rookie draft on the shared draft engine, with traded picks changing hands on the board",
            "League setup reads the real NBA schedule, light weeks included",
            "The WNBA runs the same dynasty game on its own calendar, from the same module"
          ]
        },
        {
          heading: "Keeper season",
          body: "Before the season, every team plans its keepers with last season's stats on every player, sorted by a category z-score per dollar. Members save competing ideas, submit one, and can change their plan any time until the commissioner locks keepers. The cap meter and the cost of each open spot update as they go.",
          media: [
            { type: "image", src: "/media/mns/keepers.jpg", width: 1280, height: 1370, alt: "The keeper planner: a roster table with salary, keeper round and last season's nine-category stats, beside a cap meter and the team's draft rounds", caption: "Plan up to eight keepers against the cap." }
          ]
        },
        {
          heading: "Bump, your AI general manager",
          body: "Tap the mic and talk the way you'd talk to your GM. Bump answers out loud, streams his thinking as he goes, and puts the exact facts on screen (picks, spreads, salaries, rounds) while he speaks. He knows where your league is in its season, so he won't suggest a waiver claim during keeper season.",
          media: [
            { type: "video", src: "/media/mns/bump.mp4", poster: "/media/mns/bump.jpg", width: 900, height: 1280, alt: "Bump cycling through sample requests: a win-now trade, tonight's lineup, a move for more games this week, and a free agent who helps steals", caption: "Ask for a trade, a lineup, or a free agent. He shows his math." }
          ],
          bullets: [
            "Evaluates and proposes trades, running both sides' cap math before anything is sent",
            "Ranks the waiver wire by value per $1M and checks each claim fits your cap",
            "Sets a whole week of lineups at once, and saves and submits keeper plans",
            "In the NFL pool, reads out your picks and puts them on screen",
            "Acts with your own login, so he can do anything you can and nothing you can't, and reads back every move for your yes first"
          ],
          footer: "Voice runs on ElevenLabs with the device voice as a free fallback, and Bump stops talking the moment you talk over him."
        },
        {
          heading: "Track the pot like a portfolio",
          body: "The prize pool can sit in cash, crypto, or both. Point MNS at the league's public Ethereum wallet and the pot's live value counts in, priced in real time. Every payout is a share of the pot, so the champion's prize rises and falls with it. It's tracked, never handled: no money moves through MNS, and the commissioner holds the pot the way the league always has.",
          media: [
            { type: "image", src: "/media/mns/prize-pool.jpg", width: 1600, height: 1038, alt: "A sample prize pool held in Bitcoin, charted over 30 days, with each payout shown as a share of the pot", caption: "Every payout is a share of a live pot." }
          ]
        },
        {
          heading: "One login. Every game.",
          body: "NBA and WNBA dynasty leagues, NFL pick'em against the spread, PGA fantasy golf with waivers between events, and March Madness picked by seed tier. Each game used to be its own app on its own subdomain. Now each is a module inside one app, and every old link still lands on the same page. Sign in and you land in the league you were in last.",
          media: [
            { type: "image", src: "/media/mns/every-game.jpg", width: 1600, height: 772, alt: "The five MNS games: NBA Dynasty, NFL Pick'em, WNBA Dynasty, PGA Fantasy Golf, and March Madness", caption: "Five games, one app." }
          ],
          bullets: [
            "One navigation model everywhere: the same Home · Play · Standings tabs in every game, and one ☰ menu listing your active leagues",
            "A 60-second rule as a shipping gate: a member finishes the week's action in under a minute, at most two taps from login, or the design doesn't ship",
            "Built for everyone in the group, with an 18px base, large tap targets, and measured AA contrast in both light and dark themes"
          ]
        },
        {
          heading: "In your pocket",
          body: "Native iPhone (SwiftUI) and Android (Kotlin + Jetpack Compose) apps share the website's login and cover every game: NFL picks and manager tools, basketball leagues with the keeper planner, matchups and transactions, golf pools, NCAA leagues, and Bump in voice mode. The iPhone app is in beta on TestFlight, with the App Store and Google Play coming soon."
        },
        {
          heading: "Engineering details",
          bullets: [
            "The Singularity: five separate apps merged into one in a single cutover. Each old subdomain 308-redirects to mnsfantasy.com/<game> with its path and query intact, and its API is rewritten to the game's new endpoint, so open tabs and old links kept working",
            "Each game is a lazy-loaded module with its own strict TypeScript build and serverless API, so one game's update never ships inside another's code",
            "One hub owns drafts: a shared draft engine that knows nothing about any sport. Games push an item pool and read picks back",
            "Basketball is one module serving two sports, with each request scoped to its sport and separate Postgres schemas, so no rows are shared",
            "mns-ui, a shared design system (tokens, light and dark themes, components) synced into every app, so pages compose and never restyle",
            "Every commit and build is scanned for secrets before it can ship"
          ]
        }
      ],
      technicalDetails: "React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, and Framer Motion on the web, with Vercel serverless functions for the API. Clerk for one login across web and native; Neon serverless Postgres with Drizzle ORM, one schema per game. Bump runs on the Claude API with tool use against the same APIs the app calls, and speaks through ElevenLabs. Alchemy reads the league's wallet and CoinGecko prices it, and Resend sends the branded email suite. Native apps in SwiftUI and Kotlin/Jetpack Compose. Solo-built: product, design system, web, native apps, and the AI agent.",
      callToAction: {
        primary: {
          label: "Visit MNS Fantasy",
          url: "https://mnsfantasy.com/"
        },
        secondary: {
          label: "Work with me",
          url: "/#work-with-me"
        }
      }
    }
  },
  {
    title: "OutlookSucks.email",
    slug: "outlooksucks",
    description: "An email builder for the one inbox that still renders like it's 2007. Classic Outlook for Windows draws email with Microsoft Word, so anything modern breaks. OutlookSucks.email builds the email from your brand's approved blocks: drag them into place, type straight onto the canvas, then download a real Outlook template (.oft) your team opens and sends. The table soup is already written. No account needed.",
    iconName: "MailX",
    link: "https://www.outlooksucks.email/",
    ariaLabel: "View OutlookSucks.email",
    status: "MVP",
    techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Claude API", "Tiptap", "dnd-kit", "Zod", "Clerk", "Supabase", "Vitest", "Vercel"],
    repos: ["outlook-template"],
    // Media lives in public/media/outlooksucks: recordings and crops of the
    // live site in no-account mode. The brands are the app's own fictional
    // samples. AI is off on the live site until its API key is set, so the
    // page describes the AI loop without showing it run.
    modalContent: {
      heroMedia: {
        type: "video",
        src: "/media/outlooksucks/hero.mp4",
        poster: "/media/outlooksucks/hero.jpg",
        width: 848,
        height: 576,
        alt: "The OutlookSucks.email home page: Outlook sucks, your emails don't have to. Hovering the sample email X-rays it into the nested tables Outlook demands."
      },
      overview: "Classic Outlook for Windows renders email with Microsoft Word's engine. Flexbox, grid, rounded corners and media queries all fail there, so every internal email that has to look right ends up as hand-written nested tables. OutlookSucks.email writes those tables for you. You build the email visually from a fixed set of brand-approved blocks, and download a real Outlook template your team opens and sends.",
      detailSections: [
        {
          heading: "The problem, in one ticker",
          body: "The home page makes the case on a loop: \"Does display:flex work in Outlook for Windows? NO.\" The ticker draws on Can I email's support data, which lists about 200 features with no support at all in classic Outlook for Windows.",
          media: [
            { type: "video", src: "/media/outlooksucks/ticker.mp4", poster: "/media/outlooksucks/ticker.jpg", width: 848, height: 128, alt: "A rotating ticker asking whether CSS features like display:flex, display:grid and border-radius work in Outlook for Windows, each answered with a red NO stamp", caption: "Every answer is no." }
          ]
        },
        {
          heading: "Start from an example",
          body: "Three ready-made emails show what comes out: an event invite, a two-column team newsletter, and a service notice. Each one belongs to a sample brand with its own colours, fonts and voice. Open one and it's yours to edit. Drafts live in your browser, so there's nothing to sign up for.",
          media: [
            { type: "image", src: "/media/outlooksucks/examples.jpg", width: 1080, height: 600, alt: "Three example emails: a Harbor & Pine spring town hall invite, the Lumen Labs team newsletter in two columns, and a Copperfield Group scheduled maintenance notice", caption: "Real output from the renderer, not mock-ups." }
          ]
        },
        {
          heading: "Edit on the email itself",
          body: "Click any text on the canvas and type. A floating toolbar handles size, alignment, colour and spacing, and the inspector holds every setting for the selected block. Drag blocks in from the side panel, or split a row into two or three columns.",
          media: [
            { type: "video", src: "/media/outlooksucks/editor.mp4", poster: "/media/outlooksucks/editor.jpg", width: 1440, height: 900, alt: "The editor: the headline is retyped on the canvas from Spring town hall to Summer town hall, and a divider is dragged from the block list into the email", caption: "Type on the canvas, drag in a block." }
          ],
          bullets: [
            "Blocks: logo header, hero image, headline and body, button, divider, social icons, footer, and rows of columns",
            "Hold Option (Alt) to see every block's padding, and step it in 5px increments",
            "Undo and redo, an image library, and a warning when an image is too low-resolution to look sharp",
            "Missing links and leftover placeholders are listed under Unresolved before anything ships"
          ]
        },
        {
          heading: "AI that edits, not generates",
          body: "Describe the email, or attach a design comp as an image or PDF, and Claude builds the first draft from the brand's own blocks. The model never writes HTML. It returns a short list of operations (add, update, move or remove a block, set the subject), and each one is checked against that block's schema. Either the whole set applies or none of it does.",
          bullets: [
            "If validation fails, the errors go back to the model for one retry",
            "Blocks the request didn't touch stay exactly as they were",
            "The model can't set image sources, and writes [[PLACEHOLDER]] instead of inventing facts or links. Placeholders are flagged before export",
            "If you keep editing while it works, you choose whether to apply its changes on top of yours or discard them. Every AI change is a single undo step"
          ],
          footer: "The AI assistant is built and tested against a scripted model. It goes live on the site once its production key is set."
        },
        {
          heading: "A real Outlook template, written byte by byte",
          body: "An .oft is a Microsoft compound file, the same format as an old Word document. Instead of using a generic library, I wrote the file writer myself, to control the details Outlook's reader depends on. Export is a ZIP with the template and a README of instructions. The export dialog says plainly what has been verified and what hasn't.",
          media: [
            { type: "image", src: "/media/outlooksucks/export.jpg", width: 740, height: 900, alt: "The Export dialog: Outlook template (.oft) selected, with badges for generation implemented, structural checks passed and Outlook verified not yet; the Mac template marked experimental and unavailable; and two unresolved items to acknowledge", caption: "Export says exactly what's been verified." }
          ],
          bullets: [
            "A from-scratch MS-CFB and MS-OXMSG writer. An .oft differs from an .msg only by one class ID on the root entry",
            "Images travel inside the file as inline attachments, so recipients never load them from the app",
            "Each file is read back by two independent parsers, plus strict Python checks of the file's internal structure",
            "An Outlook for Mac exporter is built, but stays switched off until it's checked against a template saved by Outlook for Mac"
          ]
        },
        {
          heading: "Engineering details",
          bullets: [
            "One renderer feeds both the preview and every export: tables, inline styles, explicit image sizes, a fixed 600px width. Tests fail if a class, a media query, flexbox or grid gets in",
            "Emails are stored as structured JSON, never HTML. Rich text is a restricted Tiptap editor, and pasted content is cut down to bold, italic, links and bullets",
            "Links must be https, http or mailto, and every piece of text is escaped",
            "Signing in is optional. Accounts run on Clerk and Supabase, where row-level security keeps each user to their own emails and images",
            "Revision numbers stop two open tabs from silently overwriting each other",
            "More than 100 tests, covering hostile pastes, malformed AI output, unsafe links, and access to other users' data"
          ]
        }
      ],
      technicalDetails: "Next.js 16 and React 19 with TypeScript and Tailwind CSS, deployed on Vercel. The Claude API with structured outputs drafts emails as validated operations. Tiptap powers the restricted rich-text editing, dnd-kit the drag and drop, and Zod the per-block schemas. The .oft writer is a custom TypeScript implementation of Microsoft's compound file and Outlook message formats. Optional accounts run on Clerk with Supabase Postgres and Storage behind row-level security. Tested with Vitest, with Python structural checks on the exported files.",
      callToAction: {
        primary: {
          label: "Build an email",
          url: "https://www.outlooksucks.email/"
        },
        secondary: {
          label: "Work with me",
          url: "/#work-with-me"
        }
      }
    }
  },
  {
    title: "Buddy Cup",
    slug: "buddy-cup",
    description: "A multi-tenant Ryder-Cup-style platform that brings real match-play scoring to the buddy golf trip. Navigate actual match-play math with handicap strokes auto-allocated by stroke index, dormie tracking, and closeouts (3&2, 4&3) computed the moment the deciding hole posts. Manage your entire trip from one phone — courses, players, tee times, matchups, even the welcome dinner. Snap a scorecard photo and AI reads par and stroke index for all 18 holes. The team feed runs hot with score posts, trash talk, and photos, while team and individual leaderboards update the second a putt drops. Side games (skins, Nassau, Vegas, presses) run alongside the cup, and a native iPhone app with an Apple Watch companion puts score entry on your wrist. Defend the cup.",
    iconName: "LandPlot",
    link: "https://www.buddycup.golf/",
    ariaLabel: "View Buddy Cup website",
    status: "MVP",
    techStack: ["Next.js", "TypeScript", "Neon Postgres", "Drizzle ORM", "Clerk Auth", "Claude API", "OpenAI API", "TanStack Query", "Tailwind CSS", "SwiftUI", "Vercel"],
    repos: ["PERN"],
    comingSoonApps: ["ios"],
    // Media lives in public/media/buddycup: section crops of the live
    // buddycup.golf landing. Skip its hero: the golf-ball image behind the
    // logo carries an iStock watermark. Still wanted: iPhone + Watch shots.
    modalContent: {
      heroMedia: {
        type: "image",
        src: "/media/buddycup/arcade-matchup.jpg",
        width: 1060,
        height: 580,
        alt: "An arcade matchup card: two players from Hacks face two from Chunkers as pixelated NBA Jam-style portraits, with handicap-driven rating bars"
      },
      overview: "Run your trip. Crown your champion. Buddy Cup is a multi-tenant Ryder-Cup-style platform that brings real match-play scoring to the buddy golf trip — courses, players, tee times, matchups, live leaderboards, and the surrounding chaos, all managed from one phone.",
      detailSections: [
        {
          heading: "The idea",
          body: "Every buddy golf trip has the same problem: someone becomes the human spreadsheet. Tee times live in a group text, matchups on a napkin, and nobody can actually score match play with handicaps — so the \"cup\" gets settled by vibes. Buddy Cup replaces all of it. From signed-up to first tee shot in an afternoon: create the trip, invite your buddies, snap your scorecards, schedule your cup, and plan the surrounding chaos — flights, shuttles, dinners, the post-round bar stop — all on one shared, day-by-day timeline next to the golf.",
          media: [
            { type: "image", src: "/media/buddycup/schedule.jpg", width: 1600, height: 1178, alt: "The trip itinerary: a day's hotel check-in, three 2v2 match-play tee times with each player's handicap, and the welcome dinner", caption: "The whole trip on one day-by-day timeline." }
          ]
        },
        {
          heading: "Inside a trip",
          body: "Here's what a four-day cup looks like from the inside. Pick a day: the cup score updates through that day, every match shows its result or its live status, and every player's net score for the round sits beside it. Saturday is mid-round, so four singles matches are still live.",
          media: [
            { type: "diagram", diagram: "buddycup-trip", alt: "An interactive sample trip with day tabs: the cup score through each day, every match result or live status, and an individual net-to-par leaderboard", caption: "A sample trip. Tap a day." }
          ]
        },
        {
          heading: "Signature features",
          media: [
            { type: "image", src: "/media/buddycup/live-scoring.jpg", width: 980, height: 880, alt: "Live cup standings: Hacks 8½, Chunkers 6½ with 9 of 15 matches in the books, above an individual leaderboard", caption: "The leaderboard that fits in your back pocket." },
            { type: "image", src: "/media/buddycup/feed.jpg", width: 880, height: 1254, alt: "The trip feed: a posted round at Pinehurst No. 2, trash talk, and emoji reactions", caption: "Trash talk, photos, and receipts." }
          ],
          bullets: [
            "Real match-play scoring — not stroke-play with a coat of paint. The engine speaks the actual language of the Ryder Cup: DORMIE, AS, 3&2. Handicap strokes are allocated USGA-style against each hole's stroke index, net scores are compared per hole, and closeouts are detected the moment a match becomes mathematically over. Supports singles, 2v2 best ball, two-man aggregate, scramble, and house formats — with multiple handicap methods selectable per match",
            "AI scorecard reader — adding a course used to mean typing 54+ numbers. Now you photograph the scorecard and Claude's vision model extracts par, stroke index, and per-tee yardage/rating/slope for all 18 holes — with validation that falls back to manual entry rather than ever writing garbage data",
            "Arcade matchup portraits — players upload a photo and an AI image pipeline returns a 1994-NBA-Jam-digitizer version of them: pixelated, palette-crushed, transparent background, composited onto gold-framed matchup cards with team-color glows, CRT scanlines, and handicap-driven rating bars. Matchup reveals feel like a fight card",
            "The feed — a team chat built for the trip, not for productivity. Score posts, hole-tagged photos, emoji reactions, and trash talk — auto-moderated by an image-moderation service so admins don't have to babysit",
            "Live cup scoreboard — broadcast-graphics hierarchy: team total on top (\"8½ – 6½, 6 points left\"), per-match status cards and an individual leaderboard below, updating as holes post",
            "Lazy-claim roster — the admin seeds every player slot with email, nickname, and handicap; players claim their slot on first login via magic link. The trip is fully operational on day one even if half the group never signs in"
          ]
        },
        {
          heading: "More games than the cup",
          body: "A buddy trip isn't only the cup. Every round can carry its own side action, scored by the same engine and kept separate from cup points:",
          bullets: [
            "Formats: singles, 2v2 best ball, two-man aggregate, scramble, and stroke play, resolved by match play, Stableford, or stroke",
            "30 Ball and 40 Ball: each side commits a budget of balls hole by hole, with a pace rule that keeps the budget reachable and scores net against par",
            "Bingo Bango Bongo, plus a game pack with Skins, Vegas, and Quota and a named Nassau preset",
            "Presses: match-play side bets tracked per match, never counted toward the cup"
          ]
        },
        {
          heading: "On the course: iPhone and Apple Watch",
          body: "A native SwiftUI iPhone app shares the website's Clerk sign-in and covers the trip end to end: the cup, the schedule, the feed, score entry, and even building matches and new events. An Apple Watch companion lets you pick your group and enter hole scores from your wrist, without pulling out your phone mid-round."
        },
        {
          heading: "Build strategy",
          bullets: [
            "The scoring engine is a pure-function package: match-play math is the most algorithmically important code in the app, so it lives in its own workspace package with zero database or framework dependencies — inputs in, results out — covered by unit and property-based tests that make exotic formats safe to add",
            "Multi-tenant from day one: every domain table was trip-scoped while v1 served a single real 12-man trip. That insurance paid off: the trip-creation wizard, invites, and trip kinds (multi-day trips, one-day outings, single matches) shipped as routing and forms, not a rewrite",
            "Permissions in the application layer: all authorization cascades through one set of helpers — platform admin → trip admin → captain → self — so a permission rule is one function, not a policy scattered across tables",
            "AI with a safety net: the scorecard reader validates its output and falls back to manual entry, and portrait generation never destroys the source photo. AI accelerates the happy path; it never gatekeeps it",
            "Polling-first realtime: golf doesn't need millisecond updates. TanStack Query polling keeps the leaderboard live with a fraction of the infrastructure of WebSockets — architecture matched to the actual problem",
            "Built against a real trip: the whole product is pressure-tested by an actual 12-man, 6-round cup — real handicaps, real tee times, real trash talk. Nothing ships that wouldn't survive contact with 12 opinionated golfers"
          ]
        }
      ],
      technicalDetails: "Next.js (App Router) with TypeScript and React Server Components — client components only where interactivity demands it. Neon serverless Postgres with Drizzle ORM (schema-as-code as the single source of truth); Clerk magic-link auth with a layered permission model. AI: Anthropic Claude (vision + extended thinking) for scorecard extraction, OpenAI gpt-image-1 for arcade portraits, Sightengine for feed moderation. UI: Tailwind CSS v4, Framer Motion, dnd-kit, and TanStack Query for server state and polling-based live updates. Vercel hosting with Vercel Blob storage, Sharp image processing, and Resend + React Email for delivery.",
      plannedFeatures: [
        "Trip Memoir Engine — every hole-tagged photo, score, and feed post is already structured to fuel AI-generated nightly recaps and a post-trip highlight video (Remotion-based), with narrated audio",
        "GHIN integration, trophy room, and record book — season-over-season rivalry history"
      ],
      callToAction: {
        primary: {
          label: "Visit BuddyCup.golf",
          url: "https://www.buddycup.golf/"
        },
        secondary: {
          label: "Work with me",
          url: "/#work-with-me"
        }
      }
    }
  },
  {
    title: "Human-Diet.com",
    slug: "human-diet",
    description: "Walk through 300,000 years of eating. A man, a woman and a child walk a three.js world from forager camps through the ice age, the first farms, cities and factories to today, on a road whose lanes are the diet itself. Their clothes, height and weight change with the era, and a live readout tracks life expectancy, body size and energy use. Under the world, a strictly linear timeline shows the scale: almost all of the change sits in the last sliver. Every number is tied to one of 95 checked sources.",
    iconName: "Beef",
    link: "https://www.human-diet.com/",
    ariaLabel: "View Human-Diet.com project page",
    status: "Prod",
    techStack: ["React", "TypeScript", "Vite", "three.js", "WebGL", "Canvas", "Framer Motion", "Tailwind CSS", "Vercel"],
    repos: ["1-pixel-health"],
    showGitStats: false,
    // Media lives in public/media/humandiet: a scroll recording of the live
    // site (sped up 1.6x) and stills from the same session, plus crops of
    // the Objects and Method & Sources tabs. Re-recorded Nov 2026 with the
    // finished Blender models.
    modalContent: {
      heroMedia: {
        type: "video",
        src: "/media/humandiet/walk.mp4",
        poster: "/media/humandiet/walk.jpg",
        width: 1120,
        height: 700,
        alt: "Scrolling through Human-Diet.com: three walkers cross a 3D world from forager camps past the first farms and towns to a modern landscape of refineries and monocrops, while the year counter runs from 300,000 BCE to 2025 and the diet lanes under their feet shift from meat and plants to seed oils and processed food"
      },
      overview: "For nearly all of human history we ate one broadly stable diet. Then, in the last few lifetimes, seed oils and ultra-processed food rewrote it. Human Diet makes you feel that instead of reading it: you scroll, and three people walk from 300,000 years ago to today, while the world, their bodies and the food under their feet change around them.",
      detailSections: [
        {
          heading: "A walk through 300,000 years",
          body: "The road is the data. Its lanes are the eight food groups, each as wide as its share of the diet, so the road itself changes colour as the walkers move through time. The world around it changes too: forager camps and open grassland, the snow and mammoths of the ice age, the first fields and villages, stone towns, then factories, monocrops and seed-oil refineries. Fifteen chapters tell the story along the way, each with what people ate, how they prepared it, and the sources behind it.",
          media: [
            { type: "image", src: "/media/humandiet/ice-age.jpg", width: 1800, height: 1125, alt: "18,000 BCE: the walkers cross a snowy ice-age landscape past mammoths and hide tents, beside the chapter Peak reliance on the hunt", caption: "18,000 BCE: peak reliance on the hunt." },
            { type: "image", src: "/media/humandiet/factory.jpg", width: 1800, height: 1125, alt: "1865 CE: a brick factory and canning beside fields, under the chapter The first factory food", caption: "1865: the first factory food." }
          ]
        },
        {
          heading: "Bodies that follow the data",
          body: "The walkers aren't decoration. Their height and weight come from the evidence for each era, and they wear six outfits along the way, from hides and sewn furs to a T-shirt, jeans and sneakers. A readout in the corner tracks the numbers as you go.",
          media: [
            { type: "image", src: "/media/humandiet/convenience.jpg", width: 1800, height: 1125, alt: "1998 CE: the walkers in modern clothes pass factories and a store, with the readout showing life expectancy 76 years, height 176 cm, weight 85 kg and 58% of the diet from seed oils and ultra-processed food", caption: "1998: the golden age of processing." }
          ],
          bullets: [
            "Life expectancy at birth, and the median age at death",
            "Adult height and weight",
            "Energy used per person per year, from about 1,700 kWh for a forager to over 80,000 today",
            "The share of the diet from seed oils and ultra-processed food, from 0% for nearly all of history to 58% today"
          ]
        },
        {
          heading: "Honest scale, kept from the first version",
          body: "On a truthful linear timeline, the modern era is a hair-thin sliver at the edge, so all the drama is invisible. The tempting fix is to stretch the recent past. I built that version early on and threw it out, because it gives the last 200 years the same visual weight as 200,000, which is the exact distortion the project exists to expose.",
          media: [
            { type: "image", src: "/media/humandiet/strip.jpg", width: 1800, height: 180, alt: "The linear timeline strip: about 300,000 years of essentially one diet as flat bands, with all of the change crammed into the last sliver at the right edge", caption: "Every year drawn the same width. All the change is in the last sliver." }
          ],
          footer: "So the timeline strip under the world stays strictly linear, and the walk above it is openly a time-lapse. The walkers slow down as they near the present, from more than a thousand years per step to about six months, and the screen always says what one step is worth. The walk carries the story, and the strip keeps the proportions true."
        },
        {
          heading: "Every number has a source",
          body: "The rebuild came with a full Method & Sources page: 95 checked sources in eight topics, the evidence behind each chapter, and plain notes on what the numbers are and aren't. The diet bands are a stylised reconstruction, not a measurement, and the page says so. Prehistoric shares carry wide uncertainty, and values before about 1800 are reconstructions from many populations.",
          media: [
            { type: "image", src: "/media/humandiet/sources.jpg", width: 1000, height: 1260, alt: "The Method & Sources page: How time is drawn, explaining the linear timeline and the time-lapse walk, and What the numbers are and are not", caption: "Method & Sources: how it's drawn, and what the numbers can't tell you." }
          ]
        },
        {
          heading: "How it's built",
          bullets: [
            "A three.js world built entirely in code: the walkers, animals, plants, buildings and machines are procedural low-poly models, generated and placed per era as the camera moves",
            "The walkers' bodies scale with the data each frame. Girth follows body mass, with children affected less",
            "React, TypeScript and Vite for the app, with Framer Motion tying the whole experience to scroll position",
            "The timeline strip is a hand-built canvas streamgraph, and on devices without WebGL it becomes the whole experience",
            "Diet, body, lifespan and energy curves are structured datasets, each keyed to its sources and interpolated between eras"
          ]
        },
        {
          heading: "A world modelled in Blender",
          body: "The world started as low-poly placeholders, built to be replaced. The site's Objects tab was the production brief, listing each object's real-world size, the era it appears in and the variants it needs. Each one has since been modelled in Blender and swapped in, more than 80 in all, from the rigged walkers to the woolly mammoth.",
          media: [
            { type: "image", src: "/media/humandiet/objects.jpg", width: 1500, height: 1260, alt: "The Objects tab: how to deliver a model (one .glb per object, real-world metres, PBR materials, no baked lighting, no real logos) and the first entries, the man, woman and child walkers", caption: "The model brief lives on the site." }
          ],
          bullets: [
            "Rigged walkers with a real walk cycle in all six era outfits, their height and build following each era's body data",
            "Physically based materials and real-world scale for every object, exported as one compressed .glb per model so it drops straight into the scene",
            "Instanced crop rows and props scattered by the hundred, with Draco-compressed meshes loaded as the walk reaches them, to keep it smooth on a phone"
          ]
        }
      ],
      technicalDetails: "React 18 and TypeScript on Vite, with three.js and WebGL for the walking world, a hand-built canvas streamgraph for the timeline, Framer Motion for scroll-driven animation, and Tailwind CSS. Deployed on Vercel. Data lives in typed modules for diet composition, vitals, chapters and sources, each value keyed to its references.",
      callToAction: {
        primary: {
          label: "Visit Human-Diet.com",
          url: "https://www.human-diet.com/"
        },
        secondary: {
          label: "Work with me",
          url: "/#work-with-me"
        }
      }
    }
  },
  {
    title: "Lansdale '96",
    slug: "lansdale-96",
    description: "A multiplayer snow day in the neighborhood I grew up in. Lansdale, Pennsylvania, winter 1996, rebuilt in the browser from open map data and old photographs: about a square kilometer of real streets, the bank lot, the deli and the town pool. Up to ten friends share a room to throw snowballs, run from angry drivers, play man hunt after dark and street hockey in the parking lot, on a laptop, a phone or a Quest headset.",
    iconName: "Snowflake",
    link: "https://lansdale-1996.vercel.app/",
    ariaLabel: "View Lansdale '96 project page",
    status: "MVP",
    techStack: ["React", "TypeScript", "Vite", "three.js", "React Three Fiber", "WebXR", "Colyseus", "WebSockets", "Node.js", "Vitest", "Playwright", "Vercel", "Render"],
    repos: ["lansdale-1996"],
    // Media lives in public/media/lansdale: stills captured from the live
    // game in Dec 2026 (deli at dusk, the camcorder loading screen, the
    // lobby, E 4th St, the bank lot rink, a snowball aim, the big map and
    // the twelve-kid lineup), plus vr.mp4: a 32 s cut of a Quest headset
    // recording (entering, a snowball at a car, the chase with the
    // rear view), captioned, silent.
    modalContent: {
      heroMedia: {
        type: "video",
        src: "/media/lansdale/vr.mp4",
        poster: "/media/lansdale/vr.jpg",
        width: 1280,
        height: 720,
        alt: "Lansdale '96 in a Quest headset, in three scenes: opening the game from the headset's browser and stepping out in front of a brick row home hung with Christmas lights; winding up and throwing a snowball at a passing red car on a snowy street at night; then running past the corner deli with a rear-view mirror at the top of the view showing the driver chasing"
      },
      overview: "The plan is simple. On the first good snowfall, my friends get a link and one line: meet me at the bank. Lansdale '96 is the neighborhood we grew up in, as it was that winter, built as a multiplayer game that runs in a browser tab. Nobody installs anything or makes an account, and the first thing each of them sees is their own house.",
      detailSections: [
        {
          heading: "A remembered snow day",
          body: "It opens like a home video: a camcorder viewfinder dated Jan. 13 1996, then your kid standing outside their own front door. The picture is graded like old tape, with faded warm colour, haze, grain and soft corners. The sky follows the real position of the sun over Lansdale, so it is dark in the game when it is dark in Pennsylvania, and the street lamps and Christmas lights come on at dusk.",
          media: [
            { type: "image", src: "/media/lansdale/camcorder.jpg", width: 1600, height: 1000, alt: "The loading screen: a camcorder viewfinder with a red REC dot, the words Lansdale, Pennsylvania. Winter, 1996. and the date stamp Jan. 13 1996", caption: "The loading screen is a camcorder viewfinder." },
            { type: "image", src: "/media/lansdale/fourth-st.jpg", width: 1600, height: 1000, alt: "Daylight on E 4th St: a kid stands in a plowed street with tyre tracks, under green street signs for E 4th St and Ridge St, between a sided house and a brick one", caption: "E 4th St at Ridge, mid afternoon." }
          ]
        },
        {
          heading: "A real neighborhood, corrected back to 1996",
          body: "The world is the part of Lansdale between Broad St, Main St, Lansdale Ave and 7th St: about 1.1 km by 0.8 km and more than a thousand buildings. An importer builds it from open map data, with streets from OpenStreetMap and building outlines and addresses from Overture Maps, so every corner has its street signs and most houses carry their real number over the door. That gives the town as it stands today. Everything that was different in 1996 goes into a separate file of hand corrections that is applied on every build.",
          media: [
            { type: "image", src: "/media/lansdale/map.jpg", width: 1600, height: 1000, alt: "The in-game map open over the street view: a grid of streets with every building drawn and numbered", caption: "Every building is on the map, numbered." },
            { type: "image", src: "/media/lansdale/bank-lot.jpg", width: 1600, height: 1000, alt: "The bank parking lot: a brick bank building, plowed asphalt ringed by heaps of shovelled snow and small pines, and a red street hockey net at the far end", caption: "The bank lot, plowed, with the snow heaps as boards." }
          ],
          bullets: [
            "The places that matter are built by hand from photographs: the bank and its lot, the corner deli, the pool house, and rows of homes on 3rd and 4th St",
            "A housing development that went up later is back to being woods",
            "Collisions use a spatial grid over roughly 2,300 boxes, and scenery is merged and drawn in 96 m sections as you approach, so the whole town runs in a tab"
          ]
        },
        {
          heading: "Things to do on a snow day",
          body: "Snow only packs where snow would be: a lawn, an unplowed street, a pile left by the plow. Hold the throw button to see the arc, let go to throw.",
          media: [
            { type: "image", src: "/media/lansdale/aim.jpg", width: 1600, height: 1000, alt: "A kid winds up with a snowball beside a house, arm out, with the throw meter showing above", caption: "Pack one, wind up, let go." },
            { type: "image", src: "/media/lansdale/deli.jpg", width: 1600, height: 1000, alt: "Dusk: a kid in a winter hat stands on a snowy street under a street lamp, in front of a corner deli strung with red and green Christmas lights", caption: "The corner deli at dusk, lights on." }
          ],
          bullets: [
            "Snowball fights, free-for-all or Red against Blue. A snowball through a window leaves it dark and jagged for everyone in the room",
            "Angry drivers: hit a car and the driver gets out and chases whoever threw it. He is a little slower than you, he tackles, and a snowball puts him flat on his back for ten seconds",
            "Man hunt after dark, in teams, with a jail in my old back yard and trash cans, bushes and trees to hide in. Break your friends out and they all run",
            "Street hockey on two rinks, the bank lot and the basketball court by the pool, with plowed snow for boards"
          ]
        },
        {
          heading: "Twelve kids",
          body: "Each friend picks their own kid in the lobby and starts outside their own house. The twelve share one skeleton and one animation library, so a new character is a new model and not a new rig. The outfits are the ones we wore: Starter jackets, team jerseys over hoodies, knit hats with pom-poms.",
          media: [
            { type: "image", src: "/media/lansdale/cast.jpg", width: 1800, height: 326, alt: "Twelve cartoon kids in a row in 1990s winter clothes: Starter jackets, football jerseys, knit hats and baggy jeans", caption: "The winter lineup." }
          ]
        },
        {
          heading: "Multiplayer that holds up",
          body: "The server decides everything that matters. Browsers send inputs, never positions or hits, so a modified client can't award itself anything.",
          media: [
            { type: "image", src: "/media/lansdale/lobby.jpg", width: 1600, height: 1000, alt: "The lobby: a kid in a red and blue knit hat and Giants pullover beside the title Lansdale '96, Snow day. Meet me at the bank, with Play solo and Start a room buttons", caption: "Pick your kid, then play solo or start a room." }
          ],
          bullets: [
            "The server simulates at 30 Hz and sends state at 20 Hz. Your own kid is predicted locally with the same movement code the server runs, then reconciled, so controls respond instantly on a slow connection",
            "Other players and cars are drawn 100 ms in the past and interpolated, so they glide instead of jumping",
            "A snowball is sent once, as a launch position and velocity. Every browser draws the same arc and the server decides what it hit",
            "Measured under 100 ms of simulated lag: a 112 ms action round trip and no prediction correction",
            "A ten-minute soak with four networked clients: 2,280 throws, the same 2,280 impacts on every client, no errors",
            "Rooms of ten by invite link. A dropped player keeps their seat for 20 seconds while the client reconnects"
          ],
          footer: "The game rules live in a package with no rendering or networking in it, so they are tested by stepping them directly. The repository has more than 180 automated tests, plus browser tests that put several real Chromium windows in one room."
        },
        {
          heading: "On a phone, and in a headset",
          body: "On a phone there is a stick for moving, drag to look and buttons for the rest. In a Quest headset it becomes first person: your tracked hands wear mittens, you pack a snowball with either hand and throw it with a real swing, and a hold-to-view mirror shows what is behind you.",
          bullets: [
            "Three levels of picture quality, chosen for the device: the full camcorder look on a computer, a lighter one on phones, and a plain one for machines without a graphics card",
            "Solo play runs the whole simulation in the browser, with no server at all"
          ]
        },
        {
          heading: "How it's built",
          bullets: [
            "A pnpm workspace in TypeScript: a React and React Three Fiber client, a Colyseus game server, and two shared packages for the rules and the world",
            "One movement function shared by client and server, which is what makes prediction exact and unit-testable",
            "The world is data: a manifest of roads, collision boxes, hiding places, rinks and spawn points that the server collides against and the client draws from",
            "Client on Vercel, game server on Render over WebSockets",
            "Built with AI coding agents in about three and a half weeks, over more than a hundred commits"
          ]
        }
      ],
      technicalDetails: "React 19, TypeScript and Vite on the client, with three.js through React Three Fiber and WebXR for the Quest. A Node.js game server on Colyseus 0.18 over WebSockets runs the authoritative simulation at 30 Hz. Shared TypeScript packages hold the movement, snowball, man hunt and hockey rules and the world manifests, tested with Vitest and Playwright. The neighborhood is generated from OpenStreetMap and Overture Maps data. Client on Vercel, server on Render.",
      callToAction: {
        primary: {
          label: "Play Lansdale '96",
          url: "https://lansdale-1996.vercel.app/"
        },
        secondary: {
          label: "Work with me",
          url: "/#work-with-me"
        }
      }
    }
  },
  {
    title: "Agent Army",
    slug: "agent-army",
    description: "A growing fleet of Telegram bots and agents, each with one job it does relentlessly: Hinkie runs my fantasy basketball league and channels the Process, A.I.bert turns text messages into a private self-hosted health data lake, and ITYSL Bot drops the perfect sketch clip into any chat. Chat interfaces, real infrastructure, always on duty.",
    iconName: "Bot",
    link: "",
    ariaLabel: "View Agent Army project details",
    status: "Prod",
    techStack: ["Python", "TypeScript", "Node.js", "Telegram API", "Claude API", "SQLite", "Railway", "Raspberry Pi"],
    repos: ["HinkieBot", "track-everything"],
    showGitStats: false,
    modalContent: {
      overview: "One card, many agents. Agent Army is the collection of bots I build, deploy, and keep on duty \u2014 each with a single job, its own infrastructure, and a personality earned in a group chat.",
      detailSections: [
        {
          heading: "Why an army",
          body: "Bots are the purest form of turning an idea into a working product: a chat interface, a job to do, and no UI to build. Every recruit below runs 24/7 \u2014 some in the cloud on Railway, some on a Raspberry Pi in my house \u2014 and each one taught me something different about building agents people actually use every day."
        }
      ],
      roster: [
        {
          name: "Sam Hinkie Bot",
          tagline: "Digital commissioner and information hub for a fantasy basketball dynasty league",
          iconName: "Trophy",
          status: "Prod",
          images: [
            { src: "/projects/start.png", alt: "Fantasy League Bot welcome screen", caption: "Bot welcome screen showing available commands" },
            { src: "/projects/standings.png", alt: "Live league standings", caption: "Real-time league standings and statistics" },
            { src: "/projects/matchup.png", alt: "Weekly matchup information", caption: "Detailed weekly matchup breakdowns" },
            { src: "/projects/player.png", alt: "Player statistics lookup", caption: "Player stats and information on demand" },
            { src: "/projects/rules.png", alt: "League rules display", caption: "Quick access to league rules and settings" },
            { src: "/projects/responds.png", alt: "Bot interaction examples", caption: "Interactive responses to player queries" }
          ],
          sections: [
            {
              heading: "What it does",
              body: "Named after the legendary NBA executive known for his analytics-driven approach, @Sam_Hinkie_bot brings automation and real-time information to league management \u2014 and delivers daily Hinkie-inspired wisdom to keep the league faithful to the Process.",
              bullets: [
                "Real-time league standings and statistics on command",
                "Automated transaction notifications and updates",
                "Custom commands for league rules and information",
                "Interactive responses to player mentions and queries",
                "Scheduled reminders for important league deadlines"
              ],
              footer: "Built with Python and deployed on Railway for 24/7 uptime. Integrates with Telegram's Bot API for message handling, uses webhooks for real-time updates, and connects to the league database so every answer is live data."
            }
          ]
        },
        {
          name: "A.I.bert E.",
          tagline: "A self-hosted, AI-native personal health data lake operated entirely through a text message",
          iconName: "Activity",
          status: "Prod",
          sections: [
            {
              heading: "What it does",
              body: "Most health apps make you do the work, then hand your most sensitive data to a company. A.I.bert is the opposite: message it in plain English \u2014 \"wore red light glasses before bed,\" \"45 min shoulder workout at gym,\" \"took melatonin and collagen\" \u2014 and it turns the mess of daily life into clean, structured, timestamped health data on hardware I own. Send a selfie and computer vision tracks facial changes over time; send a lab PDF and it extracts every biomarker with reference ranges; a smart ring feeds sleep and steps automatically."
            },
            {
              heading: "How it works",
              body: "One process runs three subsystems over a single SQLite database:",
              bullets: [
                "Ingest \u2014 a Telegram bot handles text, photos, and documents: an LLM parses free text into structured entries, a vision model scores selfies for appearance trends, and a document model turns bloodwork into a biomarker time-series",
                "Wearables \u2014 automatic ingestion from an Oura ring (OAuth cloud pull) and a COLMi R02 read directly over Bluetooth \u2014 no vendor app, no cloud",
                "Analysis \u2014 an on-demand correlation engine (Claude Opus with adaptive thinking) builds timelines, hunts multi-day triggers, and proposes elimination tests \u2014 always citing dates and separating correlation from causation"
              ],
              footer: "The core architectural rule: capture everything raw before processing. Every inbound message is stored verbatim first; the structured layer is derived and always rebuildable. TypeScript (strict), Node.js, SQLite + Drizzle ORM, self-hosted on a Raspberry Pi. Built on one principle: capture everything, lose nothing, and never give it away."
            }
          ]
        },
        {
          name: "ITYSL Bot",
          tagline: "A Telegram inline meme bot for I Think You Should Leave clips \u2014 type a quote in any chat, tap the match, posted instantly",
          iconName: "Clapperboard",
          status: "Prod",
          images: [
            {
              src: "/projects/itysl_bot.png",
              alt: "ITYSL Bot inline search in Telegram",
              caption: "Type @itysl_bot plus a quote — the inline grid surfaces matching clips, tap to post"
            }
          ],
          sections: [
            {
              heading: "Why I built it",
              body: "@gif has been part of Telegram for almost a decade. Then Google shut down Tenor's search API, which suffocated ~90% of the GIFs Telegram surfaced and quietly wrecked an experience millions of people used every day. Someone needed to step up. \"Yeah, I'll do it.\" So I rebuilt the chat feature myself \u2014 stocked with the best meme kit from the show I Think You Should Leave."
            },
            {
              heading: "What it does",
              body: "Type @itysl_bot plus a quote in any chat \u2014 group or DM, without adding the bot \u2014 and a grid of matching clips pops up. Tap one and it posts instantly as you. It fills the hole left when Telegram's GIF search stopped surfacing niche sketch content.",
              bullets: [
                "Inline search everywhere \u2014 @itysl_bot sloppy steaks \u2192 animated thumbnail grid \u2192 tap \u2192 posted. Works in any chat because inline bots ride on Telegram itself; the bot never joins your groups",
                "Fuzzy, ranked matching \u2014 queries match against each clip's quotes (weighted highest, it's what people actually type), then title, then tags. Full phrases (\"who did this\") and loose descriptive words (\"baby award rigged\") both land the right clip",
                "Zero-friction library growth \u2014 DM the bot a GIF or video with a caption and it's saved and searchable in seconds; no redeploys, no file editing",
                "Private by design \u2014 only the admin's account (locked by Telegram user id) can DM it or add clips; everyone else can only use inline search"
              ]
            },
            {
              heading: "How it works",
              bullets: [
                "Telegram hosts all media \u2014 each clip is uploaded once and the bot stores only the returned file_id in a JSON library (~128 clips). Results are served as cached inline results: no CDN, no hosting bill, effectively instant",
                "In-memory fuzzy index \u2014 on boot (and on /reload) the clip library is validated with Zod and indexed with Fuse.js. Inline queries hit only this precomputed index \u2014 no database, no LLM, nothing async in the hot path, because inline results must render as you type",
                "Two media kinds \u2014 mpeg4gif (silent, looping, shows in the animated mosaic on all platforms) and video (keeps sound, previews on mobile; Telegram Desktop renders titled video results as a plain list \u2014 an API limitation)",
                "Self-healing long-polling \u2014 the bot polls Telegram outbound-only (runs behind any home router: no public URL, no webhook), and if polling is ever killed it logs and reconnects after 5s instead of dying silently"
              ],
              footer: "TypeScript on Node 20+, deliberately small: grammY for Telegram, Fuse.js for weighted fuzzy search, Zod for a schema-checked clip library, and a flat JSON file \u2014 git is the database. Supporting ffmpeg scripts handle poster frames, thumbnails, and batch backfills. The design bias throughout: no infrastructure. One process, one JSON file, Telegram as the CDN \u2014 the whole thing runs on a Raspberry Pi."
            }
          ]
        }
      ],
      callToAction: {
        secondary: {
          label: "Work with me",
          url: "/#work-with-me"
        }
      }
    }
  },
  {
    title: "To Posterity",
    slug: "to-posterity",
    description: "A voice-first legacy platform with zero writing required. Tap a wax seal, answer a question out loud, and the recording becomes a letter your family can read, then an illustrated film narrated by your own voice. The name comes from Petrarch's 1350 letter Ad Posteros. A durable AI pipeline handles transcription (Deepgram), the letter and scene plan (Claude), and the artwork (Flux), and the storyteller approves every picture before the film is made.",
    iconName: "Mic",
    link: "https://toposterity.ai",
    ariaLabel: "View To Posterity website",
    status: "MVP",
    techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Supabase", "PostgreSQL", "Trigger.dev", "Deepgram", "Claude API", "Replicate", "FFmpeg", "Playwright", "Vercel"],
    repos: ["story-vault"],
    // Media lives in public/media/posterity. home.jpg is the public homepage.
    // Every signed-in screen is the real UI rendered by the repo's own offline
    // harnesses with a fictional account ("Sam Morgan") and fixture stories, so
    // no family recordings, photos or names appear here.
    modalContent: {
      heroMedia: {
        type: "image",
        src: "/media/posterity/home.jpg",
        width: 1600,
        height: 1000,
        alt: "The To Posterity homepage: the headline Your stories. In your voice. over a photo of a father and son on a dock, with a red wax seal button labelled Tell your first story"
      },
      overview: "To Posterity helps older adults leave their stories behind without typing a word. You answer a question out loud. The recording becomes a letter your family can read, and then an illustrated film narrated by your own voice. It is designed around one rule: someone with no patience for technology has to be able to use it alone.",
      detailSections: [
        {
          heading: "A letter to people not yet born",
          body: "In 1350 Petrarch wrote Ad Posteros, a letter addressed to readers centuries away. The product borrows the idea and the name. Each recording is a letter, and the record button is a wax seal. The home screen doesn't open on a dashboard. It asks one question, such as who taught you to swim, and waits for the answer.",
          media: [
            { type: "image", src: "/media/posterity/studio.jpg", width: 1600, height: 1000, alt: "The signed-in home screen: the question Who taught you to swim? beside a wax seal labelled Start recording, with three recent letters below", caption: "The home screen is a question and a seal. Shown with a sample account." }
          ]
        },
        {
          heading: "Record first, everything else later",
          body: "Recording is one tap and runs for up to ten minutes, with pause and resume. When you finish, the audio is saved on the device before anything is uploaded, so a dropped connection or a closed tab doesn't lose a story. You can listen back, download a copy, and save the letter when you're ready.",
          media: [
            { type: "image", src: "/media/posterity/record.jpg", width: 1600, height: 839, alt: "Three phone screens: a question with the wax seal, a recording in progress with a waveform and Pause and Finish buttons, and the review step with playback, Download a copy and Save letter", caption: "Pick a question, talk, listen back." }
          ],
          bullets: [
            "Drafts are kept on the device and tied to the account that recorded them, so two people sharing a browser never see each other's audio",
            "If the phone is offline when you save, the letter uploads when the connection returns, once",
            "Body text at 20, 24 or 28 pixels, large touch targets, and layouts tested down to a 320 pixel screen at the largest text size"
          ]
        },
        {
          heading: "From a recording to a letter",
          body: "Saving a recording starts a background pipeline. Deepgram transcribes it with a timestamp on every word. Claude turns the transcript into a letter with a title, a summary and themes, keeping the storyteller's own phrasing. The original audio stays beside the letter, and the archive is searchable.",
          media: [
            { type: "image", src: "/media/posterity/letters.jpg", width: 1600, height: 1033, alt: "The letter archive: a search box and three letters, Sunday mornings in the kitchen, My first car and The summer we met, each with a photo, a theme and a running time", caption: "The archive, shown with sample letters." }
          ],
          bullets: [
            "The pipeline runs on Trigger.dev and resumes from database state, so a retry never pays twice for a finished step",
            "A reaper task picks up recordings that stall, and an empty transcript fails loudly",
            "One switch turns the pipeline off, so a bad configuration can't swallow recordings"
          ]
        },
        {
          heading: "A film in the storyteller's own voice",
          body: "Any letter can become a film. Claude cuts the story into scenes using the word timestamps, so each cut lands on a sentence. Each scene is drawn as a storybook illustration, and FFmpeg assembles the film with slow camera moves and crossfades timed to the audio. The narration is the original recording, with its pauses and its laughter. The first film ran six minutes across twelve scenes and cost about 65 cents to make.",
          media: [
            { type: "image", src: "/media/posterity/film.jpg", width: 1600, height: 1060, alt: "Three steps of picture review: Picture 1 of 3 with Looks good and Change picture buttons, a request to redraw picture 2 in the evening, and all three pictures approved with a button to make the film", caption: "Picture review, one scene at a time. Sample drawings stand in for the illustrations." }
          ],
          bullets: [
            "Review is one picture at a time with two large buttons: Looks good, or Change picture",
            "Changing a picture redraws that scene only, and the storyteller is told it may cost money first",
            "Progress is saved, approvals can be undone, and earlier versions of a film are kept",
            "Or choose Make it for me and skip the review"
          ]
        },
        {
          heading: "The same people in every scene",
          body: "The hard problem in illustrating a life story is continuity. Dad has to look like Dad in scene two and in scene nine, and like a younger man in a story from 1975. Each account keeps a cast of the people in its stories, with photos and descriptions. For any one story you can choose how each person looked at that time.",
          bullets: [
            "Names are matched to the cast, so \"my dad\" and his nickname are the same person in every story",
            "Each look carries its own ID, so a person's appearance at one age never leaks into a scene from another",
            "Approved artwork guides later scenes as a colour palette only. Passing whole frames made the model copy the pose and camera angle, so they are reduced to their five main colours",
            "A new photo affects newly drawn scenes and leaves approved ones alone"
          ],
          footer: "One limit is still open. The illustration model anchors on one photographed person per picture, so a scene with two of them holds one likeness more closely than the other."
        },
        {
          heading: "Private by default",
          body: "These are family recordings and photos, so nothing is shared unless the storyteller shares it. The database enforces row-level security, and all audio, pictures and films sit in a private bucket under the owner's ID and are served through signed links that expire.",
          bullets: [
            "The film worker reads only the recording owner's audio, and every reference path is checked against that owner before it is used",
            "One active film job per story, enforced by the database, with versioned output paths so a retry can't overwrite a finished film",
            "The whole film flow runs offline against fixtures, so it can be tested without touching real accounts or paid providers"
          ]
        }
      ],
      technicalDetails: "Next.js 16 with the App Router and React 19, TypeScript and Tailwind CSS 4, deployed on Vercel. Supabase provides auth, Postgres with row-level security, and private storage. Trigger.dev runs the background pipeline: Deepgram nova-2 for word-level transcription, Claude for the letter and the scene plan, Flux on Replicate for the illustrations, and FFmpeg with sharp for the render. Integration tests cover the stage logic, a simulated worker interruption and the database rules, and Playwright drives the recording studio and the picture review at phone sizes. Solo-built.",
      callToAction: {
        primary: {
          label: "Visit To Posterity",
          url: "https://toposterity.ai"
        },
        secondary: {
          label: "Work with me",
          url: "/#work-with-me"
        }
      }
    }
  },
  {
    title: "Rocket Pool Tour",
    slug: "rocket-pool-tour",
    description: "The full stack for a new professional billiards league founded by World Champion \"Rocket\" Rodney Morris. A public site teaches Rocket Run-Out©, the league's scoring format. A live score tracker turns every rack into a rating and a handicap. Behind the team login, a partnership CRM tracks deals, and a deck engine generates a custom sponsorship pitch for each brand. Season 1 tips off in 2027.",
    iconName: "Rocket",
    link: "https://therocketpooltour.com/",
    ariaLabel: "View Rocket Pool Tour website",
    status: "Dev",
    techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Supabase", "PostgreSQL", "Upstash Redis", "Zod", "Vitest", "ElevenLabs", "Vercel"],
    repos: ["rocket"],
    // Media lives in public/media/rocket. The CRM and deck shots are the real
    // components rendered locally with FICTIONAL partners (Northwind Air,
    // Crestline Beverage...): the live pipeline holds real brands, contacts,
    // deal amounts and private deck links, none of which may appear here. The
    // deck's closing slide is left out because it carries Rodney's phone and
    // email. The tracker loop is the public demo on /rpt-app.
    modalContent: {
      heroMedia: {
        type: "image",
        src: "/media/rocket/home.jpg",
        width: 1600,
        height: 1000,
        alt: "The Rocket Pool Tour homepage: the RPT logo, the next event in Las Vegas, and the line 40 elite players, 15 weeks, $1.5M+ in prizes, one groundbreaking new format"
      },
      overview: "The Rocket Pool Tour is a professional billiards league built around a new game, Rocket Run-Out©, created by World Champion and Hall of Famer \"Rocket\" Rodney Morris. I built everything the league runs on before its first rack is broken: the public site, the rules, the score tracker and rating system, and the private tools the founders use to sell the league to sponsors.",
      detailSections: [
        {
          heading: "A sport with a scoreboard",
          body: "Most pool is win or lose. In Rocket Run-Out every rack produces a number. A break and run scores 200, a dry break and run 150, a ball-in-hand run 100, and a miss scores 10 points per ball. Players shoot their own racks, so every shot is offense. The format comes in two versions: a 9-ball game for venues and leagues, and an 11-ball Pro game for the tour.",
          media: [
            { type: "image", src: "/media/rocket/scoring.jpg", width: 1240, height: 1110, alt: "The Rocket Run-Out scoring system: 200 for a break and run, 150 for a dry break and run, 100 for a ball-in-hand run, 60 for a salvage after a scratch, and 0 to 50 for an incomplete run", caption: "Five outcomes, each one a number." }
          ],
          footer: "A score on every rack is the point of the whole project. It is what makes ratings, handicaps, leaderboards, and live betting lines possible in a sport that has never had them."
        },
        {
          heading: "The RRO app: every rack, rated",
          body: "The score tracker is live on the web. Choose 9 or 11 balls and 5 or 10 racks, then score each rack with four inputs: the break, ball-in-hand, balls pocketed, and the 8. The score updates as you tap. Finish a five-rack match and it counts toward your rating. The app page runs the real tracker on the real rules, with nothing saved, so visitors can try it before they sign up.",
          media: [
            { type: "video", src: "/media/rocket/tracker.mp4", poster: "/media/rocket/tracker.jpg", width: 600, height: 1200, alt: "The Rocket Run-Out tracker scoring a five-rack match: a break and run for 200, a dry break and run for 150, a ball-in-hand run for 100, a salvage for 30, and another break and run, for 680 in total and a 136.0 average", caption: "A full match in the live demo: five racks, 680 points." }
          ],
          bullets: [
            "One rules engine, written twice: a TypeScript mirror for instant feedback in the UI, and the same rules in Postgres, with a parity test that proves they agree",
            "60 unit tests on the scoring, match and rating math",
            "Usernames as the public identity, and a leaderboard players opt into",
            "Guest opponents in seat two, and native iPhone and Android apps on the same data model next"
          ]
        },
        {
          heading: "The database is the referee",
          body: "No client can post a score. The app sends only what happened at the table, and a Postgres trigger computes the points. Ratings have no write policy at all: only the match-completion function can recompute them. A phone app, a modified browser, or a direct API call gets the same result as the official tracker.",
          media: [
            { type: "image", src: "/media/rocket/rating.jpg", width: 1240, height: 1500, alt: "The Rating and Handicap rules: a rating is the average of your best 8 of your last 11 matches on a 0 to 200 scale, and your handicap is 80% of 200 minus your rating, rounded to the nearest 5", caption: "Best 8 of your last 11 matches makes a rating. The handicap follows from it." }
          ],
          bullets: [
            "Your rating is the average of your best 8 of your last 11 matches, with fewer counted while you build a history",
            "Handicap is 80% of the gap to 200, so a 120 player gets 65 a rack and a handicapped match still rewards skill",
            "Calculated from raw scores only, and tracked separately for each game",
            "The tour plays on raw points. The handicap is for venues and leagues"
          ]
        },
        {
          heading: "A pitch deck for every partner",
          body: "Every brand the league pitches gets its own deck, with its logo on the cover and a case written for its industry: why an airline, a watchmaker, or a sportsbook belongs in pool, and where its name goes on the players, the tables, and the broadcast. Each deck is generated from a single partner record and an industry template, so a new deck is one new record. Sportsbook and technology partners get an extra integration slide.",
          media: [
            { type: "video", src: "/media/rocket/deck.mp4", poster: "/media/rocket/deck.jpg", width: 1600, height: 1000, alt: "A generated sponsorship deck for a sample partner, Northwind Air: the cover, the opportunity, the audience, the three sponsorship surfaces, why now, what RPT is, the format, and the founders", caption: "A generated deck for a sample partner. Real decks go out one brand at a time." }
          ],
          bullets: [
            "More than two dozen bespoke decks across ten industries, all from one slide system",
            "Each deck is shared by an unguessable link. It is rendered on the server, so a recipient's browser never receives another partner's terms",
            "Deck links are kept out of search engines, referrers and caches, and internal previews are for team members only",
            "A separate investor deck lays out the league's thesis, with ElevenLabs narration on mobile"
          ]
        },
        {
          heading: "A CRM built for the deal flow",
          body: "The team portal turns those decks into a pipeline. Every partner appears as a card showing its deal status, how warm the lead is, the main contact, the latest note, and any funding secured. Open a card and you can move the deal, add contacts, and log calls, emails and meetings. Status changes are logged automatically.",
          media: [
            { type: "image", src: "/media/rocket/crm.jpg", width: 1600, height: 1445, alt: "The deal pipeline: totals for deals, active pipeline, closed won and funding secured, filters by status, industry and temperature, and a grid of partner cards", caption: "The pipeline at a glance, shown with sample partners." },
            { type: "image", src: "/media/rocket/crm-detail.jpg", width: 1600, height: 1125, alt: "A deal opened in a side drawer: the deck link, status and temperature controls, funding secured, notes, contacts and the activity log", caption: "Every deal in one drawer: status, contacts and history." }
          ],
          bullets: [
            "Search and filter by status, industry and lead temperature, with hot, active deals sorted to the top",
            "Every write is a server action that checks the input, confirms the user is an admin, and is rate limited per user",
            "Team members are managed from the portal, alongside subscribers and email assets"
          ]
        },
        {
          heading: "Engineering details",
          bullets: [
            "Row-level security on every table, with each admin check going through one Postgres function, so a policy can't quietly fall back to letting everyone in",
            "Privileged database functions trust the logged-in user's session, never an ID passed in the request",
            "Tutorials stream from Supabase Storage with range requests, so the video starts playing before it has fully downloaded",
            "Magic-link and Google sign-in through Supabase Auth, with every team page and deck preview checked for admin access on the server"
          ]
        }
      ],
      technicalDetails: "Next.js 16 with the App Router and React 19 server components, TypeScript and Tailwind CSS 4, deployed on Vercel. Supabase provides Postgres with row-level security, auth and storage. Scoring and ratings run as Postgres triggers and SECURITY DEFINER functions, mirrored in TypeScript and tested with Vitest. Zod validates server actions, and Upstash Redis rate-limits them. Solo-built for the founders: brand site, rules, score tracker, CRM and deck engine.",
      callToAction: {
        primary: {
          label: "Visit the Rocket Pool Tour",
          url: "https://therocketpooltour.com/"
        },
        secondary: {
          label: "Work with me",
          url: "/#work-with-me"
        }
      }
    }
  },
  {
    title: "Amber Mode",
    slug: "amber-mode",
    description: "Amber Mode is a custom screen theme designed to reduce blue light exposure and support healthy circadian rhythms. By shifting to warm amber tones, it minimizes melatonin disruption during evening use while maintaining readability and visual comfort. Try it yourself using the accessibility settings menu above!",
    iconName: "Sun",
    link: "",
    ariaLabel: "Amber Mode modal",
    triggerAmberModal: true,
    status: "Prod",
    techStack: ["React", "Next.js", "TypeScript", "Tailwind CSS"],
    // Media: the site itself in amber (public/media/deck/amber.jpg) and the
    // three spectrum readings in public/Accessibility
    modalContent: {
      heroMedia: {
        type: "image",
        src: "/media/deck/amber.jpg",
        width: 1100,
        height: 687,
        alt: "The seanmun.com home page in Amber Mode: warm amber background, dark brown text and orange accents in place of white and blue"
      },
      overview: "A warm screen theme for the hours before bed. Amber Mode replaces the whites and blues of a normal page with amber tones, and it is built into this site: switch it on with the button on this page, or from the settings menu in the corner.",
      detailSections: [
        {
          heading: "The idea",
          body: "Blue light, especially in the 450–490nm range, suppresses melatonin more than other wavelengths, so a bright white page late at night works against sleep. The usual fix is a night filter laid over a page that was designed for daylight. Amber Mode is a theme in its own right: every background, text colour and accent was chosen for the warm palette, so the page stays readable instead of looking like it sits behind orange glass. It was inspired by the Daylight Computer.",
          links: [{ label: "Daylight Computer Co.", url: "https://daylightcomputer.com/" }]
        },
        {
          heading: "Why less blue light",
          bullets: [
            "Better sleep quality and falling asleep faster",
            "Less eye strain when reading at night",
            "Supports your natural circadian rhythm",
            "May help prevent digital eye strain headaches"
          ]
        },
        {
          heading: "Measured, not guessed",
          body: "I pointed a light spectrum analyzer at the screen in each of the site's three modes and recorded what actually came out. Each chart is scaled to its own tallest peak. In light and dark mode that peak is blue, standing well above everything else. In Amber Mode the balance flips: yellow becomes the tallest, and blue falls to roughly 60% of it. Blue is reduced, not removed.",
          footer: "The readings were taken with a handheld light spectrum analyzer held to the screen, which measures the wavelengths the display actually puts out in each mode. If you want to measure your own screen, it is the one linked below.",
          links: [{ label: "The spectrum analyzer I used", url: "https://amzn.to/40AqBZu" }],
          media: [
            { type: "image", src: "/Accessibility/Light.jpg", width: 1063, height: 556, alt: "Spectrum analyzer reading of the screen in light mode: the tallest peak is blue, near 460nm, with green through red at about 65% of it", caption: "Light mode: blue is the tallest peak." },
            { type: "image", src: "/Accessibility/Dark.jpg", width: 1070, height: 552, alt: "Spectrum analyzer reading of the screen in dark mode: the same shape as light mode, with blue the tallest peak", caption: "Dark mode: the same shape, blue still on top." },
            { type: "image", src: "/Accessibility/Amber.jpg", width: 1087, height: 584, alt: "Spectrum analyzer reading of the screen in Amber Mode: the tallest peak is now yellow, near 620nm, and the blue peak is about 60% of it", caption: "Amber Mode: yellow on top, blue down to about 60% of it." }
          ]
        },
        {
          heading: "When to use it",
          bullets: [
            "One to two hours before bed",
            "Working in a dark or low-light room",
            "Long reading sessions",
            "When a screen is giving you eye fatigue or headaches"
          ]
        },
        {
          heading: "How it's built",
          body: "The theme is one attribute on the page. Switching it swaps a set of CSS variables, so every component picks up the amber palette without knowing which theme it is in. The choice is saved in the browser and is there on the next visit. It sits in the accessibility menu beside light and dark mode, text size and line spacing."
        }
      ],
      callToAction: {
        secondary: {
          label: "Work with me",
          url: "/#work-with-me"
        }
      }
    }
  },
  {
    title: "OrdinalFrame",
    slug: "ordinalframe",
    description: "Bitcoin Ordinals deserve better than a browser tab. OrdinalFrame turns a Raspberry Pi and Waveshare touchscreen into a living art display that showcases your Ordinals directly from the blockchain. The custom hardware pulls inscriptions in real-time with no screenshots or compromises, all wrapped in a custom gold frame.",
    iconName: "Box",
    link: "https://github.com/seanmun/ordinalframe",
    ariaLabel: "View Ordinal Frame project details",
    isLive: false, // Not publicly launched yet - show modal
    status: "MVP",
    techStack: ["Python", "Flask", "JavaScript", "Raspberry Pi"],
    repos: ["ordinalframe"],
    showGitStats: false,
    // Photos are web-sized copies (public/media/ordinalframe) of the
    // originals in public/projects, which are 2-5 MB each
    modalContent: {
      heroMedia: {
        type: "image",
        src: "/media/ordinalframe/display.jpg",
        width: 1600,
        height: 1200,
        alt: "The OrdinalFrame touchscreen in a dark room showing an inscription full screen: a glowing blue cat with X eyes, with progress dots along the bottom"
      },
      overview: "A Raspberry Pi and a touchscreen turned into an always-on frame for Bitcoin Ordinals. Give it a Bitcoin address, pick the inscriptions you want on the wall, and it cycles through them full screen.",
      detailSections: [
        {
          heading: "The idea",
          body: "An Ordinal is art inscribed on Bitcoin itself, and the usual way to look at one is a browser tab on a marketplace. I wanted mine on the wall. OrdinalFrame is a small web app that runs on a Raspberry Pi 5 behind a 10.1-inch touchscreen and does one thing: show the inscriptions an address holds, one at a time, with nothing else on screen."
        },
        {
          heading: "Set it up with an address",
          body: "Setup asks for a public Bitcoin address: legacy, SegWit or Taproot. There is no wallet connection and no keys. The frame looks up every inscription at that address through the Hiro Ordinals API and lays them out in a grid, where you tick the ones to display or use the shortcuts for all, none, or only the rare sats.",
          media: [
            { type: "image", src: "/media/ordinalframe/setup.jpg", width: 1600, height: 1200, alt: "The Ordinal Frame Setup screen running on the touchscreen: a field for a Bitcoin wallet address, a Fetch My Ordinals button, and a short list of what happens next", caption: "Setup, running on the frame itself." }
          ]
        },
        {
          heading: "On the wall",
          bullets: [
            "The frame moves to the next inscription every 30 seconds. Tap to skip ahead, and the timer starts over",
            "Press and hold for the inscription's details, which hide again after five seconds",
            "Some inscriptions are not pictures but small web pages. Those run live inside the frame instead of being shown as a screenshot",
            "The cursor is hidden and text selection is off, so it reads as a frame and not a browser"
          ]
        },
        {
          heading: "The hardware",
          body: "A Raspberry Pi 5 drives a Waveshare 10.1-inch capacitive touchscreen at 1280×800. HDMI carries the picture and USB carries touch, and the Pi rides on the back of the panel.",
          media: [
            { type: "image", src: "/media/ordinalframe/back.jpg", width: 1600, height: 1200, alt: "The back of the display: a Raspberry Pi 5 in an open black case beside the blue Waveshare driver board, joined by an HDMI cable and a white USB cable", caption: "Pi 5 and the Waveshare driver board on the back of the panel." },
            { type: "image", src: "/media/ordinalframe/pi.jpg", width: 1600, height: 1200, alt: "The same hardware from above on a wooden desk in warm light, showing the Raspberry Pi 5 board, the Waveshare board and the cabling", caption: "HDMI for the picture, USB for touch." }
          ]
        },
        {
          heading: "How it's built",
          body: "A Flask server in Python with plain HTML, CSS and JavaScript on the screen. There is no database: the collection and your selection are two JSON files.",
          bullets: [
            "Inscription content passes through the Pi, which rewrites the response headers so web-page inscriptions are allowed to run inside the frame",
            "Calls to the Ordinals API retry with exponential backoff, and results are cached for an hour",
            "Images and web-page inscriptions take separate rendering paths, with a fallback when one fails to load"
          ]
        }
      ],
      technicalDetails: "Python and Flask on a Raspberry Pi 5, a vanilla JavaScript front end, the Hiro Ordinals API for inscription data, and flat JSON files for state.",
      plannedFeatures: [
        "Bitcoin message signature verification to authenticate ownership of displayed Ordinals",
        "Multi-wallet support to display Ordinals from multiple Bitcoin wallets",
        "Collection-based selection to curate and cycle through specific Ordinal collections",
        "Advanced display modes with slideshow timing, transitions, and viewing preferences",
        "Custom frame design - physical frame design has been commissioned for a polished presentation",
        "3D blueprint creation for complete DIY blueprint for 3D printing the frame enclosure"
      ],
      callToAction: {
        primary: {
          label: "View on GitHub",
          url: "https://github.com/seanmun/ordinalframe"
        },
        secondary: {
          label: "Work with me",
          url: "/#work-with-me"
        }
      },
      specialSections: [
        {
          title: "✅ Founder Approved",
          content: "Udi Wertheimer is the co-founder of Taproot Wizards and Quantum Cats—Bitcoin Ordinals projects that blend art, community, and a push for OP_CAT activation to expand Bitcoin's capabilities.",
          image: {
            src: "/projects/udi.jpg",
            alt: "Quantum Cats founder tweet approval"
          },
          highlightColor: "green"
        }
      ]
    }
  },
  {
    title: "RumbleRaffle.com",
    slug: "rumbleraffle",
    description: "RumbleRaffle.com lets friends create Royal Rumble gaming leagues with randomly assigned entrant numbers and real-time elimination tracking. Features automated number distribution and a live event tracker for an authentic WWE Royal Rumble experience where the last man standing wins.",
    iconName: "Medal",
    link: "https://www.rumbleraffle.com/",
    ariaLabel: "View Rumble Raffle website",
    status: "Prod",
    techStack: ["Next.js", "React", "TypeScript", "Supabase", "PostgreSQL", "Resend", "Tailwind CSS", "Vercel"],
    repos: ["RumbleRaffle"],
    // Media lives in public/media/rumbleraffle: crops of the public landing
    // page. Still wanted: the draw, the live tracker and a finished league,
    // which all sit behind a login.
    modalContent: {
      heroMedia: {
        type: "image",
        src: "/media/rumbleraffle/home.jpg",
        width: 1600,
        height: 644,
        alt: "The Rumble Raffle home page: a gold slab-serif wordmark over a purple wrestling ring, with the line Create wrestling raffle leagues with friends and a Get Started button"
      },
      overview: "A free web app for running a Royal Rumble pool with friends. Everyone is dealt some of the 30 entry numbers at random, and whoever holds the number of the wrestler who wins the Rumble wins the pool.",
      detailSections: [
        {
          heading: "The idea",
          body: "The Royal Rumble pool is a watch-party tradition. Thirty wrestlers enter one at a time and nobody knows who comes out at which number, so you draw numbers from a hat and hope. The hat works until someone has to remember who holds what, who has already been thrown out, and who still owes the pot. RumbleRaffle is the hat, the whiteboard and the scorekeeper in one place, on everyone's phone."
        },
        {
          heading: "Set up a league",
          body: "Name the league, pick the event (the men's Rumble, the women's, or both with the pot split 50/50), and set an optional buy-in per entry. A league can be public and listed, public but unlisted, or invite-only. Friends join from a share link or a six-character code that leaves out the look-alike characters, so nobody is squinting at an O and a zero.",
          media: [
            { type: "image", src: "/media/rumbleraffle/how.jpg", width: 1600, height: 522, alt: "The How It Works section of the site in three numbered steps: Create League, Share and Draw, Track Live", caption: "Create the league, share and draw, track it live." }
          ]
        },
        {
          heading: "The draw",
          body: "The league's creator runs the draw once. The server shuffles the numbers 1 to 30 and deals them out evenly, and any left over go to randomly chosen players. A league holds up to 30 people, and one person can hold more than one entry."
        },
        {
          heading: "Fight night",
          body: "There are three ways to follow the match:",
          bullets: [
            "Manual: the league's manager enters each wrestler as they come out and marks each elimination",
            "Pre-filled: for past Rumbles, the entrants are already loaded",
            "Live Sync: I track the match once and every league follows along, with each page checking for updates every three seconds. It shipped on January 31, 2026, the day of that year's Rumble"
          ],
          footer: "Each player can switch between the full grid, every entry, or only their own picks."
        },
        {
          heading: "The finish",
          body: "When one wrestler is left, the site names the winner, works out everyone's placement from the order of eliminations, and emails the results to players who asked for them. The prize pool on screen is the buy-in times the number of entries. RumbleRaffle never touches the money: the manager marks who has paid."
        },
        {
          heading: "How it's built",
          body: "Next.js with the App Router, React 19 and TypeScript. Supabase provides Postgres and sign-in by Google, email and password, or a magic link, and every table is protected by row-level security. Resend sends the email, and it runs on Vercel."
        }
      ],
      plannedFeatures: [
        "Points-based scoring, as an alternative to winner takes all"
      ],
      callToAction: {
        primary: {
          label: "Visit RumbleRaffle",
          url: "https://www.rumbleraffle.com/"
        },
        secondary: {
          label: "Work with me",
          url: "/#work-with-me"
        }
      }
    },
  },
  {
    title: "DraftDayTrades.com",
    slug: "draftdaytrades",
    description: "Draft Day Trades lets sports fans create confidence-based draft prediction pools for NFL, NBA, WNBA, NHL, and MLB drafts. Users predict which players will be drafted at each position and assign strategic confidence points to their picks. The platform features real-time leaderboards and scoring during draft night, creating a competitive experience for friends to enjoy together.",
    iconName: "Trophy",
    link: "https://draftdaytrades.com/",
    ariaLabel: "View Draft Day Trades website",
    status: "Prod",
    techStack: ["React", "Next.js", "TypeScript", "Firebase", "Tailwind CSS", "Vercel"],
    repos: ["draft"],
    // Media lives in public/media/draftdaytrades: crops of the public pages.
    // Still wanted: the pick sheet and a league leaderboard, which sit
    // behind a login.
    modalContent: {
      heroMedia: {
        type: "image",
        src: "/media/draftdaytrades/rankings.jpg",
        width: 1600,
        height: 956,
        alt: "The NFL Mock Drafts 2026 page: twelve expert mock drafts ranked by accuracy, each with correct picks out of 32, points out of 528 and a tier badge, with Claude Opus 4.7 ranked sixth among the human analysts"
      },
      overview: "A free web app for running prediction pools on pro sports drafts. Friends form a private league, each predicts who goes at every pick, and ranks those picks by how sure they are. A public side grades the experts' mock drafts against what actually happened.",
      detailSections: [
        {
          heading: "The idea",
          body: "Everyone has a mock draft in their head on draft night, and nobody is ever held to it. Draft Day Trades makes you commit. You pick a player for every slot, then spend confidence points on the picks you would bet on. Being right about the pick everybody saw coming is worth less than being right about the one you put your points behind.",
          media: [
            { type: "image", src: "/media/draftdaytrades/how.jpg", width: 1600, height: 372, alt: "The site's How It Works section in three cards: Predict Draft Picks, Assign Confidence Points, Compete with Friends", caption: "Predict, weigh your picks, compete." }
          ]
        },
        {
          heading: "Making picks",
          bullets: [
            "Create a league by choosing the sport, the draft year and how many picks to predict. A six-character invite code brings in everyone else",
            "Pick a player for each slot, then give each pick a confidence value from 1 up to the number of picks. Every value can be used once, so moving your top value onto a new pick takes it off the old one",
            "A Chalk button fills the values in draft order, and you can start from any expert's mock draft instead of a blank sheet",
            "Predictions lock when the draft goes live"
          ]
        },
        {
          heading: "Draft night",
          body: "As each real pick is entered, the leaderboard scores it. The right player at the exact slot earns that pick's confidence value, and anything else earns nothing. The board also shows how many points each player can still win, so you know who is out of it before the first round ends. When the draft is marked complete, the top three are shown along with how they want to be paid."
        },
        {
          heading: "Grading the experts",
          body: "Every published mock draft I import is scored with the same system and ranked, with a tier badge that runs from Very Poor to God Mode. Each expert gets a page showing every pick against the real result. For the 2026 NFL draft that meant twelve mocks, and one of them was not from a person: a first-round mock by Claude Opus 4.7 finished sixth.",
          media: [
            { type: "image", src: "/media/draftdaytrades/picks.jpg", width: 1600, height: 830, alt: "A pick-by-pick table from one expert's NBA mock draft: predicted player beside the actual pick for slots 4 to 16, each row marked Correct in green or Wrong in red with the points earned", caption: "One expert's mock, pick by pick, against the real draft." }
          ]
        },
        {
          heading: "How it's built",
          body: "Next.js with the App Router, React 19, TypeScript and Tailwind, on Firebase for the database and sign-in (Google or an emailed link), hosted on Vercel. Mock drafts come in as CSV files, and the importer matches player names loosely: it ignores suffixes like Jr. and III and falls back to the last name, so a mock still lines up when sources spell a name differently."
        }
      ],
      plannedFeatures: [
        "Email notifications",
        "Head-to-head comparison of experts",
        "A mock draft simulator"
      ],
      callToAction: {
        primary: {
          label: "Visit Draft Day Trades",
          url: "https://draftdaytrades.com/"
        },
        secondary: {
          label: "Work with me",
          url: "/#work-with-me"
        }
      }
    },
  }
];

// Tech Stack categories for reference
export const techStackCategories = {
  "Frontend Frameworks": ["React", "Next.js", "Vue.js", "Angular", "Svelte"],
  "Languages": ["TypeScript", "JavaScript", "Python", "HTML/CSS"],
  "Backend/Runtime": ["Node.js", "Express.js", "FastAPI", "Flask"],
  "Databases & Storage": ["Firebase", "Supabase", "MongoDB", "PostgreSQL"],
  "Hosting/Deployment": ["Vercel", "Netlify", "Railway", "AWS", "Heroku"],
  "AI/ML APIs": ["OpenAI API", "Claude API", "Gemini API" , "Venice Token API"],
  "Styling/UI": ["Tailwind CSS", "CSS Modules", "Material UI"],
  "Tools/Services": ["Telegram API", "Stripe API", "GitHub", "Web3", "Raspberry Pi"]
};

// Status configuration
export const statusConfig = {
  "Dev": {
    label: "In Development",
    colorClass: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
  },
  "MVP": {
    label: "MVP",
    colorClass: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
  },
  "Prod": {
    label: "Production",
    colorClass: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
  }
};