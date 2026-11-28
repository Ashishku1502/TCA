import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';
import { Magnetic } from './Magnetic';

interface Review {
  id: number;
  author: string;
  location: string;
  rating: number;
  product: string;
  comment: string;
}

const REVIEWS: Review[] = [
  {
    id: 1,
    author: "Alexander K.",
    location: "Berlin, DE",
    rating: 5,
    product: "M-01 Archive Coat",
    comment: "The drape and weight are exceptional. Heavyweight wool that holds its brutalist form perfectly. A permanent piece."
  },
  {
    id: 2,
    author: "Yuki S.",
    location: "Tokyo, JP",
    rating: 5,
    product: "H-04 Boxy Hoodie",
    comment: "Best boxy silhouette on the market. The hood shape is stiff and structured. Zero complaints."
  },
  {
    id: 3,
    author: "Marc O.",
    location: "Paris, FR",
    rating: 5,
    product: "S-02 Cargo Shell",
    comment: "High tech brutalism done right. The hidden pockets and raw hems are genius details."
  },
  {
    id: 4,
    author: "Sarah L.",
    location: "New York, US",
    rating: 5,
    product: "A-11 Field Vest",
    comment: "Extremely versatile layering piece. High-grade construction that stands out in negative space styling."
  },
  {
    id: 5,
    author: "Liam M.",
    location: "London, UK",
    rating: 5,
    product: "T-09 Brutalist Tee",
    comment: "The fabric weight is heavy and premium. Clean shoulder line and custom raw-cut neck detailing."
  }
];

export function FinalCTA() {
  const containerRef = useRef<HTMLElement>(null);

  const handleShowAllReviews = (e: React.MouseEvent) => {
    e.preventDefault();
    toast('REVIEWS REGISTER', {
      description: 'Opening the complete verified reviews archive registry…',
      style: { fontFamily: "'Inter', sans-serif", letterSpacing: '0.05em' },
    });
  };

  return (
    <section
      ref={containerRef}
      className="relative w-full bg-[#e8e8e3] text-[#0a0a0a] overflow-hidden py-24 md:py-28 border-t border-black/10 flex flex-col items-center"
      id="reviews"
    >


      {/* SECTION INDICATOR */}
      <div className="absolute top-0 left-0 w-full px-6 md:px-12 py-8 hidden md:flex justify-between items-center border-b border-black/10 z-20 bg-[#e8e8e3]/80 backdrop-blur-md">
        <span 
          className="text-[10px] uppercase tracking-[0.2em] font-semibold text-black/50"
          style={{ fontFamily: "'Inter', sans-serif" }}
        >
          06 / Testimonials
        </span>
        <span 
          className="text-[10px] uppercase tracking-[0.2em] font-semibold text-black/50"
          style={{ fontFamily: "'Inter', sans-serif" }}
        >
          Verified Reviews
        </span>
      </div>

      {/* HEADER BLOCK */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 md:px-12 flex flex-col items-center text-center mt-12 mb-10">
        <h2 
          className="text-5xl md:text-7xl uppercase tracking-[0.02em] text-black leading-[1.05] mb-4"
          style={{ fontFamily: "'Anton', sans-serif" }}
        >
          CLIENT REVIEWS
        </h2>
        <p 
          className="text-black/60 text-xs md:text-sm tracking-wider max-w-lg font-light leading-relaxed"
          style={{ fontFamily: "'Inter', sans-serif" }}
        >
          Documented statements of verified purchase archives and product styling evaluations.
        </p>
      </div>

      {/* INFINITE ANIMATING MARQUEE */}
      <div className="relative z-10 w-full overflow-hidden py-4 border-y border-black/5 bg-[#e8e8e3]">
        <style>{`
          @keyframes scrollLR {
            0% { transform: translateX(-50%); }
            100% { transform: translateX(0%); }
          }
          .scroll-container-lr {
            display: flex;
            gap: 1.5rem;
            animation: scrollLR 35s linear infinite;
            width: max-content;
          }
          .scroll-container-lr:hover {
            animation-play-state: paused;
          }
        `}</style>
        <div className="flex w-full overflow-hidden">
          <div className="scroll-container-lr select-none">
            {[...REVIEWS, ...REVIEWS].map((review, idx) => (
              <div 
                key={idx} 
                className="inline-block w-[320px] md:w-[420px] border border-black/10 bg-white p-6 md:p-8 flex-shrink-0 text-left whitespace-normal"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 
                      className="text-sm md:text-base uppercase font-bold text-black"
                      style={{ fontFamily: "'Inter', sans-serif" }}
                    >
                      {review.author}
                    </h4>
                    <span 
                      className="text-[10px] md:text-xs uppercase text-black/40 tracking-wider block mt-1"
                      style={{ fontFamily: "'Inter', sans-serif" }}
                    >
                      {review.location}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[...Array(review.rating)].map((_, i) => (
                      <span key={i} className="text-sm text-black">★</span>
                    ))}
                  </div>
                </div>
                <p 
                  className="text-xs md:text-sm text-black/70 font-light leading-relaxed mb-6 min-h-[56px]"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  "{review.comment}"
                </p>
                <div 
                  className="flex justify-between items-center border-t border-black/5 pt-4 text-[10px] md:text-xs uppercase tracking-wider text-black/45 font-semibold"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  <span>{review.product}</span>
                  <span className="text-[9px] tracking-widest text-black/35 font-bold">VERIFIED</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SHOW ALL REVIEWS BUTTON */}
      <div className="relative z-10 mt-12">
        <Magnetic range={70} strength={0.3}>
          <button
            onClick={handleShowAllReviews}
            className="group relative inline-flex items-center gap-3 px-10 py-5 bg-black text-[#e8e8e3] border border-black font-bold text-xs uppercase tracking-[0.3em] overflow-hidden transition-colors duration-500 hover:bg-transparent hover:text-black rounded-none"
            style={{ fontFamily: "'Inter', sans-serif" }}
            id="show-all-reviews-btn"
          >
            {/* Hover overlay slider */}
            <span className="absolute inset-0 w-full h-full bg-[#e8e8e3] scale-x-0 origin-left transition-transform duration-500 group-hover:scale-x-100 -z-10" />
            
            SHOW ALL REVIEWS
            <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
          </button>
        </Magnetic>
      </div>
    </section>
  );
}
