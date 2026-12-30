import { Project, Experience, Certification, SkillCategory, EducationItem, JourneyMilestone } from '../types/portfolio';

export const PERSONAL_INFO = {
  name: 'Shubham Bansal',
  tagline: 'Build. Innovate. Engineer the Future.',
  role: 'Aspiring Software Developer | Full-Stack Development | Applied AI',
  bio: 'Computer Science undergraduate at IMS Engineering College (2025–2029) and Web Developer Intern at Codec Technologies India, with prior internship experience at CodSoft and InternNova. Builds full-stack applications and AI-enabled products using React, TypeScript, Node.js, Express, Firebase and Gemini API. Seeking software development and full-stack internship opportunities.',
  aboutDetailed: [
    'Computer Science undergraduate at IMS Engineering College, Ghaziabad (AKTU, 2025–2029) and Winter Intern (Web Developer) at Codec Technologies India, with prior web development internships at CodSoft and InternNova.',
    'I build full-stack web applications and AI-enabled products using React, TypeScript, Node.js, Express, Firebase, and the Google Gemini API — turning real workflows into clean, reliable interfaces.',
    'Currently seeking software development and full-stack internship opportunities while practising Data Structures & Algorithms on LeetCode (shubhambansal58).'
  ],
  location: 'Ghaziabad, Uttar Pradesh, India',
  email: 'bansalshubham182@gmail.com',
  phone: '+91 8800659025',
  github: 'https://github.com/SHUBHAMBANSAL58',
  linkedin: 'https://www.linkedin.com/in/shubham-bansal-600099424',
  leetcode: 'https://leetcode.com/u/shubhambansal58/',
  googleSkills: 'https://www.skills.google/public_profiles/ce4bcd61-6585-4179-bb76-dc4781eb64fc',
  heroImage: '/assets/aistudio/293931133_96f63d69.jpg',
  stats: [
    { label: 'Featured Case Studies', value: '8' },
    { label: 'Public GitHub Repos', value: '10' },
    { label: 'Internships & Roles', value: '5' },
    { label: 'Listed Certifications', value: '10' }
  ]
};

