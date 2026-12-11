const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, 'frontend/public/images/vehicles');
if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
}

const cars = [
  { slug: 'toyota-avanza', type: 'mpv_compact', color: '#B8C0CA' },
  { slug: 'mitsubishi-xpander-ultimate', type: 'mpv', color: '#F2F4F7' },
  { slug: 'toyota-innova-zenix', type: 'mpv_modern', color: '#4A5058' },
  { slug: 'toyota-fortuner-28-gr', type: 'suv_large', color: '#1B1F24' },
  { slug: 'mitsubishi-pajero-sport-dakar', type: 'suv_tough', color: '#2F5D4B' },
  { slug: 'honda-cr-v', type: 'suv_mid', color: '#F2F4F7' },
  { slug: 'bmw-i4-edrive40', type: 'sedan_ev', color: '#2B4C8C' },
  { slug: 'hyundai-ioniq-6', type: 'sedan_ev_sleek', color: '#C9CED6' },
  { slug: 'toyota-corolla-cross-hybrid', type: 'crossover', color: '#8C2A2F' },
  { slug: 'mercedes-benz-gle-450', type: 'suv_luxury', color: '#B8C0CA' },
  { slug: 'toyota-alphard', type: 'minivan', color: '#F2F4F7' },
  { slug: 'mercedes-benz-s-450-l', type: 'sedan_luxury', color: '#1B1F24' },
  { slug: 'audi-a7-sportback', type: 'sportback', color: '#4A5058' },
  { slug: 'honda-civic-rs', type: 'sedan_sport', color: '#C0332B' },
  { slug: 'toyota-camry', type: 'sedan_mid', color: '#1F3560' }
];

const shapes = {
  mpv_compact: {
    body: "M 200,430 L 220,280 L 450,260 L 700,260 L 880,380 L 1000,420 L 1000,550 L 200,550 Z",
    window: "M 240,300 L 450,280 L 680,280 L 830,380 L 830,420 L 240,420 Z",
    underbody: "M 200,530 L 1000,530 L 1000,550 L 200,550 Z"
  },
  mpv: {
    body: "M 180,420 L 210,270 L 460,250 L 720,250 L 920,380 L 1020,440 L 1020,550 L 180,550 Z",
    window: "M 230,290 L 460,270 L 700,270 L 860,380 L 860,430 L 230,430 Z",
    underbody: "M 180,530 L 1020,530 L 1020,550 L 180,550 Z"
  },
  mpv_modern: {
    body: "M 190,410 L 230,270 L 480,260 L 750,260 L 930,370 L 1010,430 L 1010,550 L 190,550 Z",
    window: "M 250,290 L 480,280 L 730,280 L 870,380 L 870,420 L 250,420 Z",
    underbody: "M 190,530 L 1010,530 L 1010,550 L 190,550 Z"
  },
  suv_large: {
    body: "M 170,400 L 200,250 L 500,230 L 780,230 L 950,350 L 1030,410 L 1030,550 L 170,550 Z",
    window: "M 220,280 L 500,260 L 750,260 L 880,360 L 880,410 L 220,410 Z",
    underbody: "M 170,520 L 1030,520 L 1030,550 L 170,550 Z"
  },
  suv_tough: {
    body: "M 160,390 L 210,240 L 520,220 L 800,220 L 970,340 L 1040,400 L 1040,550 L 160,550 Z",
    window: "M 230,270 L 520,250 L 770,250 L 900,350 L 900,400 L 230,400 Z",
    underbody: "M 160,520 L 1040,520 L 1040,550 L 160,550 Z"
  },
  suv_mid: {
    body: "M 180,410 L 220,260 L 480,240 L 750,240 L 920,360 L 1020,430 L 1020,550 L 180,550 Z",
    window: "M 240,290 L 480,270 L 720,270 L 850,370 L 850,420 L 240,420 Z",
    underbody: "M 180,530 L 1020,530 L 1020,550 L 180,550 Z"
  },
  sedan_ev: {
    body: "M 150,420 L 250,290 L 450,260 L 650,260 L 880,360 L 1050,440 L 1050,550 L 150,550 Z",
    window: "M 280,310 L 450,280 L 630,280 L 820,360 L 820,420 L 280,420 Z",
    underbody: "M 150,530 L 1050,530 L 1050,550 L 150,550 Z"
  },
  sedan_ev_sleek: {
    body: "M 140,440 L 280,290 L 480,250 L 680,250 L 900,350 L 1060,450 L 1060,550 L 140,550 Z",
    window: "M 300,310 L 480,270 L 650,270 L 840,360 L 840,420 L 300,420 Z",
    underbody: "M 140,530 L 1060,530 L 1060,550 L 140,550 Z"
  },
  crossover: {
    body: "M 190,420 L 240,270 L 470,250 L 700,250 L 900,370 L 1010,430 L 1010,550 L 190,550 Z",
    window: "M 260,290 L 470,270 L 680,270 L 830,370 L 830,410 L 260,410 Z",
    underbody: "M 190,530 L 1010,530 L 1010,550 L 190,550 Z"
  },
  suv_luxury: {
    body: "M 160,390 L 200,250 L 510,230 L 780,230 L 960,360 L 1040,420 L 1040,550 L 160,550 Z",
    window: "M 220,280 L 510,260 L 750,260 L 890,370 L 890,410 L 220,410 Z",
    underbody: "M 160,520 L 1040,520 L 1040,550 L 160,550 Z"
  },
  minivan: {
    body: "M 200,420 L 210,240 L 500,220 L 750,220 L 900,350 L 960,450 L 960,550 L 200,550 Z",
    window: "M 230,260 L 500,240 L 730,240 L 850,350 L 850,420 L 230,420 Z",
    underbody: "M 200,530 L 960,530 L 960,550 L 200,550 Z"
  },
  sedan_luxury: {
    body: "M 130,420 L 230,300 L 460,270 L 680,270 L 920,350 L 1070,440 L 1070,550 L 130,550 Z",
    window: "M 260,320 L 460,290 L 660,290 L 850,360 L 850,410 L 260,410 Z",
    underbody: "M 130,530 L 1070,530 L 1070,550 L 130,550 Z"
  },
  sportback: {
    body: "M 140,430 L 270,300 L 450,260 L 630,260 L 900,380 L 1050,450 L 1050,550 L 140,550 Z",
    window: "M 290,320 L 450,280 L 610,280 L 820,380 L 820,410 L 290,410 Z",
    underbody: "M 140,530 L 1050,530 L 1050,550 L 140,550 Z"
  },
  sedan_sport: {
    body: "M 150,430 L 240,300 L 460,270 L 660,270 L 890,360 L 1050,440 L 1050,550 L 150,550 Z",
    window: "M 270,320 L 460,290 L 640,290 L 820,360 L 820,420 L 270,420 Z",
    underbody: "M 150,530 L 1050,530 L 1050,550 L 150,550 Z"
  },
  sedan_mid: {
    body: "M 160,420 L 250,290 L 470,260 L 670,260 L 880,350 L 1040,440 L 1040,550 L 160,550 Z",
    window: "M 280,310 L 470,280 L 650,280 L 810,350 L 810,410 L 280,410 Z",
    underbody: "M 160,530 L 1040,530 L 1040,550 L 160,550 Z"
  }
};

