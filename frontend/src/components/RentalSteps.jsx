import React from 'react';

function RentalSteps() {
  const steps = [
    {
      id: 1,
      title: "Pilih Kendaraan",
      desc: "Telusuri katalog dan bandingkan harga per hari.",
      positionClass: "lg:left-[16.67%] lg:top-[70px]",
      icon: (
        <svg className="w-8 h-8 lg:w-10 lg:h-10 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M3 11l2-4a2 2 0 0 1 1.8-1h10.4a2 2 0 0 1 1.8 1l2 4" />
          <path d="M3 11v6a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-6" />
          <circle cx="7.5" cy="17.5" r="2" fill="#FFFFFF" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="16.5" cy="17.5" r="2" fill="#FFFFFF" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="11" r="3" stroke="#FFFFFF" strokeWidth="2" fill="#27272a" />
          <path d="M14.2 13.2L16.5 15.5" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      )
    },
    {
      id: 2,
      title: "Tentukan Tanggal",
      desc: "Pilih tanggal sewa dan tambahkan layanan seperti jasa driver jika diperlukan.",
      positionClass: "lg:left-[50%] lg:top-[200px]",
      icon: (
        <svg className="w-8 h-8 lg:w-10 lg:h-10 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <rect x="3" y="4" width="18" height="17" rx="3" stroke="currentColor" />
          <path d="M16 2v4M8 2v4M3 9.5h18" stroke="currentColor" />
          <path d="M7.5 13.5h4.5M7.5 17h3.5" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="16" cy="16" r="3" stroke="#FFFFFF" strokeWidth="1.8" fill="#27272a" />
          <path d="M16 14.5v1.5h1.5" stroke="#FFFFFF" strokeWidth="1.8" />
        </svg>
      )
    },
    {
      id: 3,
      title: "Konfirmasi Pembayaran",
      desc: "Unggah bukti DP, lalu admin memverifikasi pemesananmu.",
      positionClass: "lg:left-[83.33%] lg:top-[110px]",
      icon: (
        <svg className="w-8 h-8 lg:w-10 lg:h-10 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <rect x="2" y="5" width="20" height="14" rx="3" stroke="currentColor" />
          <line x1="2" y1="10" x2="22" y2="10" stroke="currentColor" />
          <line x1="6" y1="15" x2="10" y2="15" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="17" cy="15" r="3.5" fill="#FFFFFF" stroke="none" />
          <path d="M15.5 15l1 1 2-2" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    }
  ];

  return (
    <section id="cara-booking" className="scroll-mt-28 bg-[#0b0c0e] py-[clamp(3rem,7vw,5rem)] text-white">
      <div className="container-page">
        <div className="max-w-3xl mx-auto text-center mb-14 lg:mb-20">
          <h2 className="text-h2 font-extrabold leading-tight tracking-tight text-white">
            Booking dalam 3 langkah
          </h2>
        </div>

        <ol className="relative flex flex-col gap-8 lg:block lg:h-[clamp(19rem,22vw,22rem)] lg:gap-0">
          {/* Vertical Road (Mobile & Tablet) */}
          <div className="absolute top-8 bottom-8 left-9 w-6 -translate-x-1/2 bg-[#15181C] border-x border-[#23272e] lg:hidden" aria-hidden="true">
            <div className="absolute inset-y-0 left-1/2 -translate-x-px w-0.5 bg-[repeating-linear-gradient(to_bottom,transparent,transparent_6px,rgba(255,255,255,0.6)_6px,rgba(255,255,255,0.6)_14px)]"></div>
          </div>

          {/* Horizontal Curved Road (Desktop) */}
          <div className="hidden lg:block absolute inset-0 pointer-events-none" aria-hidden="true">
            <svg className="w-full h-full" viewBox="0 0 1200 340" preserveAspectRatio="none">
              <path d="M -50,150 C 50,150 100,70 200,70 C 400,70 400,200 600,200 C 800,200 800,110 1000,110 C 1100,110 1250,150 1250,150" fill="none" stroke="#23272e" strokeWidth="40" vectorEffect="non-scaling-stroke" />
              <path d="M -50,150 C 50,150 100,70 200,70 C 400,70 400,200 600,200 C 800,200 800,110 1000,110 C 1100,110 1250,150 1250,150" fill="none" stroke="#15181C" strokeWidth="36" vectorEffect="non-scaling-stroke" />
              <path d="M -50,150 C 50,150 100,70 200,70 C 400,70 400,200 600,200 C 800,200 800,110 1000,110 C 1100,110 1250,150 1250,150" fill="none" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="2" strokeDasharray="12 14" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>

          {steps.map((step) => (
            <li 
              key={step.id}
              className={`relative flex flex-row lg:absolute lg:-translate-x-1/2 lg:flex-col items-center gap-6 lg:w-[clamp(14rem,17vw,17rem)] lg:gap-0 ${step.positionClass}`}
            >
              <div className="relative z-10 flex h-18 w-18 shrink-0 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800 lg:-mt-11 lg:h-22 lg:w-22">
                <div className="absolute -top-1 -right-1 lg:-top-1.5 lg:-right-1.5 w-6 h-6 lg:w-7 lg:h-7 bg-white text-black rounded-full flex items-center justify-center text-xs lg:text-sm font-bold border-2 border-black">
                  {step.id}
                </div>
                {step.icon}
              </div>
              
              <div className="flex-1 lg:flex-none lg:mt-4 lg:text-center text-left">
                <h3 className="text-lg font-bold text-white">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-gray-400 lg:mx-auto lg:max-w-[clamp(14rem,17vw,17rem)]">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default RentalSteps;
