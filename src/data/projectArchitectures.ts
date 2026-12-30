import { ProjectArchitecture } from '../types/architecture';

export const PROJECT_ARCHITECTURES: ProjectArchitecture[] = [
  {
    projectId: 'skillsync-ai',
    projectTitle: 'SkillSync AI',
    tagline: 'AI-Powered Career & Skill Development Intelligence Platform',
    category: 'AI & Web',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/SKILLSYNC-AI',
    architecturePattern: 'Decoupled Client-Server with AI Intelligence Engine',
    databaseEngine: 'Structured Document & Benchmark Store',
    communicationStyle: 'RESTful API / JSON Over HTTP',
    tiers: {
      frontend: {
        id: 'tier-frontend',
        name: 'Frontend',
        title: 'Reactive Client Interface & Visual Roadmap Canvas',
        technologies: ['React 19', 'TypeScript', 'Recharts', 'Three.js', 'Tailwind CSS', 'Vite Client'],
        keyComponents: [
          'Interactive Career Roadmap Graph visualizer',
          'Skill Gap Radar & Proficiency comparison widgets',
          'Dynamic step-by-step milestone progression nodes',
          'Responsive dark mode dashboard with stateful filters'
        ],
        description: 'Single Page Application (SPA) designed to render responsive career pathways, score visualizers, and recommendations with minimal paint latency.',
        protocolsOrFormats: ['React Virtual DOM', 'Async Fetch API', 'JSON Serialization'],
        securityOrOptimization: 'Component memoization, lazy loading of visual charts, client-side input sanitization.'
      },
      api: {
        id: 'tier-api',
        name: 'API Gateway',
        title: 'REST API Gateway & Request Dispatcher',
        technologies: ['Express.js Routing', 'CORS Middleware', 'Body-Parser', 'Rate Limiting'],
        keyComponents: [
          'POST /api/evaluate: Career & skill readiness payload handler',
          'GET /api/roadmap/:id: Milestone progression retrieval',
          'GET /api/skills/taxonomy: Canonical skill synonym mapping',
          'Request schema validation & payload sanitization interceptor'
        ],
        description: 'Centralized HTTP entrypoint that enforces input schemas, applies origin policies, and marshals requests to internal services.',
        protocolsOrFormats: ['HTTP/1.1 REST', 'Bearer Auth Tokens', 'JSON Payloads'],
        securityOrOptimization: 'CORS policy enforcement, rate limiting, and strict type assertion before dispatch.'
      },
      backend: {
        id: 'tier-backend',
        name: 'Backend',
        title: 'AI Intelligence & Recommendation Computation Engine',
        technologies: ['Node.js Runtime', 'Evaluation Engine', 'Taxonomy Matcher', 'Async Event Loop'],
        keyComponents: [
          'Skill Vector Matcher: Computes match % against target roles',
          'Skill Gap Gap-Score Matrix Calculator',
          'Milestone Sequencer: Generates topological learning path',
          'Recommendation Dispatcher: Curates learning resources'
        ],
        description: 'Core application logic server evaluating user proficiencies against current tech role requisitions and sequencing learning roadmaps.',
        protocolsOrFormats: ['Node.js Non-Blocking IO', 'Vector Gap Scoring', 'JSON Output'],
        securityOrOptimization: 'Decoupled pure evaluation functions, isolated processing loops, structured error boundaries.'
      },
      database: {
        id: 'tier-database',
        name: 'Database',
        title: 'Career Benchmark & User Profile Persistence Layer',
        technologies: ['Structured Data Store', 'Taxonomy Store', 'Indexed Key-Value Cache'],
        keyComponents: [
          'User Career State & Completed Milestones collection',
          'Industry Role Skill Benchmarks (Frontend, Full Stack, AI, DevOps)',
          'Canonical Skill Taxonomy (Synonyms: ReactJS -> React)',
          'Curated Open Learning Resources repository'
        ],
        description: 'Houses structured industry skill matrices, learning roadmaps, user saved progress states, and curriculum modules.',
        protocolsOrFormats: ['BSON / JSON Documents', 'Indexed Lookups', 'Unique Constraints'],
        securityOrOptimization: 'Indexed role keys for sub-10ms query lookup times and read-only benchmark integrity locks.'
      }
    },
    dataFlowSteps: [
      {
        step: 1,
        source: 'Frontend (React SPA)',
        target: 'API Gateway (Express)',
        action: 'User selects target role (e.g., Full Stack Developer) & enters self-reported skills; frontend dispatches POST /api/evaluate',
        payloadType: 'HTTP POST (JSON: { targetRole, userSkills, experienceLevel })',
        description: 'Client captures user input, validates non-empty payloads, and dispatches an asynchronous REST request.'
      },
      {
        step: 2,
        source: 'API Gateway',
        target: 'Backend (Evaluation Engine)',
        action: 'Middleware validates schema, sanitizes text strings, and forwards payload to the skill matching controller',
        payloadType: 'Internal Controller Dispatch (Validated Payload)',
        description: 'Express routes intercept the request, assert authentication state, and invoke the business evaluation handler.'
      },
      {
        step: 3,
        source: 'Backend Engine',
        target: 'Database Layer',
        action: 'Backend queries database for the canonical skill benchmark and learning syllabus associated with the target role',
        payloadType: 'Indexed Database Query (Role Identifier Key)',
        description: 'Retrieves standard required proficiencies (e.g. React, Node.js, SQL, System Design) for the target role.'
      },
      {
        step: 4,
        source: 'Database Layer',
        target: 'Backend Engine',
        action: 'Returns curated role taxonomy, difficulty weights, and sequential curriculum nodes to the server engine',
        payloadType: 'Structured Document Recordset (JSON/BSON)',
        description: 'The database fulfills the query with normalized competency weights and recommended project benchmarks.'
      },
      {
        step: 5,
        source: 'Backend Engine',
        target: 'API Gateway',
        action: 'Algorithm computes gap vectors, calculates readiness score %, sequences milestone roadmaps, and formats response',
        payloadType: 'Serialized Roadmap Object (JSON)',
        description: 'Assembles the comprehensive analysis report with prioritized missing skills and immediate recommended action items.'
      },
      {
        step: 6,
        source: 'API Gateway',
        target: 'Frontend (React SPA)',
        action: 'Returns HTTP 200 OK with formatted JSON; React client renders dynamic interactive roadmap and progress rings',
        payloadType: 'HTTP 200 Response ({ score, gaps, roadmapNodes })',
        description: 'The browser receives the response and renders interactive milestone cards without reloading the page.'
      }
    ]
  },
  {
    projectId: 'aethergrid',
    projectTitle: 'AETHERGRID',
    tagline: 'AI-Powered Planetary & Urban Environmental Intelligence Platform',
    category: 'AI & Web',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/AETHERGRID',
    architecturePattern: 'Spatial 3D Visualization + Grounded AI Analytics',
    databaseEngine: 'Live Telemetry State & Environmental Feeds',
    communicationStyle: 'HTTPS JSON Feeds & Grounded AI Workflows',
    tiers: {
      frontend: {
        id: 'tier-frontend',
        name: 'Frontend',
        title: '3D Earth Globe & Environmental Intelligence UI',
        technologies: ['TypeScript', 'React', '3D Visualization', 'Vercel Edge'],
        keyComponents: [
          'Interactive 3D Earth globe for inspecting planetary and urban zones',
          'Live weather and air quality telemetry summary cards',
          'Explainable risk analytics breakdown panels',
          'Grounded AI decision support view for rapid environmental review'
        ],
        description: 'Browser-first environmental command interface pairing interactive 3D spatial context with scannable telemetry.',
        protocolsOrFormats: ['React State', 'WebGL / 3D Canvas', 'JSON'],
        securityOrOptimization: 'Decouples 3D visual rendering from structured telemetry panels so metrics remain legible and responsive.'
      },
      api: {
        id: 'tier-api',
        name: 'API Gateway',
        title: 'Weather, Air Quality & AI Request Layer',
        technologies: ['Live Weather API', 'Air Quality Feeds', 'HTTPS Fetch'],
        keyComponents: [
          'Atmospheric weather signal retrieval by region',
          'Urban air quality index (AQI) feed parsing',
          'Grounded AI context assembly for decision support',
          'Graceful fallback handling when external feeds fluctuate'
        ],
        description: 'Coordinates live external environmental signals and passes normalized context to analytics and AI support.',
        protocolsOrFormats: ['HTTPS REST', 'JSON Payloads'],
        securityOrOptimization: 'Sanitizes incoming telemetry values and separates display formatting from raw environmental signals.'
      },
      backend: {
        id: 'tier-backend',
        name: 'Backend',
        title: 'Explainable Risk Analytics & ML Modeling Layer',
        technologies: ['ML Modeling', 'Risk Scoring Logic', 'Grounded AI'],
        keyComponents: [
          'Normalizes weather and air quality indicators for cross-metric review',
          'Explainable risk factor framing accompanying modeled outputs',
          'Grounded AI summary generation tied to observed inputs',
          'Regional snapshot packaging for the presentation layer'
        ],
        description: 'Synthesizes live weather and air quality signals into structured risk explanations and actionable decision support.',
        protocolsOrFormats: ['Typed Domain Objects', 'Structured AI Prompts'],
        securityOrOptimization: 'Grounds decision support explanations in active environmental signals rather than opaque unverified labels.'
      },
      database: {
        id: 'tier-database',
        name: 'Database',
        title: 'Normalized Snapshot & Session Context Store',
        technologies: ['Typed State Store', 'Regional Telemetry Snapshots'],
        keyComponents: [
          'Active region selection and tracked environmental metrics',
          'Latest observed weather and air quality readings',
          'Derived risk assessments and explainability factors',
          'Cached summary state for fast view switching'
        ],
        description: 'Holds normalized regional snapshots so 3D Earth views, charts, and AI decision summaries stay synchronized.',
        protocolsOrFormats: ['JSON Snapshots', 'In-Memory Typed Models'],
        securityOrOptimization: 'Read-safe structured state updates prevent inconsistent risk indicators across panels.'
      }
    },
    dataFlowSteps: [
      {
        step: 1,
        source: 'Frontend (3D Earth UI)',
        target: 'API Gateway',
        action: 'Visitor selects a planetary or urban region to inspect live weather and air quality conditions',
        payloadType: 'Region Query (HTTPS Request)',
        description: 'Captures region selection and initiates live environmental signal retrieval.'
      },
      {
        step: 2,
        source: 'API Gateway',
        target: 'Backend (Risk & ML Layer)',
        action: 'Returns live weather and AQI telemetry normalized into typed environmental records',
        payloadType: 'Normalized Environmental Signals (JSON)',
        description: 'Feeds live observations into risk modeling and explainability routines.'
      },
      {
        step: 3,
        source: 'Backend (Risk & ML Layer)',
        target: 'Database (Snapshot Store)',
        action: 'Stores the derived regional risk snapshot alongside observed weather and AQI inputs',
        payloadType: 'RegionRiskSnapshot Record',
        description: 'Synchronizes the active snapshot across spatial globe overlays and analytics cards.'
      },
      {
        step: 4,
        source: 'Backend (Grounded AI)',
        target: 'API Gateway',
        action: 'Produces grounded AI decision support summarizing observed signals and risk context',
        payloadType: 'Structured Advisory Summary',
        description: 'Pairs ML-assisted insights with plain-language explanations grounded in live data.'
      },
      {
        step: 5,
        source: 'API Gateway',
        target: 'Frontend (3D Earth UI)',
        action: 'Updates the 3D Earth visualization, risk analytics panels, and decision support view together',
        payloadType: 'Synchronized UI Render State',
        description: 'Delivers one cohesive environmental assessment inside the browser.'
      }
    ]
  },
  {
    projectId: 'nexora-v3',
    projectTitle: 'NEXORA V3',
    tagline: 'AI-Powered Indian Multi-Vendor E-Commerce Marketplace',
    category: 'E-commerce',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/NEXORA-V3-AI-Multi-Vendor-Marketplace',
    architecturePattern: 'Multi-Portal Commerce SPA + AI Concierge',
    databaseEngine: 'Structured Marketplace Order & Portal State',
    communicationStyle: 'Portal Workflows, Checkout Simulation & PDF Export',
    tiers: {
      frontend: {
        id: 'tier-frontend',
        name: 'Frontend',
        title: 'Customer, Seller & Admin Marketplace Portals',
        technologies: ['TypeScript', 'React', 'Vercel Deployment'],
        keyComponents: [
          'Customer storefront paired with the NOVA AI shopping concierge',
          'Seller portal for vendor catalog and order management',
          'Admin portal overseeing marketplace operations',
          'Interactive BlueDart Express GPS order tracking interface'
        ],
        description: 'Organizes three distinct role-based workspaces inside a single responsive TypeScript marketplace.',
        protocolsOrFormats: ['Role-Scoped Views', 'SPA Routing', 'JSON'],
        securityOrOptimization: 'Role separation keeps shopper browsing clean while isolating vendor and admin controls.'
      },
      api: {
        id: 'tier-api',
        name: 'API Gateway',
        title: 'Commerce Action & Concierge Coordination Layer',
        technologies: ['TypeScript Handlers', 'Razorpay Simulation', 'AI Concierge'],
        keyComponents: [
          'NOVA AI shopping concierge query routing',
          'Interactive Razorpay checkout simulation flow',
          'Order status progression updates for GPS tracking views',
          'Role context switching across Customer, Seller, and Admin portals'
        ],
        description: 'Validates cart, checkout, and portal operations before persisting order and tracking state.',
        protocolsOrFormats: ['Typed Action Payloads', 'INR Currency Models'],
        securityOrOptimization: 'Clear checkout simulation boundaries ensure safe interactive demos with no real charges.'
      },
      backend: {
        id: 'tier-backend',
        name: 'Backend',
        title: 'INR GST Invoicing, PDF Export & Fulfillment Logic',
        technologies: ['GST Calculation Engine', 'PDF Export', 'Tracking Simulator'],
        keyComponents: [
          'Calculates itemized INR totals and GST tax breakdowns',
          'Generates downloadable PDF tax invoices for orders',
          'Updates simulated BlueDart Express GPS transit stages',
          'Coordinates order visibility across customer and seller portals'
        ],
        description: 'Handles India-specific billing calculations, invoice document generation, and post-purchase tracking.',
        protocolsOrFormats: ['INR Invoice Schema', 'PDF Blob Output'],
        securityOrOptimization: 'Deterministic GST rounding ensures invoice PDFs match checkout summaries consistently.'
      },
      database: {
        id: 'tier-database',
        name: 'Database',
        title: 'Marketplace Catalog, Orders & Tracking Store',
        technologies: ['Typed Marketplace Store', 'Order History Records'],
        keyComponents: [
          'Multi-vendor product catalog entries and pricing in INR',
          'Orders linking buyer, vendor, and GST invoice metadata',
          'Razorpay simulation transaction confirmation records',
          'Order transit checkpoints for live-style GPS tracking'
        ],
        description: 'Keeps product listings, generated invoices, and transit status synchronized across all three portals.',
        protocolsOrFormats: ['Structured JSON Documents', 'Order ID References'],
        securityOrOptimization: 'Consistent order identifiers connect invoice downloads directly to GPS tracking milestones.'
      }
    },
    dataFlowSteps: [
      {
        step: 1,
        source: 'Customer Portal',
        target: 'NOVA AI Concierge',
        action: 'Shopper browses or asks the NOVA AI shopping concierge for product guidance',
        payloadType: 'Shopping Query & Catalog Context',
        description: 'Assists buyers with discovery inside the multi-vendor storefront.'
      },
      {
        step: 2,
        source: 'Customer Portal',
        target: 'Checkout Simulation',
        action: 'Buyer proceeds through the interactive Razorpay checkout simulation in INR',
        payloadType: 'Simulated Payment Request (INR)',
        description: 'Demonstrates realistic Indian checkout steps safely in the browser.'
      },
      {
        step: 3,
        source: 'Backend (GST & PDF)',
        target: 'Database (Order Store)',
        action: 'Calculates GST amounts and persists the confirmed order across buyer and seller views',
        payloadType: 'MarketplaceOrder Record (INR + GST)',
        description: 'Makes the order immediately visible in Customer, Seller, and Admin portals.'
      },
      {
        step: 4,
        source: 'Backend (PDF Export)',
        target: 'Customer Portal',
        action: 'Produces a downloadable INR GST PDF invoice tied to the order ID',
        payloadType: 'Generated PDF Document',
        description: 'Provides itemized billing documentation directly after checkout.'
      },
      {
        step: 5,
        source: 'Tracking Layer',
        target: 'Customer Portal',
        action: 'Streams simulated BlueDart Express GPS order tracking milestones',
        payloadType: 'Transit Checkpoint State',
        description: 'Completes the end-to-end post-purchase tracking experience.'
      }
    ]
  },
  {
    projectId: 'tracenest',
    projectTitle: 'TRACENEST',
    tagline: 'AI-Powered Product Safety, Recall Intelligence & Inventory Platform',
    category: 'AI & Web',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/TRACENEST',
    architecturePattern: 'Inventory Vault + AI Safety Intelligence',
    databaseEngine: 'Personal Inventory & Safety Record Store',
    communicationStyle: 'Typed Inventory Actions & Recall Intelligence Checks',
    tiers: {
      frontend: {
        id: 'tier-frontend',
        name: 'Frontend',
        title: 'Personal Inventory Vault & Safety Alert UI',
        technologies: ['TypeScript', 'React', 'AI Studio Hosted'],
        keyComponents: [
          'Personal inventory catalog for organizing owned products',
          'Prominent product safety and recall status indicators',
          'Guided AI safety review cards highlighting action items',
          'Responsive layout focused on clear verification status'
        ],
        description: 'Surfaces product ownership records alongside safety and recall context so risks stand out quickly.',
        protocolsOrFormats: ['React Components', 'Typed State'],
        securityOrOptimization: 'Clear visual status separation prevents critical recall context from blending into routine entries.'
      },
      api: {
        id: 'tier-api',
        name: 'API Gateway',
        title: 'Safety Check & Inventory Dispatch Layer',
        technologies: ['Typed Action Dispatch', 'Safety Intelligence Queries'],
        keyComponents: [
          'Inventory item creation and update handling',
          'Recall intelligence lookup requests per tracked item',
          'AI safety analysis request orchestration',
          'Input validation for product names and safety metadata'
        ],
        description: 'Coordinates cataloged product entries with recall awareness and AI safety evaluation workflows.',
        protocolsOrFormats: ['Structured Request Objects', 'JSON'],
        securityOrOptimization: 'Validates item metadata before passing product context to safety review routines.'
      },
      backend: {
        id: 'tier-backend',
        name: 'Backend',
        title: 'Recall Intelligence & AI Safety Evaluation Layer',
        technologies: ['Recall Intelligence', 'AI-Assisted Analysis'],
        keyComponents: [
          'Cross-checks tracked inventory items against recall context',
          'Categorizes entries into clear, review, or recalled states',
          'Produces concise AI-assisted safety notes for owners',
          'Prioritizes items needing owner attention first'
        ],
        description: 'Transforms raw catalog entries into actionable product safety and recall guidance.',
        protocolsOrFormats: ['InventorySafetyItem Schema'],
        securityOrOptimization: 'Keeps safety notes concise and traceable back to the specific owned item record.'
      },
      database: {
        id: 'tier-database',
        name: 'Database',
        title: 'Personal Inventory & Recall Status Store',
        technologies: ['Item Records', 'Safety Status Logs'],
        keyComponents: [
          'Owned product records with unique item identifiers',
          'Current recall evaluation status per item',
          'Attached safety notes and review summaries',
          'Structured list state for fast scanning and filtering'
        ],
        description: 'Stores personal inventory records together with their latest product safety and recall status.',
        protocolsOrFormats: ['JSON Item Records'],
        securityOrOptimization: 'Single source of truth ensures inventory cards and safety views always match.'
      }
    },
    dataFlowSteps: [
      {
        step: 1,
        source: 'Frontend (Inventory UI)',
        target: 'API Gateway',
        action: 'Owner adds or selects a product inside the personal inventory workspace',
        payloadType: 'Item Metadata Payload',
        description: 'Captures product details for tracking and safety evaluation.'
      },
      {
        step: 2,
        source: 'API Gateway',
        target: 'Backend (Recall Layer)',
        action: 'Dispatches validated product information into recall intelligence evaluation',
        payloadType: 'Recall Check Request',
        description: 'Initiates safety awareness checking for the cataloged item.'
      },
      {
        step: 3,
        source: 'Backend (AI Layer)',
        target: 'Database (Record Store)',
        action: 'Persists safety status (clear, review, or recalled) with concise AI review notes',
        payloadType: 'InventorySafetyItem Record',
        description: 'Updates the stored inventory record with its safety context.'
      },
      {
        step: 4,
        source: 'Database (Record Store)',
        target: 'Frontend (Inventory UI)',
        action: 'Returns updated catalog list prioritizing items flagged for safety review',
        payloadType: 'Prioritized Inventory List',
        description: 'Highlights any affected products at the top of the owner dashboard.'
      },
      {
        step: 5,
        source: 'Frontend (Inventory UI)',
        target: 'Owner',
        action: 'Displays clear verification status and actionable safety summary per product',
        payloadType: 'Rendered Safety Status Card',
        description: 'Enables fast household safety checks without leaving the vault.'
      }
    ]
  },
  {
    projectId: 'quizverse-nexus',
    projectTitle: 'QuizVerse Nexus',
    tagline: 'AI-Powered Quiz, Learning & Live Multiplayer Assessment Ecosystem',
    category: 'AI & Web',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/QuizVerse-Nexus',
    architecturePattern: 'Assessment Ecosystem + Live Multiplayer Arena',
    databaseEngine: 'Session, Analytics & Certificate Store',
    communicationStyle: 'Solo Practice, Live Arena State & Certificate Output',
    tiers: {
      frontend: {
        id: 'tier-frontend',
        name: 'Frontend',
        title: 'Quiz Workspace, Live Arena & Analytics UI',
        technologies: ['TypeScript', 'React', 'Vercel Deployment'],
        keyComponents: [
          'Solo quiz and guided learning interface',
          'Live multiplayer arena for competitive quiz sessions',
          'Adaptive analytics panels highlighting topic progression',
          'Verified certificate preview and completion view'
        ],
        description: 'Unites solo practice, live multiplayer competition, progress analytics, and credentials in one TypeScript interface.',
        protocolsOrFormats: ['React State', 'Interactive Arena UI', 'JSON'],
        securityOrOptimization: 'Separates arena round views from analytics computation to keep interactions snappy.'
      },
      api: {
        id: 'tier-api',
        name: 'API Gateway',
        title: 'Assessment, Arena & Credential Routing Layer',
        technologies: ['Quiz Workflows', 'Arena Session State', 'Certificate Flow'],
        keyComponents: [
          'Dispatches AI-powered quiz creation and assessment requests',
          'Coordinates active multiplayer arena session state',
          'Feeds completed attempt payloads to adaptive analytics',
          'Triggers verified certificate issuance on completion'
        ],
        description: 'Connects learning modules, live sessions, analytics updates, and credential workflows cleanly.',
        protocolsOrFormats: ['Typed Session Payloads', 'JSON'],
        securityOrOptimization: 'Validates session completion before issuing verified certificate summaries.'
      },
      backend: {
        id: 'tier-backend',
        name: 'Backend',
        title: 'Adaptive Analytics & Certificate Generation Engine',
        technologies: ['AI Quiz Workflows', 'Adaptive Analytics', 'Certificates'],
        keyComponents: [
          'Generates structured quiz and learning assessments',
          'Evaluates learner performance and topic mastery patterns',
          'Tracks competitive rankings inside multiplayer arena sessions',
          'Compiles verified completion certificate records'
        ],
        description: 'Turns individual quiz attempts and live arena sessions into adaptive feedback and shareable certificates.',
        protocolsOrFormats: ['AssessmentOutcome Schema'],
        securityOrOptimization: 'Consistent scoring rules ensure solo and multiplayer analytics remain comparable.'
      },
      database: {
        id: 'tier-database',
        name: 'Database',
        title: 'Quiz Sessions, Performance Metrics & Credentials Store',
        technologies: ['Attempt History', 'Certificate Records'],
        keyComponents: [
          'Session identifiers distinguishing solo vs. multiplayer arena modes',
          'Topic-level accuracy and adaptive progression records',
          'Completed assessment scores and arena standings',
          'Verified certificate issuance records tied to sessions'
        ],
        description: 'Stores learner progress, competitive arena outcomes, and certificate completion metadata.',
        protocolsOrFormats: ['Structured JSON Documents'],
        securityOrOptimization: 'Links every issued certificate back to a recorded completed assessment session.'
      }
    },
    dataFlowSteps: [
      {
        step: 1,
        source: 'Frontend (Quiz UI)',
        target: 'API Gateway',
        action: 'Learner starts an AI-powered solo quiz or joins a live multiplayer arena session',
        payloadType: 'Session Launch Request',
        description: 'Initializes either self-paced practice or competitive room play.'
      },
      {
        step: 2,
        source: 'API Gateway',
        target: 'Backend (Quiz Engine)',
        action: 'Prepares structured questions and evaluates submitted responses during play',
        payloadType: 'Assessment Payload',
        description: 'Scores responses and tracks pacing across solo or arena rounds.'
      },
      {
        step: 3,
        source: 'Backend (Adaptive Analytics)',
        target: 'Database (Metrics Store)',
        action: 'Stores session outcome alongside topic mastery patterns and adaptive feedback',
        payloadType: 'AssessmentOutcome Record',
        description: 'Feeds progression history back into the learner analytics dashboard.'
      },
      {
        step: 4,
        source: 'Backend (Certificates)',
        target: 'Database (Credentials Store)',
        action: 'Issues a verified certificate record linked to the completed assessment',
        payloadType: 'Certificate Record',
        description: 'Confirms milestone completion with shareable credential output.'
      },
      {
        step: 5,
        source: 'Database & Analytics',
        target: 'Frontend (Quiz UI)',
        action: 'Renders adaptive analytics insights, arena standings, and verified certificate view',
        payloadType: 'Synchronized Completion Summary',
        description: 'Closes the loop from quiz practice to verified credential.'
      }
    ]
  },
  {
    projectId: 'quantum-core-x',
    projectTitle: 'QUANTUM CORE X',
    tagline: 'Scientific Computing Workspace',
    category: 'Tools',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/QUANTUM-CORE',
    architecturePattern: 'Client-Side Scientific Workspace with Optional Express AI Backend',
    databaseEngine: 'Firebase',
    communicationStyle: 'RESTful API / JSON Over HTTP',
    tiers: {
      frontend: {
        id: 'tier-frontend',
        name: 'Frontend',
        title: 'React & TypeScript Computing Interface',
        technologies: ['React', 'TypeScript', 'D3.js', 'Three.js'],
        keyComponents: [
          'Scientific calculations, unit conversion, and symbolic math controls',
          '2D graphing canvas powered by D3.js',
          '3D graphing and physics simulation views powered by Three.js'
        ],
        description: 'Interactive computing workspace combining math tooling and visual simulations.',
        protocolsOrFormats: ['React State', 'SVG/WebGL Rendering'],
        securityOrOptimization: 'Modular separation between expression evaluation and visualization rendering.'
      },
      api: {
        id: 'tier-api',
        name: 'API Gateway',
        title: 'Express Service Layer',
        technologies: ['Express', 'JSON REST'],
        keyComponents: [
          'Optional AI assistant endpoint routing',
          'Input validation for assistant queries'
        ],
        description: 'Handles optional server-side requests for the computing workspace.',
        protocolsOrFormats: ['HTTP/1.1 REST', 'JSON'],
        securityOrOptimization: 'Typed request handling and graceful fallback when AI features are disabled.'
      },
      backend: {
        id: 'tier-backend',
        name: 'Backend',
        title: 'Optional AI Assistant & Workspace Handlers',
        technologies: ['Node.js', 'Express'],
        keyComponents: [
          'Processes optional AI assistant requests',
          'Returns structured computation guidance'
        ],
        description: 'Lightweight backend supporting optional assistant capabilities.',
        protocolsOrFormats: ['JSON Responses'],
        securityOrOptimization: 'Keeps core math and graphing responsive without mandatory backend round-trips.'
      },
      database: {
        id: 'tier-database',
        name: 'Database',
        title: 'Firebase Workspace Store',
        technologies: ['Firebase'],
        keyComponents: [
          'Saved expressions and workspace states',
          'User preferences and history'
        ],
        description: 'Persists workspace data when configured.',
        protocolsOrFormats: ['Firestore Documents'],
        securityOrOptimization: 'Scoped document reads and writes.'
      }
    },
    dataFlowSteps: [
      { step: 1, source: 'Frontend (Workspace UI)', target: 'Visualization Engine', action: 'User enters expression, conversion, or simulation parameters', payloadType: 'ComputeRequest', description: 'Captures structured mathematical or physical input.' },
      { step: 2, source: 'Visualization Engine', target: 'Frontend (D3.js / Three.js)', action: 'Renders 2D plots, 3D graphs, or physics simulation frames', payloadType: 'Plot/Scene Data', description: 'Updates visual canvas immediately in browser.' },
      { step: 3, source: 'Frontend', target: 'API Gateway (Express)', action: 'Dispatches optional AI assistant query when requested', payloadType: 'JSON POST', description: 'Only invokes backend when user opts into AI help.' },
      { step: 4, source: 'Backend', target: 'Database (Firebase)', action: 'Saves workspace history and preferences', payloadType: 'Firestore Document', description: 'Persists reusable calculations.' },
      { step: 5, source: 'Database', target: 'Frontend', action: 'Restores saved workspace states cleanly on return', payloadType: 'Synchronized State', description: 'Provides continuity across sessions.' }
    ]
  },
  {
    projectId: 'inkwave-nexus',
    projectTitle: 'INKWAVE Nexus',
    tagline: 'AI Social Publishing Platform',
    category: 'AI & Web',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/INKWAVE-NEXUS',
    architecturePattern: 'Four-Agent Task Orchestration & Dependency Graph Architecture',
    databaseEngine: 'Browser / Workspace State',
    communicationStyle: 'Typed Task Graph Dispatch',
    tiers: {
      frontend: {
        id: 'tier-frontend',
        name: 'Frontend',
        title: 'Social Publishing Studio & Graph Canvas',
        technologies: ['TypeScript', 'Dependency Graph UI'],
        keyComponents: [
          'Social publishing composer and workflow controls',
          'Four-agent task orchestration board',
          'Interactive dependency graph view'
        ],
        description: 'Brings content drafting and multi-agent task coordination into one UI.',
        protocolsOrFormats: ['Typed UI State', 'JSON Graphs'],
        securityOrOptimization: 'Clear state separation between task graph nodes and editor content.'
      },
      api: {
        id: 'tier-api',
        name: 'API Gateway',
        title: 'Workflow Command Dispatcher',
        technologies: ['TypeScript Interfaces', 'Task Queue'],
        keyComponents: [
          'Validates task dependency links',
          'Dispatches updates across the four agent slots'
        ],
        description: 'Coordinates task transitions without circular dependency deadlocks.',
        protocolsOrFormats: ['Typed Command Payloads'],
        securityOrOptimization: 'Deterministic node status validation.'
      },
      backend: {
        id: 'tier-backend',
        name: 'Backend',
        title: 'Four-Agent Orchestration Logic',
        technologies: ['TypeScript Modules', 'Dependency Scheduler'],
        keyComponents: [
          'Tracks queued, running, and completed agent tasks',
          'Evaluates prerequisite completion before advancing dependent nodes'
        ],
        description: 'Drives ordered execution across the four-agent workflow.',
        protocolsOrFormats: ['AgentTaskNode Graph'],
        securityOrOptimization: 'Explicit dependency gating prevents premature step execution.'
      },
      database: {
        id: 'tier-database',
        name: 'Database',
        title: 'Publishing Drafts & Graph State Store',
        technologies: ['Structured JSON State'],
        keyComponents: [
          'Saved campaign task graphs',
          'Content drafts and publishing states'
        ],
        description: 'Maintains synchronized task node statuses and publishing drafts.',
        protocolsOrFormats: ['JSON Documents'],
        securityOrOptimization: 'Normalized node IDs keep graph updates predictable.'
      }
    },
    dataFlowSteps: [
      { step: 1, source: 'Frontend (Studio)', target: 'API Gateway', action: 'Creator defines publishing brief and assigns tasks across 4 agent slots', payloadType: 'Task Graph Definition', description: 'Creates initial orchestration graph.' },
      { step: 2, source: 'API Gateway', target: 'Backend (Scheduler)', action: 'Validates dependencies between task nodes', payloadType: 'Validated DAG', description: 'Ensures prerequisite ordering.' },
      { step: 3, source: 'Backend (Scheduler)', target: 'Database (State Store)', action: 'Records node state transitions (queued, running, done)', payloadType: 'AgentTaskNode Update', description: 'Tracks progress transparently.' },
      { step: 4, source: 'Database', target: 'Frontend (Graph View)', action: 'Updates visual dependency graph links and status indicators', payloadType: 'Graph Snapshot', description: 'Gives creators live clarity on workflow bottlenecks.' },
      { step: 5, source: 'Backend', target: 'Frontend (Studio)', action: 'Surfaces completed drafts ready for publishing review', payloadType: 'Draft Output', description: 'Closes the end-to-end publishing cycle.' }
    ]
  },
  {
    projectId: 'developer-portfolio',
    projectTitle: 'Developer Portfolio',
    tagline: 'Personal Website',
    category: 'Web',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/Shubham-Bansal--Portfolio',
    architecturePattern: 'Component-Based TypeScript SPA with Synchronized Data & Live CV',
    databaseEngine: 'Structured Baseline + Optional CMS',
    communicationStyle: 'Static Assets & REST/Firestore Sync',
    tiers: {
      frontend: {
        id: 'tier-frontend',
        name: 'Frontend',
        title: 'Interactive Portfolio Interface',
        technologies: ['TypeScript', 'Responsive Layouts'],
        keyComponents: [
          'Project cards, dynamic filters, and dedicated case study routes',
          'Experience, education, skills, achievements, and certifications views',
          'Direct View CV and Download CV actions'
        ],
        description: 'Presents verified engineering work and official PDF resume across desktop and mobile.',
        protocolsOrFormats: ['HTML5', 'CSS', 'WebP', 'PDF'],
        securityOrOptimization: 'Lazy-loaded routes, responsive WebP screenshots, and accessible controls.'
      },
      api: {
        id: 'tier-api',
        name: 'API Gateway',
        title: 'Express Server & SEO Route Layer',
        technologies: ['TypeScript Server', 'Route SEO'],
        keyComponents: [
          'Serves sitemap.xml and dynamic per-route metadata',
          'Serves static public assets including Shubham_Bansal_Resume.pdf'
        ],
        description: 'Handles SSR metadata injection, static assets, and API routes.',
        protocolsOrFormats: ['HTTP/HTTPS', 'JSON', 'XML', 'PDF'],
        securityOrOptimization: 'Escaped meta tags and validated external links.'
      },
      backend: {
        id: 'tier-backend',
        name: 'Backend',
        title: 'Portfolio Sync & Validation Utilities',
        technologies: ['TypeScript Services', 'GitHub Sync'],
        keyComponents: [
          'Synchronizes verified public GitHub repository metadata',
          'Enforces permanent suppression guards for removed projects'
        ],
        description: 'Keeps portfolio records consistent across views and sync runs.',
        protocolsOrFormats: ['GitHub REST API', 'JSON'],
        securityOrOptimization: 'Rate-limit safe caching and strict URL sanitization.'
      },
      database: {
        id: 'tier-database',
        name: 'Database',
        title: 'Structured Portfolio Store & Static PDF',
        technologies: ['Baseline TS Store', 'Firestore CMS'],
        keyComponents: [
          'Authoritative project, experience, education, and credential records',
          'Official PDF resume served at /Shubham_Bansal_Resume.pdf'
        ],
        description: 'Single source of truth powering every section of the site.',
        protocolsOrFormats: ['TypeScript Objects', 'Firestore Documents', 'PDF'],
        securityOrOptimization: 'Owner-only Firestore security rules and automated unit tests.'
      }
    },
    dataFlowSteps: [
      { step: 1, source: 'Database (Baseline / CMS)', target: 'Backend (Sync Layer)', action: 'Loads verified profile, projects, skills, experience, and credentials', payloadType: 'PortfolioLiveData', description: 'Establishes consistent initial render state.' },
      { step: 2, source: 'Backend', target: 'API Gateway', action: 'Injects route-specific SEO tags and sitemap entries', payloadType: 'HTML / XML', description: 'Supports clean sharing for case study URLs.' },
      { step: 3, source: 'API Gateway', target: 'Frontend', action: 'Delivers application bundle and static CV PDF', payloadType: 'JS / WebP / PDF', description: 'Renders responsive portfolio immediately.' },
      { step: 4, source: 'Frontend', target: 'User', action: 'Enables filtering, case study reading, View CV, and Download CV', payloadType: 'Interactive UI', description: 'Supports recruiters on desktop and mobile.' },
      { step: 5, source: 'User', target: 'Frontend', action: 'Opens live demos, GitHub repositories, or official resume PDF', payloadType: 'Verified Links', description: 'Every action points to real verified targets.' }
    ]
  }
];
