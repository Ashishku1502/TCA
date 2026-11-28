import React from 'react';
import { motion } from 'motion/react';
import { Anchor, ShieldAlert, Award, ChevronRight } from 'lucide-react';

interface ShippingPageProps {
  onBackToServices: () => void;
}

export function ShippingPage({ onBackToServices }: ShippingPageProps) {
  const steps = [
    {
      num: '01',
      title: 'Packing & Quality Check',
      desc: 'Once your order passes our final quality check, every piece gets counted, sorted by size, folded into compostable polybags, and packed into reinforced shipping boxes. We include a full packing list so you know exactly what\'s inside.',
    },
    {
      num: '02',
      title: 'Shipping Options (Air or Sea)',
      desc: 'Depending on your timeline and order size, we can ship by air (usually 4–7 business days worldwide) or by sea (15–30 days to major ports). Either way, you\'ll get a tracking number so you can follow your order every step of the way.',
    },
    {
      num: '03',
      title: 'Customs & Paperwork',
      desc: 'Nobody likes customs delays, so we handle the paperwork for you. We prepare everything you\'ll need — commercial invoices, certificates of origin, fabric composition details, and shipping documents — to keep things moving smoothly at the border.',
    },
    {
      num: '04',
      title: 'Delivery to Your Door',
      desc: 'Once your shipment clears customs, a local courier takes it the rest of the way. We\'ll deliver straight to your office, studio, or warehouse — wherever you need it — and make sure everything\'s signed off on arrival.',
    },
  ];

  return (
    <div className="w-full bg-[#fbfbfb] text-[#000000] py-20 px-6 md:px-12 relative selection:bg-[#000000] selection:text-[#ffffff] overflow-hidden">
      {/* FILM GRAIN */}
      

      <div className="relative z-10 max-w-[800px] mx-auto space-y-16">
        
        {/* HEADER */}
        <div className="text-left space-y-4">
          <span className="text-[10px] uppercase tracking-[0.4em] font-extrabold text-[#000000]/40 block" style={{ fontFamily: "'Outfit', sans-serif" }}>
            // 07 // SHIPPING
          </span>
          <h2 
            className="text-5xl xs:text-6xl sm:text-[6.5rem] md:text-[8.5rem] lg:text-[12rem] leading-[0.9] tracking-[0.02em] uppercase text-black font-black"
            style={{ fontFamily: "'Anton', sans-serif" }}
          >
            SHIPPING
          </h2>
          <p className="text-sm text-[#000000]/60 max-w-xl font-medium pt-2 leading-relaxed">
            Here's a step-by-step look at how your finished garments get from our facility to your doorstep, anywhere in the world.
          </p>
        </div>

        {/* GUIDELINES STEPS */}
        <div className="space-y-8 text-left">
          {steps.map((step, idx) => (
            <div key={idx} className="bg-white border border-[#000000]/10 p-8 space-y-4">
              <div className="flex items-center gap-4 border-b border-[#000000]/5 pb-3">
                <span className="text-xl font-extrabold font-mono text-[#000000]/30">{step.num}</span>
                <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-widest" style={{ fontFamily: "'Inter', sans-serif" }}>
                  {step.title}
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-[#000000]/60 leading-relaxed font-light pl-0 sm:pl-9">
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        {/* ADMONITIONS & PORT METADATA */}
        <div className="bg-[#000000] text-[#ffffff] p-8 space-y-6 text-left border border-[#000000]/10">
          <div className="flex items-start gap-4">
            <ShieldAlert className="w-6 h-6 text-white flex-shrink-0" />
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold uppercase tracking-widest" style={{ fontFamily: "'Inter', sans-serif" }}>
                A NOTE ON IMPORT DUTIES
              </h4>
              <p className="text-[11px] text-white/70 leading-relaxed font-light">
                Import taxes and tariffs depend on where you're located and what's in the shipment. We'll provide all the certificates and classification codes your customs office needs so there are no surprises.
              </p>
            </div>
          </div>
        </div>

        {/* BACK TO SERVICES ACTION */}
        <div className="flex justify-start">
          <button 
            onClick={onBackToServices}
            className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-widest text-[#000000] hover:opacity-60 transition-opacity"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            <span>Back to Services</span>
            <ChevronRight size={14} className="rotate-180" />
          </button>
        </div>

      </div>
    </div>
  );
}