export const PROJECTS: Project[] = [
  {
    id: 'skillsync-ai',
    title: 'SkillSync AI 4.0',
    tagline: 'AI Career Intelligence Platform',
    description: 'Resume/ATS analysis, job matching, skill-gap insights, learning roadmaps, interview practice and progress analytics.',
    image: '/assets/images/project_skillsync_ai_1793725440448.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/SKILLSYNC-AI',
    liveUrl: 'https://skillsync-ai-eight-beta.vercel.app',
    technologies: ['React 19', 'TypeScript', 'Firebase', 'Gemini API', 'Three.js', 'Recharts'],
    primaryTechnologies: ['React 19', 'TypeScript', 'Gemini API'],
    category: 'AI & Web',
    projectTypes: ['AI/ML', 'Web'],
    dateCompleted: 'Dec 2026',
    timeline: 'Updated Dec 2026',
    features: [
      'Resume and ATS compatibility analysis with actionable feedback',
      'Job matching and skill-gap insights mapped against target roles',
      'Structured learning roadmaps with interactive progress analytics',
      'Interview practice workflows built with React 19, Firebase, Gemini API, Three.js, and Recharts'
    ],
    highlights: ['ATS Analysis', 'Skill-Gap Insights', 'Learning Roadmaps'],
    caseStudy: {
      overview: 'SkillSync AI 4.0 is an AI career intelligence platform covering resume/ATS analysis, job matching, skill-gap insights, learning roadmaps, interview practice, and progress analytics.',
      problem: 'Students and self-taught developers often struggle to identify exact skill gaps and build relevant portfolio artifacts aligned with real market roles.',
      role: 'Full Stack Developer & System Designer — Built the React 19 + TypeScript interface, Firebase persistence, Gemini API workflows, Recharts analytics, and Three.js visuals.',
      architecture: [
        { layer: 'Presentation Layer', component: 'React 19 + TypeScript + Three.js', description: 'Interactive career intelligence UI, Recharts analytics, and responsive roadmap views' },
        { layer: 'AI Intelligence Engine', component: 'Google Gemini API', description: 'Powers resume/ATS analysis, job matching, skill-gap insights, and interview practice' },
        { layer: 'Persistence Layer', component: 'Firebase', description: 'Stores user career progress, roadmaps, and analytics states' }
      ],
      challenges: [
        {
          challenge: 'Visualizing non-linear career roadmaps without rendering performance bottlenecks.',
          solution: 'Implemented modular component memoization and lightweight graph layouts alongside Recharts.'
        },
        {
          challenge: 'Normalizing diverse tech roles and varying skill terminology.',
          solution: 'Created a canonical skill taxonomy mapping synonyms (e.g., "React", "ReactJS", "React.js") to unified evaluation buckets.'
        }
      ],
      futureImprovements: [
        'Automated GitHub commit parsing to dynamically score developer language proficiencies',
        'Exportable career readiness dossiers for recruiters'
      ]
    },
    previewSnippets: [
      {
        id: 'roadmap-engine',
        title: 'Skill Gap Evaluation Schema',
        subtitle: 'Vector Analysis Pipeline & Role Matching Logic',
        type: 'code_snippet',
        badge: 'API Engine',
        codeLanguage: 'TypeScript',
        codeSnippet: `// SkillSync Career Gap Matching Engine
interface EvaluationRequest {
  userSkills: string[];
  targetRole: string;
}

export async function evaluateSkillReadiness(req: EvaluationRequest) {
  const roleTaxonomy = await getCanonicalRoleProfile(req.targetRole);
  const matched = req.userSkills.filter(s => roleTaxonomy.required.includes(s));
  const missing = roleTaxonomy.required.filter(s => !req.userSkills.includes(s));

  return {
    readinessScore: Math.round((matched.length / roleTaxonomy.required.length) * 100),
    immediateMilestones: missing.slice(0, 3),
    recommendedProjects: roleTaxonomy.curatedProjects
  };
}`
      },
      {
        id: 'architecture-flow',
        title: 'Career Intelligence & AI Flow',
        subtitle: 'React 19 + TypeScript + Firebase + Gemini API',
        type: 'architecture_diagram',
        badge: 'Architecture',
        codeLanguage: 'Layer Map',
        codeSnippet: `[ Client: React 19 + TypeScript + Recharts ]
                   │
                   ▼
[ AI Engine: Google Gemini API ]
                   │
                   ▼
[ Persistence: Firebase ]`
      }
    ]
  },
  {
    id: 'nexora-v3',
    title: 'NEXORA V3',
    tagline: 'AI Multi-Vendor Marketplace',
    description: 'Customer, seller and admin workflows with an AI shopping concierge, order tracking and GST invoice exports.',
    image: '/assets/images/project_nexora_v3.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/NEXORA-V3-AI-Multi-Vendor-Marketplace',
    liveUrl: 'https://nexora-v3-ai-multi-vendor-marketpla.vercel.app',
    technologies: ['React', 'TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'Firebase', 'Gemini AI'],
    primaryTechnologies: ['React', 'TypeScript', 'PostgreSQL'],
    category: 'E-commerce',
    projectTypes: ['AI/ML', 'Web'],
    dateCompleted: 'Dec 2026',
    timeline: 'Updated Dec 2026',
    features: [
      'Customer, seller, and admin role-separated marketplace workflows',
      'AI shopping concierge assisting discovery and selection',
      'Order tracking and exportable INR GST invoices',
      'Built with React, TypeScript, Node.js, Express, PostgreSQL, Firebase, and Gemini AI'
    ],
    highlights: ['AI Shopping Concierge', '3 Role Workflows', 'GST Invoice Exports'],
    caseStudy: {
      overview: 'NEXORA V3 brings customer, seller, and admin marketplace workflows together with an AI shopping concierge, order tracking, and GST invoice exports.',
      problem: 'Demo e-commerce projects often stop at a static product grid and skip seller operations, localized tax invoicing, and post-purchase tracking.',
      role: 'Creator & Full Stack Developer — Built the React/TypeScript portals, Express backend, PostgreSQL/Firebase data flows, and Gemini AI concierge.',
      architecture: [
        { layer: 'Multi-Role Portals', component: 'React + TypeScript Workspaces', description: 'Customer, seller, and admin views in one marketplace application' },
        { layer: 'Backend & APIs', component: 'Node.js + Express', description: 'Order management, GST invoice export, and concierge orchestration' },
        { layer: 'Data & AI Layer', component: 'PostgreSQL + Firebase + Gemini AI', description: 'Structured commerce storage, auth/sync, and AI shopping concierge' }
      ],
      challenges: [
        {
          challenge: 'Unifying customer shopping, seller management, and admin oversight without cluttering a single interface.',
          solution: 'Structured distinct role-focused portal workflows inside one shared marketplace application.'
        },
        {
          challenge: 'Representing India-specific commerce details cleanly in a web app.',
          solution: 'Built INR GST invoice generation with export alongside end-to-end order tracking.'
        }
      ],
      futureImprovements: [
        'Connect live merchant sandbox webhooks and extended vendor analytics',
        'Add vendor fulfillment SLA summaries and comparative payout reports'
      ]
    },
    previewSnippets: [
      {
        id: 'nexora-schema',
        title: 'Marketplace Order & GST Model (Conceptual)',
        subtitle: 'Typed domain structure covering portals, INR GST billing, and tracking',
        type: 'code_snippet',
        badge: 'Domain Model',
        codeLanguage: 'TypeScript',
        codeSnippet: `// Conceptual marketplace order record for NEXORA V3
export type PortalRole = 'customer' | 'seller' | 'admin';

export interface MarketplaceOrder {
  orderId: string;
  currency: 'INR';
  gstAmountInr: number;
  trackingStatus: string;
}`
      },
      {
        id: 'nexora-architecture',
        title: 'Marketplace Order & Portal Flow',
        subtitle: 'End-to-end buyer, vendor, invoicing, and tracking architecture',
        type: 'architecture_diagram',
        badge: 'Architecture',
        codeLanguage: 'Flow Map',
        codeSnippet: `[ Gemini AI Concierge ] ──► [ Customer / Seller / Admin ]
                                        │
                                        ▼
                       [ Node.js + Express API ]
                                        │
                      ┌─────────────────┴─────────────────┐
                      ▼                                   ▼
            [ PostgreSQL / Firebase ]          [ GST Invoice Export ]`
      }
    ]
  },
  {
    id: 'aethergrid',
    title: 'AETHERGRID',
    tagline: 'Environmental Intelligence',
    description: 'Live weather and air-quality data, 3D WebGL Earth exploration, multi-hazard analytics and SHA-256 data provenance.',
    image: '/assets/images/project_aethergrid.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/AETHERGRID',
    liveUrl: 'https://aethergrid-rouge.vercel.app',
    technologies: ['TypeScript', 'React', 'WebGL', 'Open-Meteo', 'CAMS'],
    primaryTechnologies: ['TypeScript', 'React', 'WebGL'],
    category: 'AI & Web',
    projectTypes: ['AI/ML', 'Web'],
    dateCompleted: 'Dec 2026',
    timeline: 'Updated Dec 2026',
    features: [
      'Live weather and air-quality data powered by Open-Meteo and CAMS',
      'Interactive 3D WebGL Earth exploration view',
      'Multi-hazard environmental analytics dashboards',
      'SHA-256 data provenance hashing for transparency'
    ],
    highlights: ['3D WebGL Earth', 'Open-Meteo & CAMS', 'SHA-256 Provenance'],
    caseStudy: {
      overview: 'AETHERGRID combines live weather and air-quality feeds, 3D WebGL Earth exploration, multi-hazard analytics, and SHA-256 data provenance in one interface.',
      problem: 'Environmental datasets across weather, air quality, and regional hazards are typically fragmented across separate tools.',
      role: 'Creator & Full Stack Developer — Built the TypeScript + React frontend, WebGL Earth view, Open-Meteo/CAMS integrations, and provenance pipeline.',
      architecture: [
        { layer: 'Presentation & 3D Layer', component: 'TypeScript + React + WebGL', description: 'Interactive 3D Earth canvas and multi-hazard dashboards' },
        { layer: 'Environmental Feeds', component: 'Open-Meteo & CAMS APIs', description: 'Live weather and atmospheric air-quality ingestion' },
        { layer: 'Verification Layer', component: 'SHA-256 Data Provenance', description: 'Cryptographic integrity hashes attached to fetched telemetry snapshots' }
      ],
      challenges: [
        {
          challenge: 'Keeping 3D planetary visualization responsive alongside live environmental overlays.',
          solution: 'Separated WebGL scene rendering from structured telemetry panels so indicators stay legible.'
        },
        {
          challenge: 'Verifying integrity of external telemetry snapshots displayed to users.',
          solution: 'Computed SHA-256 data provenance hashes alongside multi-hazard analytics outputs.'
        }
      ],
      futureImprovements: [
        'Expand regional telemetry comparisons and exportable environmental risk snapshots',
        'Add automated historical trend comparisons across tracked urban zones'
      ]
    },
    previewSnippets: [
      {
        id: 'aethergrid-schema',
        title: 'Environmental Signal Model (Conceptual)',
        subtitle: 'Typed domain schema covering weather, AQI, and SHA-256 provenance',
        type: 'code_snippet',
        badge: 'Domain Model',
        codeLanguage: 'TypeScript',
        codeSnippet: `// Conceptual environmental telemetry model for AETHERGRID
export interface RegionHazardSnapshot {
  region: string;
  observedAt: string;
  airQualityIndex: number;
  source: 'Open-Meteo' | 'CAMS';
  provenanceSha256: string;
}`
      },
      {
        id: 'aethergrid-architecture',
        title: 'Environmental Telemetry & Provenance Flow',
        subtitle: 'Live atmospheric feeds mapped to WebGL Earth & analytics',
        type: 'architecture_diagram',
        badge: 'Architecture',
        codeLanguage: 'Layer Map',
        codeSnippet: `[ Open-Meteo & CAMS Feeds ]
            │
            ▼
[ SHA-256 Provenance & Hazard Analytics ]
            │
            ▼
[ React + TypeScript + 3D WebGL Earth ]`
      }
    ]
  },
  {
    id: 'tracenest',
    title: 'TRACENEST',
    tagline: 'Product Safety & Recall Intelligence',
    description: 'Digital product passports, traceable product matching, investigation dossiers and exportable reports.',
    image: '/assets/images/project_tracenest.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/TRACENEST',
    liveUrl: 'https://tracenest.ai.studio',
    technologies: ['React', 'TypeScript', 'Express', 'Firebase', 'Gemini AI', 'Three.js'],
    primaryTechnologies: ['React', 'TypeScript', 'Gemini AI'],
    category: 'AI & Web',
    projectTypes: ['AI/ML', 'Tools', 'Web'],
    dateCompleted: 'Dec 2026',
    timeline: 'Updated Dec 2026',
    features: [
      'Digital product passports tracking item provenance and details',
      'Traceable product matching against safety and recall signals',
      'Investigation dossiers powered by Gemini AI',
      'Exportable safety and recall intelligence reports'
    ],
    highlights: ['Product Passports', 'Investigation Dossiers', 'Exportable Reports'],
    caseStudy: {
      overview: 'TRACENEST delivers digital product passports, traceable product matching, investigation dossiers, and exportable safety reports.',
      problem: 'Households and buyers rarely cross-check their owned items against product safety notices or recalls once a purchase is completed.',
      role: 'Creator & Full Stack Developer — Built the React/TypeScript frontend, Express backend, Firebase storage, Gemini AI analysis, and Three.js visuals.',
      architecture: [
        { layer: 'Passport & Dossier UI', component: 'React + TypeScript + Three.js', description: 'Digital product passports and exportable investigation dossier views' },
        { layer: 'API & AI Layer', component: 'Express + Gemini AI', description: 'Traceable product matching and guided safety review workflows' },
        { layer: 'Persistence', component: 'Firebase', description: 'Stores product passports and saved investigation records' }
      ],
      challenges: [
        {
          challenge: 'Balancing structured product passport records with prominent recall visibility.',
          solution: 'Elevated verification status and recall context directly into the item dossier view.'
        },
        {
          challenge: 'Keeping safety insights easy to scan and share.',
          solution: 'Structured findings into exportable investigation dossiers.'
        }
      ],
      futureImprovements: [
        'Add recurring recall notice reminders and warranty timeline tracking',
        'Support batch export of personal inventory safety records'
      ]
    },
    previewSnippets: [
      {
        id: 'tracenest-schema',
        title: 'Digital Product Passport Model (Conceptual)',
        subtitle: 'Typed domain model linking product passports with recall dossiers',
        type: 'code_snippet',
        badge: 'Domain Model',
        codeLanguage: 'TypeScript',
        codeSnippet: `// Conceptual digital product passport for TRACENEST
export interface ProductPassport {
  passportId: string;
  productName: string;
  recallStatus: 'clear' | 'review' | 'recalled';
  dossierSummary: string;
}`
      },
      {
        id: 'tracenest-architecture',
        title: 'Passport to Investigation Dossier Flow',
        subtitle: 'React + Express + Firebase + Gemini AI',
        type: 'architecture_diagram',
        badge: 'Architecture',
        codeLanguage: 'Flow Map',
        codeSnippet: `[ Digital Product Passports ]
              │
              ▼
[ Express API + Gemini AI Matching ]
              │
              ▼
[ Investigation Dossier & Exportable Report ]`
      }
    ]
  },
  {
    id: 'quantum-core-x',
    title: 'QUANTUM CORE X',
    tagline: 'Scientific Computing Workspace',
    description: 'Calculations, unit conversion, symbolic mathematics, 2D/3D graphing, physics simulations and an optional AI assistant.',
    image: '/assets/images/project_quantum_core_x_1798538636308.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/QUANTUM-CORE',
    liveUrl: 'https://quantum-core-weld.vercel.app',
    technologies: ['React', 'TypeScript', 'Express', 'Three.js', 'D3.js', 'Firebase'],
    primaryTechnologies: ['React', 'TypeScript', 'Three.js'],
    category: 'Tools',
    projectTypes: ['Tools', 'Web'],
    dateCompleted: 'Dec 2026',
    timeline: 'Updated Dec 2026',
    features: [
      'Scientific calculations, unit conversion, and symbolic mathematics',
      'Interactive 2D graphing (D3.js) and 3D graphing (Three.js)',
      'Browser-based physics simulations workspace',
      'Optional AI assistant backed by Express and Firebase'
    ],
    highlights: ['Symbolic Math', '2D/3D Graphing', 'Physics Simulations'],
    caseStudy: {
      overview: 'QUANTUM CORE X is a scientific computing workspace combining calculations, unit conversion, symbolic mathematics, 2D/3D graphing, physics simulations, and an optional AI assistant.',
      problem: 'Students and engineers frequently switch between separate calculators, unit converters, graphing tools, and simulation sandboxes.',
      role: 'Creator & Full Stack Developer — Built the React + TypeScript interface, Express services, D3.js and Three.js visualization modules, and Firebase integration.',
      architecture: [
        { layer: 'Workspace UI', component: 'React + TypeScript', description: 'Unified interface for calculations, unit conversion, and symbolic mathematics' },
        { layer: 'Visualization Engine', component: 'D3.js + Three.js', description: '2D plotting, 3D graphing, and interactive physics simulations' },
        { layer: 'Backend & Persistence', component: 'Express + Firebase', description: 'Optional AI assistant routing and saved workspace state' }
      ],
      challenges: [
        {
          challenge: 'Supporting both precise 2D scientific charts and interactive 3D scenes in one browser app.',
          solution: 'Paired D3.js for crisp 2D graphing with Three.js for 3D graphing and physics simulation views.'
        }
      ],
      futureImprovements: [
        'Add shareable equation presets and exportable SVG/PNG graph snapshots'
      ]
    },
    previewSnippets: [
      {
        id: 'quantum-model',
        title: 'Computation & Graphing Request Model',
        subtitle: 'Typed workspace dispatch for math, units, and simulations',
        type: 'code_snippet',
        badge: 'Domain Model',
        codeLanguage: 'TypeScript',
        codeSnippet: `// Conceptual workspace command for QUANTUM CORE X
export type WorkspaceMode =
  | 'calculate'
  | 'unit_convert'
  | 'symbolic_math'
  | 'graph_2d'
  | 'graph_3d'
  | 'physics_sim';

export interface ComputeRequest {
  mode: WorkspaceMode;
  expression: string;
}`
      },
      {
        id: 'quantum-architecture',
        title: 'Scientific Workspace Pipeline',
        subtitle: 'React + TypeScript + Express + D3.js + Three.js + Firebase',
        type: 'architecture_diagram',
        badge: 'Architecture',
        codeLanguage: 'Layer Map',
        codeSnippet: `[ React + TypeScript Scientific Workspace ]
            │
   ┌────────┴────────┐
   ▼                 ▼
[ D3.js 2D ]   [ Three.js 3D & Physics ]
            │
            ▼
[ Express API & Firebase Persistence ]`
      }
    ]
  },
  {
    id: 'quizverse-nexus',
    title: 'QuizVerse Nexus',
    tagline: 'AI Quiz & Learning Ecosystem',
    description: 'Quiz and assessment platform with a live multiplayer arena and adaptive analytics.',
    image: '/assets/images/project_quizverse_nexus.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/QuizVerse-Nexus',
    liveUrl: 'https://quiz-verse-nexus.vercel.app',
    technologies: ['TypeScript'],
    primaryTechnologies: ['TypeScript'],
    category: 'AI & Web',
    projectTypes: ['AI/ML', 'Web'],
    dateCompleted: 'Dec 2026',
    timeline: 'Updated Dec 2026',
    features: [
      'Quiz and assessment platform built in TypeScript',
      'Live multiplayer arena for interactive sessions',
      'Adaptive analytics tracking learner progression'
    ],
    highlights: ['Live Multiplayer Arena', 'Adaptive Analytics', 'AI Quiz Platform'],
    caseStudy: {
      overview: 'QuizVerse Nexus is a quiz and assessment platform featuring a live multiplayer arena and adaptive analytics.',
      problem: 'Most practice quiz apps treat learning as isolated drills without adaptive analytics or live collaborative competition.',
      role: 'Creator & Developer — Built the TypeScript quiz, arena, and adaptive analytics experience deployed on Vercel.',
      architecture: [
        { layer: 'Quiz & Arena UI', component: 'TypeScript Interface', description: 'Supports solo assessments alongside live multiplayer arena sessions' },
        { layer: 'Adaptive Analytics', component: 'Performance Tracking', description: 'Surfaces topic mastery patterns and progression across attempts' },
        { layer: 'Hosting', component: 'Vercel Deployment', description: 'Fast production delivery for public quiz sessions' }
      ],
      challenges: [
        {
          challenge: 'Connecting solo practice, live multiplayer rooms, and analytics in a unified interface.',
          solution: 'Organized the platform into modular quiz, arena, and analytics views.'
        }
      ],
      futureImprovements: [
        'Expand host moderation controls for larger classroom or club sessions'
      ]
    },
    previewSnippets: [
      {
        id: 'quizverse-schema',
        title: 'Assessment Model (Conceptual)',
        subtitle: 'Typed domain model covering arena sessions and adaptive analytics',
        type: 'code_snippet',
        badge: 'Domain Model',
        codeLanguage: 'TypeScript',
        codeSnippet: `// Conceptual assessment summary for QuizVerse Nexus
export interface AssessmentOutcome {
  sessionId: string;
  mode: 'solo' | 'multiplayer_arena';
  adaptiveTopics: string[];
}`
      },
      {
        id: 'quizverse-architecture',
        title: 'Assessment & Arena Flow',
        subtitle: 'Unified learning ecosystem built in TypeScript',
        type: 'architecture_diagram',
        badge: 'Architecture',
        codeLanguage: 'Flow Map',
        codeSnippet: `[ Quiz & Assessment Module ]
            │
     ┌──────┴──────┐
     ▼             ▼
[ Solo Mode ]  [ Live Multiplayer Arena ]
     │             │
     └──────┬──────┘
            ▼
  [ Adaptive Analytics ]`
      }
    ]
  },
  {
    id: 'inkwave-nexus',
    title: 'INKWAVE Nexus',
    tagline: 'AI Social Publishing Platform',
    description: 'Social publishing with a four-agent task orchestration workspace and dependency graphs.',
    image: '/assets/images/project_inkwave_nexus_1798538636916.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/INKWAVE-NEXUS',
    liveUrl: 'https://inkwave-nexus.vercel.app',
    technologies: ['TypeScript'],
    primaryTechnologies: ['TypeScript'],
    category: 'AI & Web',
    projectTypes: ['AI/ML', 'Tools', 'Web'],
    dateCompleted: 'Dec 2026',
    timeline: 'Updated Dec 2026',
    features: [
      'AI-powered social publishing workflow built in TypeScript',
      'Four-agent task orchestration workspace',
      'Interactive task dependency graphs for coordinated execution'
    ],
    highlights: ['4-Agent Orchestration', 'Dependency Graphs', 'Social Publishing'],
    caseStudy: {
      overview: 'INKWAVE Nexus pairs an AI social publishing platform with a four-agent task orchestration workspace and dependency graphs.',
      problem: 'Managing multi-step content creation workflows often fragments across separate planning tools and publishing editors.',
      role: 'Creator & Developer — Built the TypeScript social publishing platform, four-agent orchestration workspace, and dependency graph visualization.',
      architecture: [
        { layer: 'Publishing Studio', component: 'TypeScript Frontend', description: 'Content drafting, scheduling, and social publishing interface' },
        { layer: 'Orchestration Layer', component: 'Four-Agent Task Workspace', description: 'Coordinates parallel and sequential tasks across four specialized agent roles' },
        { layer: 'Graph Layer', component: 'Dependency Graphs', description: 'Visualizes task relationships and execution order' }
      ],
      challenges: [
        {
          challenge: 'Representing multi-agent task dependencies clearly alongside publishing workflows.',
          solution: 'Structured task orchestration around explicit dependency graphs inside the creator workspace.'
        }
      ],
      futureImprovements: [
        'Add exportable workflow templates for recurring publishing campaigns'
      ]
    },
    previewSnippets: [
      {
        id: 'inkwave-model',
        title: 'Four-Agent Task Node Model',
        subtitle: 'Typed dependency graph node for orchestrated publishing',
        type: 'code_snippet',
        badge: 'Domain Model',
        codeLanguage: 'TypeScript',
        codeSnippet: `// Conceptual task node for INKWAVE Nexus
export interface AgentTaskNode {
  id: string;
  agentSlot: 1 | 2 | 3 | 4;
  title: string;
  dependsOn: string[];
  status: 'queued' | 'running' | 'done';
}`
      },
      {
        id: 'inkwave-architecture',
        title: 'Four-Agent Orchestration Flow',
        subtitle: 'Dependency-driven social publishing pipeline',
        type: 'architecture_diagram',
        badge: 'Architecture',
        codeLanguage: 'Flow Map',
        codeSnippet: `[ Creator Brief ]
        │
        ▼
[ 4-Agent Orchestration Workspace ]
        │
        ▼
[ Dependency Graph Scheduler ]
        │
        ▼
[ Social Publishing Studio ]`
      }
    ]
  },
  {
    id: 'developer-portfolio',
    title: 'Developer Portfolio',
    tagline: 'Personal Website',
    description: 'Interactive website presenting projects, technical skills, experience and certifications.',
    image: '/assets/images/project_developer_portfolio_1798538635567.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/Shubham-Bansal--Portfolio',
    liveUrl: 'https://shubham-bansal-full-stack-developer-portfolio.ai.studio/',
    technologies: ['TypeScript'],
    primaryTechnologies: ['TypeScript'],
    category: 'Web',
    projectTypes: ['Web'],
    dateCompleted: 'Dec 2026',
    timeline: 'Updated Dec 2026',
    features: [
      'Interactive showcase of featured projects, technical skills, experience, and certifications',
      'Direct View CV and Download CV access backed by the official resume PDF',
      'Dynamic project filtering, responsive layout, and accessible navigation'
    ],
    highlights: ['Personal Showcase', 'Interactive Filters', 'Resume Access'],
    caseStudy: {
      overview: 'My personal interactive developer portfolio presenting featured engineering projects, technical skills, internships, education, achievements, certifications, and resume access.',
      problem: 'Static résumés limit how much architecture detail, live demos, and interactive context reviewers can explore.',
      role: 'Creator & Full Stack Developer — Built and maintained the TypeScript portfolio site with live GitHub integration and CMS controls.',
      architecture: [
        { layer: 'Frontend Interface', component: 'TypeScript Web App', description: 'Responsive portfolio sections, interactive filters, and case study pages' },
        { layer: 'Content & Data Layer', component: 'Structured Portfolio Store & CMS', description: 'Single source of truth keeping profile, projects, skills, and CV synchronized' },
        { layer: 'Deployment', component: 'AI Studio & Public Hosting', description: 'Serves the live app and official PDF resume publicly' }
      ],
      challenges: [
        {
          challenge: 'Keeping static baseline data, live GitHub sync, and CMS updates synchronized without stale content.',
          solution: 'Centralized authoritative data models and added automated test checks covering portfolio consistency.'
        }
      ],
      futureImprovements: [
        'Continue keeping project screenshots and CV releases synchronized as new builds ship'
      ]
    },
    previewSnippets: [
      {
        id: 'portfolio-model',
        title: 'Authoritative Portfolio Stats Helper',
        subtitle: 'Single-source derived metrics keeping UI counts accurate',
        type: 'code_snippet',
        badge: 'Domain Model',
        codeLanguage: 'TypeScript',
        codeSnippet: `export function getDerivedPortfolioStats(overrides?: {
  projectsCount?: number;
  githubReposCount?: number;
  experiencesCount?: number;
  certificationsCount?: number;
}) {
  return [
    { label: 'Featured Case Studies', value: String(overrides?.projectsCount ?? 8) },
    { label: 'Public GitHub Repos', value: String(overrides?.githubReposCount ?? 10) },
    { label: 'Internships & Roles', value: String(overrides?.experiencesCount ?? 5) },
    { label: 'Listed Certifications', value: String(overrides?.certificationsCount ?? 10) },
  ];
}`
      },
      {
        id: 'portfolio-architecture',
        title: 'Portfolio Architecture Flow',
        subtitle: 'Synchronized personal site and live CV delivery',
        type: 'architecture_diagram',
        badge: 'Architecture',
        codeLanguage: 'Layer Map',
        codeSnippet: `[ Authoritative Portfolio Data & CV PDF ]
                   │
                   ▼
[ Interactive Sections, Search & Case Studies ]
                   │
                   ▼
[ Responsive Desktop & Mobile Web Delivery ]`
      }
    ]
  }
];

export const JOURNEY_MILESTONES: JourneyMilestone[] = [
  {
    year: '2021–2022',
    title: 'Matriculation (Class X)',
    organization: 'Central Board of Secondary Education',
    category: 'Education',
    description: 'Completed Class X under CBSE with 73%.',
    badges: ['CBSE', '73%']
  },
  {
    year: '2023–2024',
    title: 'Intermediate (Class XII)',
    organization: 'Central Board of Secondary Education',
    category: 'Education',
    description: 'Completed Intermediate (Class XII) under Central Board of Secondary Education with 70%.',
    badges: ['CBSE', '70%']
  },
  {
    year: '2025–2029',
    title: 'B.Tech in Computer Science & Engineering',
    organization: 'IMS Engineering College, Ghaziabad | AKTU',
    category: 'Education',
    description: 'Pursuing B.Tech CSE (currently in 2nd year, 3rd semester). First-year CGPA: 7.0/10.',
    badges: ['B.Tech CSE', 'AKTU', '2025–2029']
  },
  {
    year: '2026',
    title: 'Hacktoberfest 2026 Hack Day',
    organization: 'New Delhi x South Asian University',
    category: 'Leadership',
    description: 'Participated in Hacktoberfest 2026 Hack Day — New Delhi x South Asian University.',
    badges: ['Hacktoberfest 2026', 'Community']
  },
  {
    year: 'Oct 2026 – Present',
    title: 'Campus Ambassador',
    organization: 'MyGov India',
    category: 'Leadership',
    description: 'Serving as Campus Ambassador for MyGov India.',
    badges: ['Leadership', 'MyGov India']
  },
  {
    year: 'Nov 2026 – Dec 2026',
    title: 'Web Development Intern',
    organization: 'CodSoft & InternNova',
    category: 'Internship',
    description: 'Completed web development internships at CodSoft and InternNova and received Certificates of Completion.',
    badges: ['Completed', 'Web Development']
  },
  {
    year: 'Dec 2026 – Present',
    title: 'Google Student Ambassador 2026',
    organization: 'Google Student Ambassador 2026 · India',
    category: 'Leadership',
    description: 'Google Student Ambassador 2026 (India).',
    badges: ['Leadership', 'India']
  },
  {
    year: 'Dec 2026 – Present',
    title: 'Winter Intern (Web Developer)',
    organization: 'Codec Technologies India',
    category: 'Internship',
    description: '6-month hybrid internship (22 Dec 2026 – 22 Jun 2027), offered through the National Internship Portal.',
    badges: ['Current', 'Hybrid', '6 Months']
  }
];

export const EXPERIENCES: Experience[] = [
  {
    id: 'exp-codec-technologies',
    organization: 'Codec Technologies India',
    role: 'Winter Intern (Web Developer)',
    period: 'Dec 2026 – Present',
    type: 'Internship',
    description: 'Hybrid · 6-month internship: 22 Dec 2026 – 22 Jun 2027; offered through the National Internship Portal. Working on practical web development and assigned project work.',
    responsibilities: [
      'Working on practical web development and assigned project work.',
      '6-month hybrid internship (22 December 2026 – 22 June 2027) offered through the National Internship Portal.'
    ],
    technologies: ['Web Development'],
    verifiedStatus: 'Currently Working'
  },
  {
    id: 'exp-codsoft',
    organization: 'CodSoft',
    role: 'Web Development Intern',
    period: 'Nov 2026 – Dec 2026',
    type: 'Internship',
    description: 'Completed the internship and received a Certificate of Completion; worked with HTML5, CSS3, JavaScript and responsive design.',
    responsibilities: [
      'Completed the web development internship and received a Certificate of Completion.',
      'Worked with HTML5, CSS3, JavaScript, and responsive design.'
    ],
    technologies: ['HTML5', 'CSS3', 'JavaScript', 'Responsive Design'],
    verifiedStatus: 'Completed'
  },
  {
    id: 'exp-internnova',
    organization: 'InternNova',
    role: 'Web Development Intern',
    period: 'Nov 2026 – Dec 2026',
    type: 'Internship',
    description: 'Completed the web development internship and received a Certificate of Completion.',
    responsibilities: [
      'Completed the web development internship and received a Certificate of Completion.'
    ],
    technologies: ['Web Development'],
    verifiedStatus: 'Completed'
  },
  {
    id: 'exp-google-student-ambassador',
    organization: 'Google Student Ambassador 2026',
    role: 'Google Student Ambassador (India)',
    period: 'Dec 2026 – Present',
    type: 'Ambassadorship',
    description: 'Leadership & Position of Responsibility — Google Student Ambassador 2026, India (December 2026 – Present).',
    responsibilities: [
      'Serving as Google Student Ambassador 2026 in India.'
    ],
    technologies: [],
    verifiedStatus: 'Active Role'
  },
  {
    id: 'exp-mygov',
    organization: 'MyGov India',
    role: 'Campus Ambassador',
    period: 'Oct 2026 – Present',
    type: 'Ambassadorship',
    description: 'Leadership & Position of Responsibility — Campus Ambassador at MyGov India (October 2026 – Present).',
    responsibilities: [
      'Serving as Campus Ambassador for MyGov India.'
    ],
    technologies: [],
    verifiedStatus: 'Active Role'
  }
];

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    title: 'Programming Languages',
    skills: [
      { name: 'Python', level: 'Familiar with', description: 'Core programming, scripting, and foundational problem solving' },
      { name: 'JavaScript', level: 'Used in projects', description: 'Modern ES6+, async workflows, and interactive web applications' },
      { name: 'TypeScript', level: 'Used in projects', description: 'Static typing, strict interfaces, and primary language across featured builds' },
      { name: 'HTML5', level: 'Used in projects', description: 'Semantic markup, accessibility, and modern web standards' },
      { name: 'CSS3', level: 'Used in projects', description: 'Flexbox, Grid, animations, and responsive styling' }
    ]
  },
  {
    title: 'Frontend Development',
    skills: [
      { name: 'React', level: 'Used in projects', description: 'Functional components, hooks, and modular UI architecture' },
      { name: 'Tailwind CSS', level: 'Used in projects', description: 'Utility-first styling and responsive design systems' },
      { name: 'Vite', level: 'Used in projects', description: 'Fast development server and optimized production bundling' },
      { name: 'Three.js', level: 'Used in projects', description: 'Interactive 3D visuals, WebGL scenes, and graphing canvases' },
      { name: 'Responsive UI', level: 'Used in projects', description: 'Mobile-first layouts tested across desktop and phone viewports' }
    ]
  },
  {
    title: 'Backend & APIs',
    skills: [
      { name: 'Node.js', level: 'Used in projects', description: 'Server-side JavaScript runtime and asynchronous I/O' },
      { name: 'Express.js', level: 'Used in projects', description: 'RESTful routing, middleware pipelines, and API handlers' },
      { name: 'REST APIs', level: 'Used in projects', description: 'Resource design, status codes, and JSON payloads' }
    ]
  },
  {
    title: 'Databases',
    skills: [
      { name: 'SQLite', level: 'Familiar with', description: 'File-based relational database fundamentals' },
      { name: 'Firebase / Firestore', level: 'Used in projects', description: 'Document storage, authentication, and real-time sync' },
      { name: 'PostgreSQL', level: 'Used in projects', description: 'Relational database modeling used in full-stack marketplace flows' },
      { name: 'MongoDB fundamentals', level: 'Familiar with', description: 'Document modeling and NoSQL fundamentals' }
    ]
  },
  {
    title: 'AI & Visualization',
    skills: [
      { name: 'Google Gemini API', level: 'Used in projects', description: 'AI-enabled application features, analysis, and assistant flows' },
      { name: 'Prompt Engineering', level: 'Demonstrated in verified work', description: 'Structured prompting workflows for reliable AI outputs' },
      { name: 'D3.js', level: 'Used in projects', description: 'Data-driven 2D graphing and interactive visual analytics' }
    ]
  },
  {
    title: 'Tools & Foundations',
    skills: [
      { name: 'Git', level: 'Demonstrated in verified work', description: 'Version control, branching, and history tracking' },
      { name: 'GitHub', level: 'Demonstrated in verified work', description: 'Repository hosting, collaboration, and code portfolios' },
      { name: 'GitHub Actions', level: 'Familiar with', description: 'Automated CI workflows and repository checks' },
      { name: 'VS Code', level: 'Demonstrated in verified work', description: 'Primary development environment and debugging' },
      { name: 'Vercel', level: 'Used in projects', description: 'Web application hosting and preview deployments' },
      { name: 'Google AI Studio', level: 'Used in projects', description: 'AI prototyping and web app hosting' },
      { name: 'Cloud computing fundamentals', level: 'Familiar with', description: 'Cloud service models, hosting, and deployment basics' },
      { name: 'Cybersecurity fundamentals', level: 'Familiar with', description: 'Authentication principles and secure web fundamentals' }
    ]
  },
  {
    title: 'Currently Learning',
    skills: [
      { name: 'C++', level: 'Currently learning', description: 'Core language syntax and competitive programming practice' },
      { name: 'Data Structures & Algorithms', level: 'Currently learning', description: 'Practising DSA on LeetCode (shubhambansal58)' },
      { name: 'SQL', level: 'Currently learning', description: 'Relational querying, joins, and schema design' },
      { name: 'NumPy', level: 'Currently learning', description: 'Numerical arrays and foundational Python computing' },
      { name: 'pandas', level: 'Currently learning', description: 'Tabular data manipulation and analysis basics' }
    ]
  }
];

