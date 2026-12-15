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
    author: "Marcus D.",
    location: "Los Angeles, US",
    rating: 5,
    product: "H-04 Boxy Hoodie",
    comment: "Consistent 360 GSM French terry across our 150-piece restock. Hood structure and drop-shoulder fit matched our approved sample."
  },
  {
    id: 2,
    author: "Elena R.",
    location: "Chicago, US",
    rating: 5,
    product: "T-09 Brutalist Tee",
    comment: "280 GSM combed cotton takes puff screen print cleanly without shrinking after wash tests. Reliable sizing across S to XXL."
  },
  {
    id: 3,
    author: "Devon K.",
    location: "New York, US",
    rating: 5,
    product: "P-02 Utility Sweatpant",
    comment: "Heavy loopback fleece with reinforced seams. Turned around our 50-piece custom Pantone dye run right on schedule."
  },
  {
    id: 4,
    author: "Hannah W.",
    location: "London, UK",
    rating: 5,
    product: "J-01 Tech Bomber",
    comment: "Clean nylon shell stitching and satin lining finish. Our boutique capsule sold through the first batch within three weeks."
  },
  {
    id: 5,
    author: "Lucas T.",
    location: "Toronto, CA",
    rating: 5,
    product: "S-11 Street Shorts",
    comment: "Great 240 GSM waffle weight and consistent dye lot matching with our hoodie blanks. Smooth wholesale invoice and courier delivery."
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

      {/* UNIQUE CLIENT REVIEWS GRID */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 md:px-12 py-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {REVIEWS.map((review) => (
            <div 
              key={review.id} 
              className="border border-black/10 bg-white p-6 md:p-8 text-left flex flex-col justify-between"
            >
              <div>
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
                  className="text-xs md:text-sm text-black/70 font-light leading-relaxed mb-6"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  "{review.comment}"
                </p>
              </div>
              <div 
                className="flex justify-between items-center border-t border-black/5 pt-4 text-[10px] md:text-xs uppercase tracking-wider text-black/45 font-semibold"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                <span>{review.product}</span>
                <span className="text-[9px] tracking-widest text-black/35 font-bold">VERIFIED CLIENT</span>
              </div>
            </div>
          ))}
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
