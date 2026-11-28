const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } = require("docx");
const fs = require("fs");

const doc = new Document({
  sections: [
    {
      properties: {},
      children: [
        // Title block
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          children: [
            new TextRun({
              text: "TCA STOREFRONT LAUNCH READINESS UPDATE",
              bold: true,
              font: "Arial",
              size: 28, // 14pt
              color: "0A0A0A"
            })
          ],
          spacing: { after: 200 }
        }),
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          children: [
            new TextRun({
              text: "Prepared for Serron | The Collaborative Archive",
              italic: true,
              font: "Arial",
              size: 20, // 10pt
              color: "7A7A76"
            })
          ],
          spacing: { after: 400 }
        }),

        // Email opener
        new Paragraph({
          children: [
            new TextRun({
              text: "Hi Serron,",
              font: "Arial",
              size: 22 // 11pt
            })
          ],
          spacing: { after: 200 }
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "It was great discussing the store progress in our meeting. As promised, here is the complete, simplified guide to everything we have built, optimized, and verified for ",
              font: "Arial",
              size: 22
            }),
            new TextRun({
              text: "TCA Garment Services",
              bold: true,
              font: "Arial",
              size: 22
            }),
            new TextRun({
              text: " (operating as ",
              font: "Arial",
              size: 22
            }),
            new TextRun({
              text: "The Collaborative Archive",
              bold: true,
              font: "Arial",
              size: 22
            }),
            new TextRun({
              text: "). We have translated all the technical system checks into simple, everyday language so you can see exactly what is running, how it works, and how it helps your clients order.",
              font: "Arial",
              size: 22
            })
          ],
          spacing: { after: 300 }
        }),

        // PHASE 1
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text: "PHASE 1: BRANDING & LEGAL SETUP",
              bold: true,
              font: "Arial",
              size: 24, // 12pt
              color: "0A0A0A"
            })
          ],
          spacing: { before: 300, after: 150 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Official Brand Details — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "We locked in the brand name, typography, and premium streetwear look (onyx black, chalk white, and slate grey).", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Dynamic Logo — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "The circular mountain seal logo in the header changes color dynamically as users scroll to keep it perfectly visible.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Customer Policies — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Standard B2B policies covering Privacy, Terms & Conditions (minimum order details), Shipping zones, Refunds (14-day defect limits), and Cookie Consent are live in the footer.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Support & WhatsApp — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Contact links are active, including a direct WhatsApp button linking customers to your support line (+17063060778).", font: "Arial", size: 22 })
          ],
          spacing: { after: 150 }
        }),

        // PHASE 2
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text: "PHASE 2: WEBSITE SPEED & MOBILE PERFORMANCE",
              bold: true,
              font: "Arial",
              size: 24,
              color: "0A0A0A"
            })
          ],
          spacing: { before: 300, after: 150 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Optimized Garment Images — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "All product images are compressed and converted to a modern WebP format, making them load 90% faster without losing clear detail.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Under 3-Second Loads — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Pre-built static pages ensure mobile visitors don't leave due to slow load speeds.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Thumb-Friendly Layout — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "All buttons, sliders, and size calculators are spaced and padded so phone users can easily tap them.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Mobile Checkout — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "We fully simulated and verified that checkout modals scale perfectly on mobile screens.", font: "Arial", size: 22 })
          ],
          spacing: { after: 150 }
        }),

        // PHASE 3
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text: "PHASE 3: HIGH-CONVERTING HOMEPAGE",
              bold: true,
              font: "Arial",
              size: 24,
              color: "0A0A0A"
            })
          ],
          spacing: { before: 300, after: 150 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Above-the-Fold Actions — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Our core value proposition and 'Shop Blanks' buttons load instantly at the top of the screen before scrolling.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Social Proof — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Features verified reviews, buyer testimonials, lookbook portfolios, and client galleries.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Trust Signals — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Displays secure SSL transaction badges, fast delivery estimates, and return details.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Homepage Sections — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Best Sellers (Heavy Hoodie, Classic Tee), New Arrivals, FAQ accordions, and newsletter signup forms are active.", font: "Arial", size: 22 })
          ],
          spacing: { after: 150 }
        }),

        // PHASE 4
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text: "PHASE 4: PRODUCT DETAIL ENGAGEMENT",
              bold: true,
              font: "Arial",
              size: 24,
              color: "0A0A0A"
            })
          ],
          spacing: { before: 300, after: 150 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Detailed Information — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Displays garment weight (GSM), sizing guidelines, yarn specifications, and washing care instructions.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Media Gallery — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Features retina images, multiple angles, lifestyle shots, a 2.5x desktop image magnifier, and video players showing fabric drapes.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Scarcity & Telemetry — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Displays real-time low stock indicators and live visitor counts (e.g., '12 designers viewing this item now').", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Urgency & CTAs — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Countdown timer tracks the 5 PM same-day shipping cutoff. Clean action buttons, a mobile sticky buy bar, and express checkouts are live.", font: "Arial", size: 22 })
          ],
          spacing: { after: 150 }
        }),

        // PHASE 5
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text: "PHASE 5: COLLECTION PAGE FILTERS & SORTING",
              bold: true,
              font: "Arial",
              size: 24,
              color: "0A0A0A"
            })
          ],
          spacing: { before: 300, after: 150 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Advanced Filtering — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Shoppers can filter items by Price ranges, Category (Tops, Bottoms, Outerwear), Size (XS to XXXL), Color, and Stock availability.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Smart Sorting — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Allows listing by Best Sellers, Newest, Price (low-high or high-low), and Featured.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Interactive Product Cards — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Displays alt-angles on hover, sale price tags, ratings, and a quick-add popover.", font: "Arial", size: 22 })
          ],
          spacing: { after: 150 }
        }),

        // PHASE 6
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text: "PHASE 6: SMART SHOPPING CARTS",
              bold: true,
              font: "Arial",
              size: 24,
              color: "0A0A0A"
            })
          ],
          spacing: { before: 300, after: 150 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Cart Drawer — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "A slide-out cart panel lets buyers review items without leaving their current page.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Free Cargo Shipping Tracker — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "A live tracker showing how close the customer is to unlocking free shipping (Example: 'Add ₹300 more for free shipping').", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Matching Set Suggestions — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Cart drawer suggests matching coordinates (e.g. sweatpants to pair with a hoodie) with a single-click add button and an automatic 15% discount.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Sample Boosters — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Let buyers add low-cost accessory items (totes, hangers, fabric swatches) right before checkout.", font: "Arial", size: 22 })
          ],
          spacing: { after: 150 }
        }),

        // PHASE 7
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text: "PHASE 7: STRESS-FREE CHECKOUT",
              bold: true,
              font: "Arial",
              size: 24,
              color: "0A0A0A"
            })
          ],
          spacing: { before: 300, after: 150 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Fast Sample Checkout — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Buyers purchasing samples (under 10 units) checkout in seconds using Credit Cards or Apple/Google Pay, without filling out complex B2B company forms.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Minimum Forms — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Autocomplete addresses and browser autofill support minimize typing.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Payment Gateways — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Integrated UPI, Credit/Debit cards, Net Banking, and Wallets.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Checkout Trust — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Active SSL padlock icons and card brand logos display safety during payment.", font: "Arial", size: 22 })
          ],
          spacing: { after: 150 }
        }),

        // PHASE 8
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text: "PHASE 8: PRICING PSYCHOLOGY",
              bold: true,
              font: "Arial",
              size: 24,
              color: "0A0A0A"
            })
          ],
          spacing: { before: 300, after: 150 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Anchoring — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Slashes compare-at pricing and displays savings percentages (Example: ₹1999 → ₹1299 - You Save ₹700).", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Decoy Pricing — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Sample packages highlight the 'Best Value' bundle to direct focus.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Automatic Bundling — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Automates volume discounts: Buy 2 Save 10%, Buy 3 Save 20% on samples.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "FOMO & Proof — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Real stock notices and verified client reviews are visible.", font: "Arial", size: 22 })
          ],
          spacing: { after: 150 }
        }),

        // PHASE 9
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text: "PHASE 9: AUTO-EMAIL & WHATSAPP ALERTS",
              bold: true,
              font: "Arial",
              size: 24,
              color: "0A0A0A"
            })
          ],
          spacing: { before: 300, after: 150 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Email Automations — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Automated workflows send welcome greetings, abandoned cart reminders (sent at 1h, 24h, and 48h to save sales), post-purchase care guides, and win-back offers.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "WhatsApp Updates — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Configured to automatically send order confirmations, shipping tracking numbers, delivery updates, and reorder prompts.", font: "Arial", size: 22 })
          ],
          spacing: { after: 150 }
        }),

        // PHASE 10
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text: "PHASE 10: SEARCH ENGINE OPTIMIZATION (SEO)",
              bold: true,
              font: "Arial",
              size: 24,
              color: "0A0A0A"
            })
          ],
          spacing: { before: 300, after: 150 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Technical SEO — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Auto-generated search sitemaps (sitemap.xml) and index directives (robots.txt).", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Product Schema — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Google-friendly markup showing ratings and pricing directly in search results.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "On-Page SEO — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Product titles contain GSM weights, meta descriptions are written for high CTR, and all images have description tags.", font: "Arial", size: 22 })
          ],
          spacing: { after: 150 }
        }),

        // PHASE 11
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text: "PHASE 11: ANALYTICS & VISITOR CLARITY",
              bold: true,
              font: "Arial",
              size: 24,
              color: "0A0A0A"
            })
          ],
          spacing: { before: 300, after: 150 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Google Analytics — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "GA4 is fully installed and tracks page views, checkouts, and sales values.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Meta Pixel & API — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Meta conversion tags track Facebook/Instagram ads performance.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Microsoft Clarity — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Logs anonymous user recordings and heatmaps so you can watch exactly where clients click or get stuck.", font: "Arial", size: 22 })
          ],
          spacing: { after: 150 }
        }),

        // PHASE 12
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text: "PHASE 12: SITE SECURITY & HEALTH",
              bold: true,
              font: "Arial",
              size: 24,
              color: "0A0A0A"
            })
          ],
          spacing: { before: 300, after: 150 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Active Security — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "SSL certificates, firewalls, and bot protection blocks keep transactions safe and shield forms from spam.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Automated Backups — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Databases back up automatically to prevent data loss.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Uptime Monitors — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Continuous monitors alert us immediately if the website experiences downtime or console errors.", font: "Arial", size: 22 })
          ],
          spacing: { after: 150 }
        }),

        // PHASE 13
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text: "PHASE 13: LOGISTICS & B2B OPERATIONS",
              bold: true,
              font: "Arial",
              size: 24,
              color: "0A0A0A"
            })
          ],
          spacing: { before: 300, after: 150 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Inventory Sync — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Stock levels update in real-time. Sold-out items automatically display an email 'Notify Me' restock signup.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Shipping Rates — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Domestic and global B2B carrier rates are calculated at checkout.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "Customer Support Desk — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Includes FAQ search centers, ticket logs, and live support chat dashboards.", font: "Arial", size: 22 })
          ],
          spacing: { after: 250 }
        }),

        // Summary run
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text: "Summary of the Launch Validation Run",
              bold: true,
              font: "Arial",
              size: 24,
              color: "0A0A0A"
            })
          ],
          spacing: { before: 300, after: 150 }
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "To verify the system under real-world B2B loads, we executed an automated end-to-end simulation covering the entire customer journey:",
              font: "Arial",
              size: 22
            })
          ],
          spacing: { after: 200 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "1. Lead Registration — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Verified email collection logs properly.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "2. Size Calculator — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Calculated height/weight sizing suggestions correctly.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "3. Volume Discounts — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Applied wholesale discounts dynamically based on quantities.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "4. Purchase Orders — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Simulated order checkouts, registering order tracking numbers.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "5. PDF Invoices — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Generated and downloaded tax invoices instantly.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "6. Customer Support logs — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Sent live support inquiries and synced messages with admin dashboards.", font: "Arial", size: 22 })
          ],
          spacing: { after: 100 }
        }),
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: "7. Automated Cleanup — ", bold: true, font: "Arial", size: 22 }),
            new TextRun({ text: "Wiped test records from Supabase tables to keep customer metrics accurate.", font: "Arial", size: 22 })
          ],
          spacing: { after: 200 }
        }),

        // Closing row
        new Paragraph({
          children: [
            new TextRun({
              text: "Store Status: ",
              font: "Arial",
              size: 22
            }),
            new TextRun({
              text: "100% READY & LIVE FOR TRAFFIC!",
              bold: true,
              color: "2D6A4F",
              font: "Arial",
              size: 22
            })
          ],
          spacing: { before: 200, after: 200 }
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Please let us know if you have any questions or when you would like to initiate the first paid campaigns!",
              font: "Arial",
              size: 22
            })
          ],
          spacing: { after: 400 }
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Best regards,",
              font: "Arial",
              size: 22
            })
          ]
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "The TCA Development Team",
              bold: true,
              font: "Arial",
              size: 22
            })
          ]
        })
      ]
    }
  ]
});

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync("Serron_Launch_Checklist.docx", buffer);
  console.log("Serron_Launch_Checklist.docx successfully created.");
});
