const blankMedia = { imageDataUrl: "", pdfBlobUrl: "" };

export const STARTER_TEMPLATES = [
  {
    id: "agency-growth-retainer",
    name: "Agency Growth Retainer",
    proposal: {
      title: "Agency Growth Retainer",
      clientName: "Example Client",
      brandName: "Example Agency",
      accentColor: "#38bdf8",
      readerTheme: "dark",
      watermark: "",
      primaryCtaLabel: "Approve & Book Kickoff",
      primaryCtaUrl: "https://example.com/book",
      secondaryCtaLabel: "Ask a Question",
      secondaryCtaUrl: "mailto:hello@example.com?subject=Question%20about%20Proposal",
      slides: [
        {
          kicker: "01 · GROWTH GOAL",
          heading: "A Focused Retainer for Measurable Growth",
          summary: "Sample scope for a conversion and content retainer. Replace the sample details with your client goals and delivery terms.",
          bullets: [
            "Audit the current funnel and agree on one primary conversion goal",
            "Prioritise the highest-impact landing page and campaign improvements",
            "Review progress weekly with a concise action list",
          ],
          pricing: [],
          ...blankMedia,
        },
        {
          kicker: "02 · SCOPE & CADENCE",
          heading: "Six Weeks from Audit to Handoff",
          summary: "A clear delivery rhythm with defined outputs and client review points.",
          bullets: [
            "Week 1: Analytics review, customer insights and measurement plan",
            "Weeks 2–3: Landing page and campaign improvements",
            "Weeks 4–5: Test, refine and document winning approaches",
            "Week 6: Results review, playbook and next-quarter roadmap",
          ],
          pricing: [],
          ...blankMedia,
        },
        {
          kicker: "03 · INVESTMENT OPTIONS",
          heading: "Choose the Right Delivery Pace",
          summary: "Sample USD pricing. Select one option and adjust scope, tax and payment terms before sending.",
          bullets: [],
          pricing: [
            { name: "Focused Sprint", price: "$3,200 USD", note: "One-time · Three-week focused engagement" },
            { name: "Growth Retainer", price: "$5,400 USD", note: "Monthly · Ongoing optimisation and reporting" },
            { name: "Growth Partner", price: "$7,800 USD", note: "Monthly · Expanded scope and priority delivery" },
          ],
          ...blankMedia,
        },
        {
          kicker: "04 · NEXT STEPS",
          heading: "Approve the Scope and Reserve Kickoff",
          summary: "Confirm the selected option, start date and responsibilities before work begins.",
          bullets: [
            "Client approves one pricing option and the final written scope",
            "Both parties confirm kickoff date, invoice schedule and stakeholders",
            "Any custom legal or payment terms are attached before acceptance",
          ],
          pricing: [],
          ...blankMedia,
        },
      ],
    },
  },
  {
    id: "freelance-website-quote",
    name: "Freelance Website Quote",
    proposal: {
      title: "Freelance Website Quote",
      clientName: "Example Client",
      brandName: "Example Freelancer",
      accentColor: "#34d399",
      readerTheme: "light",
      watermark: "",
      primaryCtaLabel: "Approve Quote",
      primaryCtaUrl: "https://example.com/approve",
      secondaryCtaLabel: "Ask a Question",
      secondaryCtaUrl: "mailto:hello@example.com?subject=Question%20about%20Proposal",
      slides: [
        {
          kicker: "01 · DISCOVERY",
          heading: "A Clear, Fast Website Built Around One Goal",
          summary: "Sample five-page website engagement for a service business. Replace with your discovery notes and success criteria.",
          bullets: [
            "Clarify the audience, primary call to action and required pages",
            "Review existing brand assets, content and technical access",
            "Agree on one measurable launch outcome",
          ],
          pricing: [],
          ...blankMedia,
        },
        {
          kicker: "02 · SCOPE & TIMELINE",
          heading: "Four Weeks from Content to Launch",
          summary: "A compact delivery plan with two structured revision rounds.",
          bullets: [
            "Week 1: Sitemap, wireframes and content checklist",
            "Week 2: Visual direction and homepage design",
            "Week 3: Responsive build and content placement",
            "Week 4: Revisions, accessibility checks and launch handoff",
          ],
          pricing: [],
          ...blankMedia,
        },
        {
          kicker: "03 · PRICING OPTIONS",
          heading: "Pick the Website Package That Fits",
          summary: "Sample USD pricing. Hosting, paid tools, copywriting and tax are excluded unless added to the final scope.",
          bullets: [],
          pricing: [
            { name: "Landing Page", price: "$1,400 USD", note: "One page · Two revision rounds" },
            { name: "Launch Site", price: "$2,800 USD", note: "Up to five pages · Two revision rounds" },
            { name: "Growth Site", price: "$4,600 USD", note: "Up to eight pages · Analytics and launch support" },
          ],
          ...blankMedia,
        },
        {
          kicker: "04 · NEXT STEPS",
          heading: "Confirm the Package and Start Date",
          summary: "Reply with the selected package, then complete the agreed deposit and content checklist.",
          bullets: [
            "Final scope and payment schedule are confirmed in writing",
            "Client supplies content, brand assets and timely feedback",
            "Remaining balance and handoff terms follow the final agreement",
          ],
          pricing: [],
          ...blankMedia,
        },
      ],
    },
  },
  {
    id: "creator-newsletter-media-kit",
    name: "Creator & Newsletter Media Kit",
    proposal: {
      title: "Creator & Newsletter Media Kit",
      clientName: "Example Sponsor",
      brandName: "Example Newsletter",
      accentColor: "#f59e0b",
      readerTheme: "dark",
      watermark: "",
      primaryCtaLabel: "Book a Sponsorship",
      primaryCtaUrl: "https://example.com/sponsor",
      secondaryCtaLabel: "Ask a Question",
      secondaryCtaUrl: "mailto:hello@example.com",
      slides: [
        {
          kicker: "01 · AUDIENCE SNAPSHOT",
          heading: "Reach a Curious, Engaged Niche Audience",
          summary: "Sample media kit only. Replace every figure with current, verifiable audience data before sharing.",
          bullets: [
            "Sample list size: 12,500 subscribers",
            "Sample average open rate: 48%",
            "Sample publishing cadence: one issue each week",
          ],
          pricing: [],
          ...blankMedia,
        },
        {
          kicker: "02 · READER PROFILE",
          heading: "Readers Who Value Practical Recommendations",
          summary: "Describe the real reader, their interests and why the sponsorship is a natural fit.",
          bullets: [
            "Sample interests: independent work, software and productivity",
            "Sample roles: founders, creators and independent professionals",
            "Sample engagement: replies, polls and reader referrals",
          ],
          pricing: [],
          ...blankMedia,
        },
        {
          kicker: "03 · SPONSORSHIP PACKAGES",
          heading: "Simple, Clearly Labelled Sponsorships",
          summary: "Sample USD rates. Availability, placement and usage rights must be confirmed before booking.",
          bullets: [],
          pricing: [
            { name: "Classified Mention", price: "$250 USD", note: "One issue · Short text placement" },
            { name: "Feature Placement", price: "$650 USD", note: "One issue · Logo, copy and one link" },
            { name: "Four-Issue Partner", price: "$2,200 USD", note: "Four issues · Feature placement in each" },
          ],
          ...blankMedia,
        },
        {
          kicker: "04 · BOOKING",
          heading: "Choose a Package and Check Availability",
          summary: "Send your preferred package, target dates and draft creative for review.",
          bullets: [
            "All sponsored placements are clearly disclosed",
            "Creative is subject to fit, accuracy and editorial approval",
            "Final dates, payment and cancellation terms are confirmed in writing",
          ],
          pricing: [],
          ...blankMedia,
        },
      ],
    },
  },
  {
    id: "b2b-30-day-pilot",
    name: "B2B 30-Day Pilot Proposal",
    proposal: {
      title: "B2B 30-Day Pilot Proposal",
      clientName: "Example Client",
      brandName: "Example Consultancy",
      accentColor: "#818cf8",
      readerTheme: "light",
      watermark: "",
      primaryCtaLabel: "Approve 30-Day Pilot",
      primaryCtaUrl: "https://example.com/kickoff",
      secondaryCtaLabel: "Ask a Question",
      secondaryCtaUrl: "mailto:hello@example.com?subject=Question%20about%20Proposal",
      slides: [
        {
          kicker: "01 · PROBLEM & GOAL",
          heading: "Test One Operational Improvement in 30 Days",
          summary: "Sample pilot for reducing manual reporting work. Replace with an agreed baseline and measurable success threshold.",
          bullets: [
            "Document the current workflow, owners and baseline effort",
            "Pilot with one team and a limited, low-risk data set",
            "Measure time saved, adoption and output quality",
          ],
          pricing: [],
          ...blankMedia,
        },
        {
          kicker: "02 · 30-DAY PILOT PLAN",
          heading: "A Small Pilot with Clear Weekly Checkpoints",
          summary: "Limit scope, review evidence weekly and decide whether a rollout is justified.",
          bullets: [
            "Days 1–5: Discovery, baseline and success criteria",
            "Days 6–15: Configure workflow and train pilot users",
            "Days 16–25: Live use, support and measurement",
            "Days 26–30: Results review and rollout recommendation",
          ],
          pricing: [],
          ...blankMedia,
        },
        {
          kicker: "03 · PILOT & ROLLOUT PRICING",
          heading: "Separate the Pilot from the Rollout Decision",
          summary: "Sample USD pricing. A rollout proceeds only after separate written approval of results and scope.",
          bullets: [],
          pricing: [
            { name: "30-Day Pilot", price: "$4,800 USD", note: "One team · Fixed pilot scope" },
            { name: "Pilot Plus Enablement", price: "$6,400 USD", note: "Adds training materials and two workshops" },
            { name: "Indicative Rollout", price: "$12,000 USD", note: "Estimate only · Final scope after pilot review" },
          ],
          ...blankMedia,
        },
        {
          kicker: "04 · KICKOFF",
          heading: "Approve the Pilot, Not a Blank Cheque",
          summary: "Confirm the pilot owner, data boundaries, success criteria and weekly review meeting.",
          bullets: [
            "Both parties approve the pilot charter and responsibilities",
            "Access and data handling follow the signed agreement",
            "Rollout pricing and timing are reconfirmed after the pilot",
          ],
          pricing: [],
          ...blankMedia,
        },
      ],
    },
  },
];

export function createProposalFromTemplate(templateId, proposalId) {
  const template = STARTER_TEMPLATES.find((item) => item.id === templateId);
  if (!template) throw new Error("Unknown starter template.");
  const proposal = JSON.parse(JSON.stringify(template.proposal));
  const id = proposalId || `prop-${Date.now()}`;
  return {
    ...proposal,
    id,
    templateId: template.id,
    slides: proposal.slides.map((slide, index) => ({
      ...slide,
      id: `${id}-slide-${index + 1}`,
    })),
  };
}
