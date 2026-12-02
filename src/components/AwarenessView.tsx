import { useState } from 'react';
import {
  AlertOctagon,
  Droplets,
  Filter,
  Globe,
  HeartPulse,
  Sprout,
} from 'lucide-react';
import sdg6CleanWaterImg from '../assets/images/sdg6_clean_water_1796226780393.jpg';

type TopicId =
  | 'sdg6'
  | 'importance'
  | 'pollution'
  | 'effects'
  | 'purification'
  | 'conservation';

const TOPICS: Array<{
  id: TopicId;
  label: string;
  title: string;
  points: Array<{ heading: string; detail: string }>;
}> = [
  {
    id: 'sdg6',
    label: 'UN SDG 6',
    title: 'UN Sustainable Development Goal 6',
    points: [
      {
        heading: 'Target 6.1 · Safe Drinking Water',
        detail: 'Universal, equitable access to safe and affordable drinking water by 2030.',
      },
      {
        heading: 'Target 6.3 · Water Quality',
        detail: 'Cut chemical dumping, halve untreated wastewater, and expand safe reuse.',
      },
      {
        heading: 'Target 6.4 · Water Efficiency',
        detail: 'Reduce freshwater waste across agriculture, industry, and cities.',
      },
      {
        heading: 'AI & Student Monitoring',
        detail: 'Regular testing of pH, turbidity, TDS, and DO catches pollution early.',
      },
    ],
  },
  {
    id: 'importance',
    label: 'Importance',
    title: 'Importance of Clean Water',
    points: [
      {
        heading: 'Public Health',
        detail: 'Prevents waterborne disease and supports daily hydration and sanitation.',
      },
      {
        heading: 'Freshwater Ecosystems',
        detail: 'Balanced pH (6.5–8.5) and DO (>6 mg/L) keep rivers and fish alive.',
      },
      {
        heading: 'Education & Equity',
        detail: 'Safe school water improves student attendance and community well-being.',
      },
      {
        heading: 'Food Security',
        detail: 'Low-salinity irrigation water protects soil fertility and crop yields.',
      },
    ],
  },
  {
    id: 'pollution',
    label: 'Pollution',
    title: 'Common Causes of Water Pollution',
    points: [
      {
        heading: 'Untreated Sewage',
        detail: 'Organic waste consumes dissolved oxygen and creates hypoxic zones.',
      },
      {
        heading: 'Industrial Effluents',
        detail: 'Acids, alkalis, and heavy metals spike conductivity and shift pH.',
      },
      {
        heading: 'Agricultural Runoff',
        detail: 'Fertilizers and pesticides wash into lakes, causing algal blooms.',
      },
      {
        heading: 'Over-Extraction',
        detail: 'Falling groundwater tables concentrate TDS and mineral salts.',
      },
    ],
  },
  {
    id: 'effects',
    label: 'Effects',
    title: 'Effects of Contaminated Water',
    points: [
      {
        heading: 'Waterborne Illness',
        detail: 'High turbidity shields bacteria and viruses (cholera, typhoid) from treatment.',
      },
      {
        heading: 'Toxicity & Mineral Stress',
        detail: 'Excess TDS, nitrates, or acidic metal leaching harm long-term health.',
      },
      {
        heading: 'Aquatic Die-Offs',
        detail: 'Dissolved oxygen below 4 mg/L suffocates aquatic organisms.',
      },
      {
        heading: 'Pipe Damage',
        detail: 'Low pH corrodes metal pipes while excess TDS causes hard scaling.',
      },
    ],
  },
  {
    id: 'purification',
    label: 'Purification',
    title: 'Water Purification Methods',
    points: [
      {
        heading: 'Sediment & Sand Filtration',
        detail: 'Removes suspended mud and lowers turbidity (NTU) rapidly.',
      },
      {
        heading: 'Activated Carbon',
        detail: 'Adsorbs chlorine, bad odors, and organic chemical traces.',
      },
      {
        heading: 'Reverse Osmosis (RO)',
        detail: 'Reduces high TDS and electrical conductivity via semi-permeable membranes.',
      },
      {
        heading: 'Boiling & UV-C Light',
        detail: 'Neutralizes bacteria, protozoa, and viruses after turbidity is cleared.',
      },
    ],
  },
  {
    id: 'conservation',
    label: 'Conservation',
    title: 'Water Conservation Techniques',
    points: [
      {
        heading: 'Rainwater Harvesting',
        detail: 'Stores filtered rooftop rain or recharges local groundwater.',
      },
      {
        heading: 'Greywater Reuse',
        detail: 'Recycles sink/laundry water for gardens, cutting demand by ~30%.',
      },
      {
        heading: 'Drip Irrigation',
        detail: 'Delivers water directly to plant roots with minimal evaporation.',
      },
      {
        heading: 'Leak Audits & Aerators',
        detail: 'Fixing drips and using aerator taps saves thousands of liters yearly.',
      },
    ],
  },
];

export function AwarenessView() {
  const [activeTopic, setActiveTopic] = useState<TopicId>('sdg6');
  const current = TOPICS.find((t) => t.id === activeTopic) || TOPICS[0];

  const TopicIcon =
    activeTopic === 'sdg6'
      ? Globe
      : activeTopic === 'importance'
        ? Droplets
        : activeTopic === 'pollution'
          ? AlertOctagon
          : activeTopic === 'effects'
            ? HeartPulse
            : activeTopic === 'purification'
              ? Filter
              : Sprout;

  return (
    <div className="space-y-5">
      <section className="bg-white border border-[#DCE8F5] rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 items-stretch">
        <div className="relative min-h-[190px] lg:min-h-[240px] bg-[#0A2540]">
          <img
            src={sdg6CleanWaterImg}
            alt="Clean freshwater monitoring station"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-5 sm:p-7 flex flex-col justify-center space-y-2">
          <p className="text-xs font-semibold text-[#0D9488]">
            UN SDG 6 · Clean Water & Sanitation
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0A2540] leading-tight [text-wrap:balance]">
            Water Awareness & Purification Guide
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Quick, structured knowledge for Class 12 AI & environmental science: why clean water
            matters, pollution causes, purification, and conservation.
          </p>
        </div>
      </section>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {TOPICS.map((topic) => (
          <button
            key={topic.id}
            type="button"
            onClick={() => setActiveTopic(topic.id)}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTopic === topic.id
                ? 'bg-[#0A2540] text-white'
                : 'bg-white border border-[#DCE8F5] text-slate-600 hover:text-[#0A2540]'
            }`}
          >
            {topic.label}
          </button>
        ))}
      </div>

      <section className="bg-white border border-[#DCE8F5] rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#EEF4FA] pb-3">
          <TopicIcon className="w-5 h-5 text-[#0284C7] shrink-0" />
          <h2 className="text-base sm:text-lg font-bold text-[#0A2540]">{current.title}</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {current.points.map((pt, idx) => (
            <div
              key={pt.heading}
              className="p-3.5 rounded-xl bg-[#F8FBFF] border border-[#E2EDF8] space-y-1"
            >
              <span className="text-[11px] font-mono font-semibold text-[#0284C7]">0{idx + 1}.</span>
              <h3 className="text-sm font-bold text-[#0A2540]">{pt.heading}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{pt.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