export const CERTIFICATIONS: Certification[] = [
  {
    id: 'cert-google-prompting',
    title: 'Google Prompting Essentials Specialization',
    issuer: 'Google / Coursera',
    description: 'Specialization focused on structured prompting workflows and practical generative AI communication.',
    skillsGained: ['Prompt Engineering', 'Generative AI', 'Structured Workflows']
  },
  {
    id: 'cert-mongodb-agents',
    title: 'Building an App with Code Agents & MongoDB',
    issuer: 'MongoDB',
    description: 'Program covering app development workflows combining code agents with MongoDB.',
    skillsGained: ['MongoDB', 'Code Agents', 'App Development']
  },
  {
    id: 'cert-ibm-ai',
    title: 'Getting Started with AI',
    issuer: 'IBM SkillsBuild',
    verificationUrl: 'https://www.credly.com/badges/08a80293-7df7-4d1d-b095-a1b0a3d46e3a',
    badgeUrl: 'https://www.credly.com/badges/08a80293-7df7-4d1d-b095-a1b0a3d46e3a',
    description: 'IBM SkillsBuild credential covering core AI concepts, machine learning basics, NLP, and AI ethics.',
    skillsGained: ['Artificial Intelligence', 'Machine Learning Basics', 'NLP', 'AI Ethics']
  },
  {
    id: 'cert-be10x-ai',
    title: 'AI Tools & Claude Workshop',
    issuer: 'be10x',
    description: 'Workshop focused on AI productivity tools and Claude prompting strategies.',
    skillsGained: ['Claude Prompting', 'AI Tools', 'Workflow Automation']
  },
  {
    id: 'cert-cisco-ccna',
    title: 'Cisco Certified Network Associate (CCNA) - Networking',
    issuer: 'Cisco',
    description: 'Networking fundamentals program listed from Cisco.',
    skillsGained: ['Networking Fundamentals', 'Routing & Switching Basics']
  },
  {
    id: 'cert-infosys-oop-python',
    title: 'OOP Using Python',
    issuer: 'Infosys',
    description: 'Course covering object-oriented programming concepts using Python.',
    skillsGained: ['Python', 'Object-Oriented Programming']
  },
  {
    id: 'cert-infosys-python-fundamentals',
    title: 'Programming Fundamentals Using Python',
    issuer: 'Infosys',
    description: 'Foundational programming concepts and problem solving in Python.',
    skillsGained: ['Python', 'Programming Fundamentals']
  },
  {
    id: 'cert-unstop-cloud',
    title: 'Cloud Computing with AI',
    issuer: 'Unstop',
    description: 'Program covering cloud computing fundamentals and AI service integration.',
    skillsGained: ['Cloud Computing', 'AI on Cloud']
  },
  {
    id: 'cert-unstop-cybersecurity',
    title: 'Cybersecurity Mastery',
    issuer: 'Unstop',
    description: 'Program covering cybersecurity fundamentals, web safety, and secure practices.',
    skillsGained: ['Cybersecurity Fundamentals', 'Web Security']
  },
  {
    id: 'cert-google-skills',
    title: 'Google for Education Certifications',
    issuer: 'Google',
    verificationUrl: 'https://www.skills.google/public_profiles/ce4bcd61-6585-4179-bb76-dc4781eb64fc',
    description: 'Google for Education certifications and public Google Skills profile achievements.',
    skillsGained: ['Google Workspace & Tools', 'Digital Literacy', 'Cloud Basics']
  }
];