cars.forEach(car => {
  const shape = shapes[car.type];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 750">
  <!-- Shadow -->
  <ellipse cx="600" cy="610" rx="420" ry="25" fill="#000000" opacity="0.15" />
  
  <!-- Body -->
  <path d="${shape.body}" fill="${car.color}" />
  
  <!-- Underbody -->
  <path d="${shape.underbody}" fill="#0A0B0E" opacity="0.8" />
  
  <!-- Windows -->
  <path d="${shape.window}" fill="#CFE0EE" opacity="0.9" />

  <!-- Headlight -->
  <path d="M 980,440 L 1020,440 L 1000,470 L 970,470 Z" fill="#FFFFFF" opacity="0.9" />
  <!-- Taillight -->
  <path d="M 180,440 L 220,440 L 220,470 L 190,470 Z" fill="#FF2A2A" opacity="0.9" />

  <!-- Wheels Left -->
  <!-- Cutout -->
  <path d="M 275,550 A 85,85 0 0,1 445,550 Z" fill="#0A0B0E" opacity="0.9" />
  <!-- Tire -->
  <circle cx="360" cy="550" r="75" fill="#1B1F24" />
  <!-- Rim -->
  <circle cx="360" cy="550" r="50" fill="#AEB6C0" />
  <circle cx="360" cy="550" r="15" fill="#1B1F24" />

  <!-- Wheels Right -->
  <!-- Cutout -->
  <path d="M 755,550 A 85,85 0 0,1 925,550 Z" fill="#0A0B0E" opacity="0.9" />
  <!-- Tire -->
  <circle cx="840" cy="550" r="75" fill="#1B1F24" />
  <!-- Rim -->
  <circle cx="840" cy="550" r="50" fill="#AEB6C0" />
  <circle cx="840" cy="550" r="15" fill="#1B1F24" />

  <!-- Top highlight -->
  <path d="M 400,260 L 700,260 L 680,275 L 420,275 Z" fill="#FFFFFF" opacity="0.2" />
</svg>`;
  
  fs.writeFileSync(path.join(outDir, car.slug + '.svg'), svg);
});
console.log('SVG generation complete.');
