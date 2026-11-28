import React from 'react';
import { motion } from 'motion/react';
import { ShieldCheck, FileText, Scale, RefreshCcw, Cookie, AlertTriangle, ArrowLeft } from 'lucide-react';

interface LegalPagesProps {
  policyType: 'privacy' | 'terms' | 'refund' | 'cookie' | 'gdpr' | 'disclaimer';
  onBack: () => void;
  onNavigateToPolicy: (policy: 'privacy' | 'terms' | 'refund' | 'cookie' | 'gdpr' | 'disclaimer') => void;
}

export function LegalPages({ policyType, onBack, onNavigateToPolicy }: LegalPagesProps) {
  const policyTitle = {
    privacy: 'Privacy Policy',
    terms: 'Terms of Use & Conditions',
    refund: 'Refund & Return Policy',
    cookie: 'Cookie Policy',
    gdpr: 'GDPR Compliance Statement',
    disclaimer: 'Legal Disclaimers',
  }[policyType];

  const policyIcon = {
    privacy: <ShieldCheck className="w-5 h-5" />,
    terms: <Scale className="w-5 h-5" />,
    refund: <RefreshCcw className="w-5 h-5" />,
    cookie: <Cookie className="w-5 h-5" />,
    gdpr: <FileText className="w-5 h-5" />,
    disclaimer: <AlertTriangle className="w-5 h-5" />,
  }[policyType];

  return (
    <div className="w-full min-h-screen bg-[#fbfbfb] text-black py-20 px-6 md:px-12 relative selection:bg-black selection:text-white overflow-hidden text-left">
      {/* Film grain effect */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-[0.02] mix-blend-overlay z-0"
        style={{ 
          backgroundImage: "url('https://upload.wikimedia.org/wikipedia/commons/7/76/1k_Dissolve_Noise_Texture.png')", 
          backgroundRepeat: 'repeat' 
        }}
      />

      <div className="relative z-10 max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 pt-8">
        
        {/* SIDEBAR NAVIGATION INDEX (4 Columns) */}
        <div className="lg:col-span-4 space-y-8 border-b lg:border-b-0 lg:border-r border-black/10 pb-8 lg:pb-0 lg:pr-8">
          <div className="space-y-4">
            <button 
              onClick={onBack}
              className="flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] font-extrabold text-black/50 hover:text-black transition-colors"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              <ArrowLeft size={12} />
              <span>Back to Store</span>
            </button>
            
            <span className="text-[9px] uppercase tracking-[0.30em] font-bold text-black/30 block">
              // REGISTRY INDEX
            </span>
            <h2 className="text-3xl font-black uppercase tracking-[0.04em]" style={{ fontFamily: "'Anton', sans-serif" }}>
              LEGAL REGISTER
            </h2>
          </div>

          <nav className="flex flex-col gap-2 font-mono text-[10px] tracking-wider uppercase font-bold">
            {[
              { type: 'terms' as const, label: '01 / TERMS OF USE', icon: <Scale className="w-3.5 h-3.5" /> },
              { type: 'privacy' as const, label: '02 / PRIVACY POLICY', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
              { type: 'refund' as const, label: '03 / REFUNDS & RETURNS', icon: <RefreshCcw className="w-3.5 h-3.5" /> },
              { type: 'cookie' as const, label: '04 / COOKIE POLICY', icon: <Cookie className="w-3.5 h-3.5" /> },
              { type: 'gdpr' as const, label: '05 / GDPR COMPLIANCE', icon: <FileText className="w-3.5 h-3.5" /> },
              { type: 'disclaimer' as const, label: '06 / DISCLAIMERS', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
            ].map((item) => (
              <button
                key={item.type}
                onClick={() => onNavigateToPolicy(item.type)}
                className={`flex items-center gap-3 py-3 px-4 border text-left transition-all ${
                  policyType === item.type 
                    ? 'bg-black text-white border-black' 
                    : 'bg-white border-black/10 hover:border-black text-black/60 hover:text-black'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="pt-6 border-t border-black/5 space-y-3 font-mono text-[9px] text-black/50">
            <div>
              <span className="font-extrabold text-black/75 uppercase tracking-wider block">SUPPORT REGISTER</span>
              <a href="mailto:info.tcagarmentservices@gmail.com" className="hover:text-black underline transition-colors">
                info.tcagarmentservices@gmail.com
              </a>
            </div>
            <div>
              <span className="font-extrabold text-black/75 uppercase tracking-wider block">WHATSAPP INTAKE</span>
              <a href="https://wa.me/17063060778" target="_blank" rel="noopener noreferrer" className="hover:text-black underline transition-colors">
                +1 (706) 306-0778
              </a>
            </div>
            <div>
              <span className="font-extrabold text-black/75 uppercase tracking-wider block">SYSTEM REGISTRY STATE</span>
              <span>ACTIVE dec-2026 // v1.0.0</span>
            </div>
          </div>
        </div>

        {/* POLICY CONTENT CANVAS (8 Columns) */}
        <div className="lg:col-span-8 space-y-12">
          {/* Header Title Banner */}
          <div className="border-b border-black/10 pb-8">
            <span className="text-[10px] uppercase tracking-[0.3em] font-extrabold text-black/40 block mb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>
              // THE COLLABORATIVE ARCHIVE REGISTRY
            </span>
            <h1 
              className="text-4xl xs:text-5xl sm:text-[5rem] md:text-[6.5rem] lg:text-[8rem] leading-[0.95] tracking-[0.04em] uppercase font-black"
              style={{ fontFamily: "'Anton', sans-serif" }}
            >
              {policyTitle}
            </h1>
          </div>

          {/* Policy Markdown/HTML Content Block */}
          <div className="space-y-8 text-xs sm:text-sm text-black/70 leading-relaxed font-light font-sans max-w-3xl">
            {policyType === 'terms' && (
              <>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">1. Agreement to Terms</h3>
                  <p>
                    Welcome to TCA Garment Services ("The Collaborative Archive"). By accessing or using our e-commerce platform and customization tools (located at this digital storefront), you agree to be bound by these Terms of Use & Conditions, all applicable laws and regulations, and agree that you are responsible for compliance with any local laws. If you do not agree with any of these terms, you are prohibited from using or accessing this site.
                  </p>
                </section>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">2. Customized Orders & Production MOQ</h3>
                  <p>
                    Our services focus on high-fidelity custom apparel manufacturing, custom dyeing, printing, and brand tagging. Minimum Order Quantities (MOQ) apply for B2B volume order estimations (typically 50 units per garment type). Once a custom technical specification is submitted and mockups are finalized, you are committing to sample reviews prior to bulk dispatch. Custom configured products are manufactured dynamically and are subject to custom production timelines.
                  </p>
                </section>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">3. Intellectual Property License</h3>
                  <p>
                    All content, including the TCA logo, streetwear customizer mechanics, interface assets, layouts, and typography systems are the exclusive intellectual property of The Collaborative Archive. When you upload logos or custom brand specifications for customization overlays, you retain ownership of your designs but grant us a royalty-free license to render them on product mockups and manufacture them according to your custom scale requirements.
                  </p>
                </section>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">4. Governing Law</h3>
                  <p>
                    These terms are governed by and construed in accordance with the laws of your business operating country, and you irrevocably submit to the exclusive jurisdiction of the courts in that State or location.
                  </p>
                </section>
              </>
            )}

            {policyType === 'privacy' && (
              <>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">1. Information We Collect</h3>
                  <p>
                    We collect info directly from you when you place an order, set up a wholesale intake ticket, customize garments in our interactive workspace, or subscribe to our seasonal bulletins. This includes your name, company info, email address, phone number, VAT credentials (if applicable), and shipping coordinates.
                  </p>
                </section>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">2. How We Use Your Data</h3>
                  <p>
                    Your data is strictly utilized to process transactions, dispatch production status updates, route wholesale shipping parameters, coordinate sample delivery, and maintain stable session states for your active cart. We do not sell, rent, or distribute your email or business records to advertising brokers.
                  </p>
                </section>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">3. Secure Database Systems</h3>
                  <p>
                    We utilize secure relational database integrations (Supabase API) backed by Row Level Security (RLS) to ensure that your order history, profile details, and private design specs are accessible only to you and authorized operations staff. All credit and checkout operations are routed through secure, encrypted SSL integrations.
                  </p>
                </section>
              </>
            )}

            {policyType === 'refund' && (
              <>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">1. Custom Customizer Orders</h3>
                  <p>
                    Because custom apparel orders (including custom dyed fabrics, custom puff/screen prints, high-density embroidery, or custom brand tagging) are manufactured on-demand to your specifications, they are **non-refundable** once bulk production begins. We mitigate risk by manufacturing and shipping a structural prototype/sample garment for your review and approval before starting bulk assembly.
                  </p>
                </section>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">2. Defective or Damaged Shipments</h3>
                  <p>
                    If any bulk order items arrive defective, misaligned, or structurally damaged (outside standard industry tolerances of +/- 1.5cm for custom sizing), please notify us within **10 business days** of receiving your cargo. Submit photo documentation and order receipts to our support team at <a href="mailto:info.tcagarmentservices@gmail.com" className="underline font-mono">info.tcagarmentservices@gmail.com</a>. We will dispatch replacement items or issue refunds for the damaged count.
                  </p>
                </section>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">3. Blank Catalog Purchases</h3>
                  <p>
                    For standard in-stock blanks (non-customized, unprinted clothing lines), we offer returns within **14 calendar days** of delivery. Items must remain unwashed, unworn, and packed in their original protective polybags. Shipping returns costs are the responsibility of the purchaser.
                  </p>
                </section>
              </>
            )}

            {policyType === 'cookie' && (
              <>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">1. Use of Cookies</h3>
                  <p>
                    We utilize cookies to maintain your shopping cart across browser reloads, remember your design specs in the Outfit Customizer, save sizing recommendations from the Sizing Calculator, and log you into your profile securely.
                  </p>
                </section>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">2. Types of Cookies in Play</h3>
                  <ul className="list-disc list-inside space-y-1.5 pl-2">
                    <li><strong>Essential:</strong> Required for routing checkout steps and handling cookie settings.</li>
                    <li><strong>Analytics:</strong> Used to track performance metrics and diagnose layout bugs.</li>
                    <li><strong>Functional:</strong> Saves your customized outfit combinations and Pantone selections.</li>
                  </ul>
                </section>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">3. Controlling Preferences</h3>
                  <p>
                    You can manage or toggle your preferences at any time using our overlay cookie consent banner. If you decline cookies, functional parameters like keeping items in your cart between sessions will be disabled.
                  </p>
                </section>
              </>
            )}

            {policyType === 'gdpr' && (
              <>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">1. Right to Access & Erasure</h3>
                  <p>
                    Under GDPR regulations (applicable to users located in the EU/EEA), you possess the right to access your stored personal data, request copies of your order logs, or request the complete erasure of your business data records from our active databases.
                  </p>
                </section>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">2. Right to Correction & Data Portability</h3>
                  <p>
                    You may correct inaccurate account details directly inside your profile settings or request that we export your custom clothing designs and project files in standard digital formats for portability.
                  </p>
                </section>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">3. Processing Consent</h3>
                  <p>
                    All database records are processed on the legal basis of contract performance (processing custom wholesale orders) or explicit consent (marketing newsletters). You have the right to withdraw consent at any time by contacting us directly.
                  </p>
                </section>
              </>
            )}

            {policyType === 'disclaimer' && (
              <>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">1. Site Availability & Content Accuracy</h3>
                  <p>
                    All materials on this website are provided "as is". The Collaborative Archive makes no warranties, expressed or implied, and hereby disclaims all other warranties including, without limitation, implied warranties of merchantability, fitness for a particular purpose, or non-infringement of intellectual property. Further, we do not warrant the absolute accuracy or reliability of current stock indicators due to dynamic real-time B2B orders.
                  </p>
                </section>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">2. Limit of Liability</h3>
                  <p>
                    In no event shall TCA Garment Services or its suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use the custom workspace, calculator utilities, or physical custom-manufactured garments.
                  </p>
                </section>
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest font-extrabold text-black font-mono">3. External Links</h3>
                  <p>
                    We may include links to external channels (e.g. social platforms or logistics tracking couriers). We are not responsible for the contents of any such linked site or the policies of external services.
                  </p>
                </section>
              </>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