export const EDUCATION: EducationItem[] = [
  {
    degree: 'B.Tech – Computer Science & Engineering',
    institution: 'IMS Engineering College, Ghaziabad',
    affiliation: 'AKTU',
    period: '2025–2029',
    status: 'Currently in 2nd year, 3rd semester',
    score: '7.0 / 10*',
    highlights: [
      '*First-year CGPA (7.0/10); currently in 2nd year, 3rd semester.',
      'Focusing on full-stack web development, applied AI, and core computer science fundamentals.'
    ]
  },
  {
    degree: 'Intermediate (Class XII)',
    institution: 'Central Board of Secondary Education',
    period: '2023–2024',
    status: 'Completed',
    score: '70%',
    highlights: [
      'Completed Intermediate (Class XII) under Central Board of Secondary Education.'
    ]
  },
  {
    degree: 'Matriculation (Class X)',
    institution: 'Central Board of Secondary Education',
    period: '2021–2022',
    status: 'Completed',
    score: '73%',
    highlights: [
      'Completed secondary education under Central Board of Secondary Education.'
    ]
  }
];

export const VERIFIED_PUBLIC_GITHUB_REPO_BASELINE = 10;

export function getDerivedPortfolioStats(overrides?: {
  projectsCount?: number;
  githubReposCount?: number;
  experiencesCount?: number;
  certificationsCount?: number;
}): { label: string; value: string }[] {
  return [
    { label: 'Featured Case Studies', value: String(overrides?.projectsCount ?? PROJECTS.length) },
    { label: 'Public GitHub Repos', value: String(overrides?.githubReposCount ?? VERIFIED_PUBLIC_GITHUB_REPO_BASELINE) },
    { label: 'Internships & Roles', value: String(overrides?.experiencesCount ?? EXPERIENCES.length) },
    { label: 'Listed Certifications', value: String(overrides?.certificationsCount ?? CERTIFICATIONS.length) },
  ];
}
