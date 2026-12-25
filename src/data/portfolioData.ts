import { Project, Experience, Certification, SkillCategory, EducationItem, JourneyMilestone } from '../types/portfolio';

export const PERSONAL_INFO = {
  name: 'Shubham Bansal',
  tagline: 'Build. Innovate. Engineer the Future.',
  role: 'Aspiring Full Stack Developer & AI Enthusiast',
  bio: 'I build modern web applications, explore AI-powered technologies, and transform ideas into practical digital experiences. Currently pursuing Computer Science Engineering and continuously improving my development and problem-solving skills.',
  aboutDetailed: [
    'I am a second-year Computer Science Engineering student at IMS Engineering College, deeply passionate about Full Stack Development, software engineering, and Artificial Intelligence.',
    'I enjoy building practical projects, learning modern technologies, and understanding how frontend and backend systems work together in seamless unison.',
    'I am continuously developing my programming, problem-solving, and technical skills to prepare for professional software development opportunities.'
  ],
  location: 'Ghaziabad, Uttar Pradesh, India',
  email: 'bansalshubham182@gmail.com',
  github: 'https://github.com/SHUBHAMBANSAL58',
  linkedin: 'https://www.linkedin.com/in/shubham-bansal-600099424',
  googleSkills: 'https://www.skills.google/public_profiles/ce4bcd61-6585-4179-bb76-dc4781eb64fc',
  heroImage: '/assets/aistudio/293931133_96f63d69.jpg',
  stats: [
    { label: 'Featured Case Studies', value: '8' },
    { label: 'Public GitHub Repos', value: '10' },
    { label: 'Internships & Roles', value: '4' },
    { label: 'Listed Certifications', value: '5' }
  ]
};

export const PROJECTS: Project[] = [
  {
    id: 'skillsync-ai',
    title: 'SkillSync AI',
    tagline: 'AI-Powered Career & Skill Development Intelligence Platform',
    description: 'An AI-focused career and skill development platform designed to help users explore career opportunities, analyze personal skill readiness, and chart structured learning paths with intelligent recommendations.',
    image: '/assets/images/project_skillsync_ai_1793725440448.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/SKILLSYNC-AI',
    liveUrl: 'https://skillsync-ai-eight-beta.vercel.app',
    technologies: ['React 19', 'TypeScript', 'Gemini API', 'Firebase', 'Recharts', 'Three.js', 'Node.js', 'Express.js', 'Tailwind CSS', 'REST API'],
    primaryTechnologies: ['TypeScript', 'React', 'Firebase'],
    category: 'AI & Web',
    projectTypes: ['AI/ML', 'Web'],
    dateCompleted: 'Feb 2026',
    timeline: 'Jan 2026 – Feb 2026',
    features: [
      'Interactive AI career roadmap with step-by-step milestone progression',
      'Intelligent skill gap analysis mapping user proficiencies against industry benchmarks',
      'Dynamic learning recommendations powered by modern AI evaluation workflows',
      'Modern dark dashboard UI with responsive graph visualizations'
    ],
    highlights: ['AI Roadmap Generator', 'Skill Gap Analyzer', 'Intelligent Recommendations'],
    caseStudy: {
      overview: 'SkillSync AI is an intelligent career acceleration platform bridging the divide between academic curricula and actual tech hiring benchmarks.',
      problem: 'Students and self-taught developers often struggle to identify exact skill gaps and build relevant portfolio artifacts aligned with real market roles.',
      role: 'Full Stack Developer & System Designer — Designed user flow, REST API endpoints, AI matching schemas, and responsive UI components.',
      architecture: [
        { layer: 'Presentation Layer', component: 'React 19 + Tailwind CSS', description: 'Interactive roadmap canvas, responsive dashboards, and stateful skill nodes' },
        { layer: 'API Gateway & Controllers', component: 'Node.js + Express.js', description: 'RESTful route handlers, data validation middleware, and auth session tokens' },
        { layer: 'AI Intelligence Engine', component: 'Intelligent Career Evaluator', description: 'Processes user skill vectors and computes gap scores against target role profiles' },
        { layer: 'Persistence Layer', component: 'Structured Data Storage', description: 'User career states, roadmaps, milestone completions, and learning resources' }
      ],
      challenges: [
        {
          challenge: 'Visualizing non-linear career roadmaps without rendering performance bottlenecks.',
          solution: 'Implemented modular node component memoization and lightweight CSS graph layouts rather than heavy external canvas libraries.'
        },
        {
          challenge: 'Normalizing diverse tech roles and varying skill terminology.',
          solution: 'Created a canonical skill taxonomy mapping synonyms (e.g., "React", "ReactJS", "React.js") to unified evaluation buckets.'
        }
      ],
      futureImprovements: [
        'Automated GitHub commit parsing to dynamically score developer language proficiencies',
        'Interactive AI mock interview simulator with tailored feedback loops',
        'Exportable career readiness dossiers for recruiters'
      ]
    },
    stackMetrics: {
      stackDistribution: [
        { label: 'Frontend UI', percentage: 45, color: 'bg-indigo-500', detail: 'React 19, Tailwind CSS, Dynamic Roadmap Canvas' },
        { label: 'AI Engine', percentage: 30, color: 'bg-purple-500', detail: 'Career Vector & Gap Evaluation Engine' },
        { label: 'API Gateway', percentage: 15, color: 'bg-cyan-500', detail: 'Express.js Route Handlers & Auth Middleware' },
        { label: 'Data Store', percentage: 10, color: 'bg-emerald-500', detail: 'User Profiles, Taxonomy & Milestones' }
      ],
      architecturePattern: 'Client-Centric SPA + AI Intelligence Service',
      apiSurface: 'Career Roadmap & Skill Gap Flows',
      bundleOrFootprint: 'TypeScript · GitHub (1 Star)',
      runtimeTier: 'AI-Augmented'
    },
    previewSnippets: [
      {
        id: 'overview-shot',
        title: 'Full Interface Overview',
        subtitle: 'Responsive AI Career Dashboard with Dark Mode',
        type: 'ui_screenshot',
        badge: 'UI View',
        image: '/assets/images/project_skillsync_ai_1793725440448.jpg'
      },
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
        title: 'Decoupled Client & AI Service',
        subtitle: 'React 19 SPA + Express REST Gateway Architecture',
        type: 'architecture_diagram',
        badge: 'Architecture',
        codeLanguage: 'Layer Map',
        codeSnippet: `[ Client: React 19 + Tailwind CSS ]
            │ (REST JSON via Fetch)
            ▼
[ Gateway: Express.js Controller & Session Auth ]
            │ (Taxonomy & Role Vectors)
            ▼
[ Engine: Skill Evaluation & Milestone Graph ]
            │ (Persistent State)
            ▼
[ Storage: Structured Career Path Store ]`
      }
    ]
  },
  {
    id: 'project-management-tool',
    title: 'Project Management Tool',
    tagline: 'Collaborative Agile Task & Sprint Orchestration Platform',
    description: 'A full-stack project management web application developed during my CodeAlpha internship, empowering development teams to organize tasks, assign priorities, manage deadlines, and track sprint progression.',
    image: '/assets/images/project_management_tool_1793725440680.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58',
    technologies: ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'REST APIs'],
    primaryTechnologies: ['React', 'Node.js', 'MongoDB'],
    category: 'Full Stack',
    projectTypes: ['Tools', 'Web'],
    dateCompleted: 'Nov 2025',
    timeline: 'Oct 2025 – Nov 2025',
    features: [
      'Interactive Kanban board with real-time status columns (Backlog, To Do, In Progress, Done)',
      'Granular task priority flags (High, Medium, Low) and deadline tracking',
      'Milestone burndown visualization and sprint completion analytics',
      'MongoDB schema modeling with secure RESTful backend endpoints'
    ],
    highlights: ['Kanban Task Board', 'Sprint Timeline Tracking', 'MongoDB CRUD API'],
    caseStudy: {
      overview: 'An agile task orchestration platform engineered to give engineering teams friction-free task management and milestone visibility.',
      problem: 'Conventional enterprise tools often suffer from bloated configuration overhead, steep learning curves, and sluggish response times.',
      role: 'Full Stack Development Intern at CodeAlpha — Designed database schemas, built CRUD endpoints, and implemented the dynamic React Kanban UI.',
      architecture: [
        { layer: 'Client Interface', component: 'React SPA + Modern CSS', description: 'Kanban columns, task creation modals, priority filters, and milestone progress rings' },
        { layer: 'Backend Service', component: 'Node.js + Express REST API', description: 'Routes for task lifecycle transitions, sprint grouping, and priority filters' },
        { layer: 'Database Layer', component: 'MongoDB + Mongoose ODM', description: 'Normalized schemas for Projects, Sprints, Tasks, and Activity logs' }
      ],
      challenges: [
        {
          challenge: 'Preventing state desynchronization when rapidly dragging or updating task statuses.',
          solution: 'Applied optimistic UI state updates with rollback error handlers if server requests fail.'
        },
        {
          challenge: 'Efficient sprint milestone progress calculations across nested subtasks.',
          solution: 'Designed lean MongoDB aggregation pipelines to compute completion ratios server-side.'
        }
      ],
      futureImprovements: [
        'WebSocket real-time multi-client collaboration sync',
        'Time tracking stopwatch with exportable sprint velocity timesheets'
      ]
    },
    stackMetrics: {
      stackDistribution: [
        { label: 'Client UI', percentage: 40, color: 'bg-indigo-500', detail: 'React Kanban Board, Sprint View, State Modals' },
        { label: 'REST API', percentage: 35, color: 'bg-cyan-500', detail: 'Express CRUD Handlers, Filter Pipeline, Task Auth' },
        { label: 'MongoDB', percentage: 25, color: 'bg-emerald-500', detail: 'Mongoose Schemas for Sprints, Tasks, Activity' }
      ],
      architecturePattern: 'MERN Layered Monolith',
      apiSurface: 'Kanban, Sprint & Task CRUD Flows',
      runtimeTier: 'Balanced Full-Stack'
    },
    previewSnippets: [
      {
        id: 'kanban-ui',
        title: 'Agile Kanban Workspace',
        subtitle: 'Interactive Multi-Column Task Board with Priority Flags',
        type: 'ui_screenshot',
        badge: 'UI View',
        image: '/assets/images/project_management_tool_1793725440680.jpg'
      },
      {
        id: 'mongoose-schema',
        title: 'Mongoose Task & Sprint Schema',
        subtitle: 'Relational sprint grouping & status tracking schema',
        type: 'code_snippet',
        badge: 'Mongoose Model',
        codeLanguage: 'JavaScript',
        codeSnippet: `// Project Management Mongoose Model
const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'MEDIUM' },
  status: { type: String, enum: ['BACKLOG', 'TODO', 'IN_PROGRESS', 'DONE'] },
  sprintId: { type: mongoose.Schema.Types.ObjectId, ref: 'Sprint' },
  assignee: { type: String },
  dueDate: { type: Date }
}, { timestamps: true });`
      },
      {
        id: 'workflow-flow',
        title: 'Sprint Lifecycle Pipeline',
        subtitle: 'Optimistic State Transitions & Server Verification',
        type: 'architecture_diagram',
        badge: 'Pipeline',
        codeLanguage: 'State Flow',
        codeSnippet: `[ Backlog ] ──► [ To Do (Sprint Planned) ]
                        │
                        ▼
               [ In Progress (Active) ]
                        │
                        ▼
               [ Done (Verified Review) ]`
      }
    ]
  },
  {
    id: 'simple-ecommerce-store',
    title: 'Simple E-commerce Store',
    tagline: 'Full-Featured Digital Storefront with Authentication & Cart',
    description: 'A responsive full-stack e-commerce web platform created during my CodeAlpha internship, delivering a smooth shopping journey with fast search, category filtering, cart management, and order handling.',
    image: '/assets/images/project_ecommerce_store_1793725441370.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58',
    technologies: ['JavaScript', 'Node.js', 'Express.js', 'SQLite', 'HTML5', 'CSS3'],
    primaryTechnologies: ['Node.js', 'SQLite', 'JavaScript'],
    category: 'E-commerce',
    projectTypes: ['Web'],
    dateCompleted: 'Dec 2025',
    timeline: 'Nov 2025 – Dec 2025',
    features: [
      'Dynamic product catalogue with search and category filtering',
      'Interactive shopping cart drawer with quantity adjustments and checkout total calculations',
      'User authentication and session state management',
      'Lightweight SQLite database persistence for products, users, and orders'
    ],
    highlights: ['Product Browsing & Filter', 'Cart Drawer & Checkout', 'SQLite Database'],
    caseStudy: {
      overview: 'A high-performance modern tech gear storefront engineered to demonstrate clean full-stack fundamentals without heavy third-party framework overhead.',
      problem: 'Building a reliable shopping cart, inventory sync, and auth workflow with zero bloat and lightweight embedded storage.',
      role: 'Full Stack Development Intern at CodeAlpha — Implemented frontend client logic, cart persistence, Express routing, and SQLite tables.',
      architecture: [
        { layer: 'Frontend Storefront', component: 'Vanilla ES6+ JavaScript + HTML5/CSS3', description: 'Product grid, live category filtering, interactive modal drawer, quantity stepper' },
        { layer: 'Server Controllers', component: 'Express.js Application Server', description: 'API endpoints for products, authentication, cart checkout, and inventory validation' },
        { layer: 'Embedded Database', component: 'SQLite Relational Database', description: 'Zero-config embedded relational database storing products, users, and order records' }
      ],
      challenges: [
        {
          challenge: 'Maintaining consistent cart state across browser refreshes and page navigations.',
          solution: 'Synchronized local storage with server session verification to prevent cart data loss.'
        },
        {
          challenge: 'Preventing duplicate order submissions during checkout.',
          solution: 'Implemented client-side submission locks alongside server idempotent transaction checks.'
        }
      ],
      futureImprovements: [
        'Stripe Checkout / Razorpay live payment gateway integration',
        'PDF invoice generation and automated email order receipt dispatch'
      ]
    },
    stackMetrics: {
      stackDistribution: [
        { label: 'Vanilla Client', percentage: 35, color: 'bg-indigo-500', detail: 'Zero-Dependency ES6+ DOM & Cart Drawer' },
        { label: 'Express Router', percentage: 35, color: 'bg-cyan-500', detail: 'Auth Session Tokens & Inventory Controllers' },
        { label: 'SQLite DB', percentage: 30, color: 'bg-emerald-500', detail: 'Embedded ACID Transactions & Relational Tables' }
      ],
      architecturePattern: 'Zero-Overhead Micro-Fullstack',
      apiSurface: 'Catalog, Cart & Order Flows',
      runtimeTier: 'Lightweight'
    },
    previewSnippets: [
      {
        id: 'ecommerce-ui',
        title: 'Modern Gear Storefront UI',
        subtitle: 'Dynamic catalogue with real-time category filters and cart drawer',
        type: 'ui_screenshot',
        badge: 'UI View',
        image: '/assets/images/project_ecommerce_store_1793725441370.jpg'
      },
      {
        id: 'cart-controller',
        title: 'Express Cart & Session Controller',
        subtitle: 'Idempotent order calculations and SQLite inventory verification',
        type: 'code_snippet',
        badge: 'Cart Controller',
        codeLanguage: 'JavaScript',
        codeSnippet: `// Cart Checkout & Order Processing
app.post('/api/checkout', (req, res) => {
  const { cartItems, userId } = req.body;
  const db = new sqlite3.Database('./store.db');
  
  db.serialize(() => {
    let grandTotal = 0;
    cartItems.forEach(item => {
      grandTotal += item.price * item.quantity;
    });
    // Atomic order insertion with SQLite
    db.run(\`INSERT INTO orders (userId, total, status) VALUES (?, ?, 'CONFIRMED')\`,
      [userId, grandTotal], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, orderId: this.lastID, total: grandTotal });
      }
    );
  });
});`
      },
      {
        id: 'ecommerce-architecture',
        title: 'Micro-Fullstack Flow',
        subtitle: 'Client DOM to SQLite embedded transaction pipeline',
        type: 'architecture_diagram',
        badge: 'Data Pipeline',
        codeLanguage: 'Store Flow',
        codeSnippet: `[ Browser Client (Vanilla JS) ] ──► [ Express Router ]
              │                               │
              ▼                               ▼
    [ Cart LocalStorage ]          [ SQLite DB (store.db) ]
              │                               │
              └─────────► Order Confirmed ◄───┘`
      }
    ]
  },
  {
    id: 'hrms-system',
    title: 'Human Resource Management System',
    tagline: 'Enterprise Employee Directory, Attendance & Hierarchy System',
    description: 'A collaborative enterprise system built as Co-Leader of a five-member engineering team. Designed to streamline staff records, automate attendance tracking, and provide clear departmental visibility.',
    image: '/assets/images/project_hrms_system_1793725442160.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58',
    technologies: ['Node.js', 'Express.js', 'React.js', 'MongoDB / SQL', 'REST APIs'],
    primaryTechnologies: ['React', 'Node.js', 'MongoDB / SQL'],
    category: 'Team Project',
    projectTypes: ['Tools', 'Web'],
    dateCompleted: 'Jan 2026',
    timeline: 'Dec 2025 – Jan 2026',
    features: [
      'Comprehensive employee directory with role and department grouping',
      'Attendance logging and monthly presence analytics dashboard',
      'Organizational hierarchy tree showing reporting structures',
      'Role-based permissions for management, HR personnel, and employees'
    ],
    highlights: ['5-Member Team Co-Leader', 'Attendance Analytics', 'Department Hierarchy'],
    caseStudy: {
      overview: 'An enterprise employee lifecycle and attendance management system designed for fast operations and transparent organizational structure.',
      problem: 'Manual employee record-keeping leads to payroll discrepancies, fragmented attendance sheets, and unclear reporting lines.',
      role: 'Engineering Co-Leader (5-Member Team) — Spearheaded Git collaboration workflow, backend architecture, and core attendance module implementation.',
      architecture: [
        { layer: 'Client Dashboard', component: 'React.js + Analytical Charts', description: 'Employee directories, department cards, presence doughnut charts, hierarchy tree' },
        { layer: 'Backend Gateway', component: 'Express.js + RBAC Middleware', description: 'Role-based access control protecting employee PII and managerial approvals' },
        { layer: 'Data Storage', component: 'Relational & NoSQL Database', description: 'Employee profiles, time logs, department nodes, leave requests' }
      ],
      challenges: [
        {
          challenge: 'Managing git branching, PR reviews, and merging across 5 team members without collisions.',
          solution: 'Instituted a strict feature-branch workflow with required peer reviews before staging merges.'
        },
        {
          challenge: 'Rendering flexible tree structures for multi-tiered organizational hierarchies.',
          solution: 'Developed a recursive tree component with expandable department nodes and managerial links.'
        }
      ],
      futureImprovements: [
        'Biometric machine hardware API integration for automated check-in logging',
        'Automated payroll salary slips generation with tax deductions'
      ]
    },
    stackMetrics: {
      stackDistribution: [
        { label: 'Admin React UI', percentage: 35, color: 'bg-indigo-500', detail: 'Hierarchy Tree, Presence Visualizers, Modals' },
        { label: 'RBAC Gateway', percentage: 35, color: 'bg-cyan-500', detail: 'JWT Role Middleware, Auth Guard, Audit Log' },
        { label: 'Data Layer', percentage: 30, color: 'bg-emerald-500', detail: 'Staff Records, Monthly Timecard Schemas' }
      ],
      architecturePattern: '3-Tier Enterprise RBAC System',
      apiSurface: 'Directory, Attendance & Role Flows',
      runtimeTier: 'Enterprise Scalable'
    },
    previewSnippets: [
      {
        id: 'hrms-ui',
        title: 'Enterprise Staff Directory & Hierarchy',
        subtitle: 'Departmental grouping, attendance analytics, and role visualizer',
        type: 'ui_screenshot',
        badge: 'UI View',
        image: '/assets/images/project_hrms_system_1793725442160.jpg'
      },
      {
        id: 'rbac-middleware',
        title: 'Role-Based Access Control Middleware',
        subtitle: 'Enforces hierarchy clearance across HR, Managers, and Employees',
        type: 'code_snippet',
        badge: 'RBAC Guard',
        codeLanguage: 'TypeScript',
        codeSnippet: `// Middleware: Enterprise RBAC Authorization Guard
export const authorizeRoles = (...allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const userRole = req.user?.role;
    if (!userRole || !allowedRoles.includes(userRole)) {
      return res.status(403).json({
        error: 'Forbidden: Insufficient privileges for this employee resource'
      });
    }
    next();
  };
};`
      },
      {
        id: 'hrms-hierarchy',
        title: 'Departmental Hierarchy Tree Flow',
        subtitle: 'Recursive organizational reporting structure model',
        type: 'architecture_diagram',
        badge: 'Org Structure',
        codeLanguage: 'Tree Flow',
        codeSnippet: `[ Executive Leadership ]
           │
     ┌─────┴──────────────┐
     ▼                    ▼
[ HR Operations ]    [ Engineering Lead ]
     │                    │
     ▼              ┌─────┴──────────────┐
[ Staff Records ]   ▼                    ▼
             [ Frontend Eng ]    [ Backend Eng ]`
      }
    ]
  },
  {
    id: 'aethergrid',
    title: 'AETHERGRID',
    tagline: 'AI-Powered Planetary & Urban Environmental Intelligence Platform',
    description: 'AI-powered planetary and urban environmental intelligence platform combining live weather, air quality, 3D Earth visualization, explainable risk analytics, ML modeling, and grounded AI decision support.',
    image: '/assets/images/project_aethergrid.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/AETHERGRID',
    liveUrl: 'https://aethergrid-rouge.vercel.app',
    technologies: ['TypeScript', 'React', '3D Visualization', 'Live Weather API', 'Air Quality Analytics', 'ML Modeling', 'Grounded AI'],
    primaryTechnologies: ['TypeScript', 'React', 'Grounded AI'],
    category: 'AI & Web',
    projectTypes: ['AI/ML', 'Web'],
    dateCompleted: 'Dec 2026',
    timeline: 'Updated Dec 2026',
    features: [
      'Live weather and air quality telemetry surfaces paired with urban environmental views',
      'Interactive 3D Earth visualization for inspecting planetary and regional conditions',
      'Explainable risk analytics and ML modeling views for environmental trend review',
      'Grounded AI decision support translating live signals into actionable summaries'
    ],
    highlights: ['3D Earth Visualization', 'Live Weather & AQI', 'Grounded AI Analytics'],
    caseStudy: {
      overview: 'AETHERGRID brings live weather signals, air quality telemetry, and 3D planetary visualization into a single environmental intelligence interface backed by explainable risk analytics and grounded AI decision support.',
      problem: 'Environmental datasets across weather, air quality, and regional risk are typically fragmented across separate tools, making rapid urban assessment and decision support difficult.',
      role: 'Creator & Full Stack Developer — Built the TypeScript frontend, 3D Earth visualization flow, risk analytics surfaces, and Vercel deployment.',
      architecture: [
        { layer: 'Presentation & 3D Layer', component: 'TypeScript + 3D Earth Visualization', description: 'Interactive globe canvas and environmental intelligence dashboards deployed on Vercel' },
        { layer: 'Telemetry & Environmental Signals', component: 'Live Weather & Air Quality Feeds', description: 'Structured ingestion of live atmospheric and urban air quality indicators' },
        { layer: 'Intelligence & Risk Layer', component: 'Explainable Risk Analytics & ML Modeling', description: 'Structured risk scoring paired with grounded AI decision support outputs' }
      ],
      challenges: [
        {
          challenge: 'Keeping 3D planetary visualization responsive alongside live environmental overlays and risk summaries.',
          solution: 'Separated 3D visual scene rendering from structured telemetry panels so indicators stay legible and interactive.'
        },
        {
          challenge: 'Presenting risk modeling outputs in a form reviewers can interpret quickly.',
          solution: 'Paired ML modeling outputs with explainable risk framing and grounded AI decision support.'
        }
      ],
      futureImprovements: [
        'Expand regional telemetry comparisons and exportable environmental risk snapshots',
        'Add automated historical trend comparisons across tracked urban zones'
      ]
    },
    stackMetrics: {
      stackDistribution: [
        { label: 'Frontend & 3D UI', percentage: 45, color: 'bg-cyan-500', detail: 'TypeScript Interface & 3D Earth Visualization' },
        { label: 'AI & ML Analytics', percentage: 30, color: 'bg-indigo-500', detail: 'Explainable Risk Analytics & Grounded AI Support' },
        { label: 'Live Telemetry', percentage: 25, color: 'bg-emerald-500', detail: 'Live Weather & Air Quality Integration' }
      ],
      architecturePattern: 'Spatial Visualization + Grounded AI Platform',
      apiSurface: 'Live Weather, AQI & AI Workflows',
      bundleOrFootprint: 'TypeScript · GitHub (1 Star)',
      latencyBenchmark: 'Last Pushed: 2026-12-19',
      runtimeTier: 'AI-Augmented'
    },
    previewSnippets: [
      {
        id: 'aethergrid-overview',
        title: 'Planetary Environmental Intelligence View',
        subtitle: '3D Earth visualization paired with weather and air quality telemetry',
        type: 'ui_screenshot',
        badge: 'UI View',
        image: '/assets/images/project_aethergrid.jpg'
      },
      {
        id: 'aethergrid-schema',
        title: 'Environmental Signal Model (Conceptual)',
        subtitle: 'Typed domain schema covering live weather, AQI, and risk output',
        type: 'code_snippet',
        badge: 'Domain Model',
        codeLanguage: 'TypeScript',
        codeSnippet: `// Conceptual environmental telemetry model for AETHERGRID
export interface RegionRiskSnapshot {
  region: string;
  observedAt: string;
  airQualityIndex: number;
  riskSummary: string;
  groundedRecommendations: string[];
}`
      },
      {
        id: 'aethergrid-architecture',
        title: 'Environmental Telemetry & Decision Flow',
        subtitle: 'High-level layer mapping verified from project scope',
        type: 'architecture_diagram',
        badge: 'Architecture',
        codeLanguage: 'Layer Map',
        codeSnippet: `[ Live Weather & Air Quality Signals ]
                  │
                  ▼
[ Explainable Risk Analytics & ML Modeling ]
                  │
       ┌──────────┴──────────┐
       ▼                     ▼
[ 3D Earth Globe ]  [ Grounded AI Support ]`
      }
    ]
  },
  {
    id: 'nexora-v3',
    title: 'NEXORA V3',
    tagline: 'AI-Powered Indian Multi-Vendor E-Commerce Marketplace',
    description: 'An Indian multi-vendor e-commerce marketplace featuring the NOVA AI shopping concierge, customer/seller/admin portals, INR GST invoicing with PDF export, interactive Razorpay checkout simulation, and real-time BlueDart Express GPS order tracking.',
    image: '/assets/images/project_nexora_v3.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/NEXORA-V3-AI-Multi-Vendor-Marketplace',
    liveUrl: 'https://nexora-v3-ai-multi-vendor-marketpla.vercel.app',
    technologies: ['TypeScript', 'React', 'AI Concierge', 'Multi-Vendor Portals', 'INR GST PDF', 'Razorpay Simulation', 'GPS Tracking'],
    primaryTechnologies: ['TypeScript', 'React', 'Multi-Vendor Portals'],
    category: 'E-commerce',
    projectTypes: ['AI/ML', 'Web'],
    dateCompleted: 'Dec 2026',
    timeline: 'Updated Dec 2026',
    features: [
      'Role-separated customer, seller, and admin portals inside one marketplace app',
      'NOVA AI shopping concierge assisting buyers with discovery and selection',
      'INR GST invoicing with downloadable PDF export and interactive Razorpay checkout simulation',
      'Real-time BlueDart Express GPS order tracking experience'
    ],
    highlights: ['NOVA AI Concierge', '3 Role Portals', 'GST PDF & GPS Tracking'],
    caseStudy: {
      overview: 'NEXORA V3 models an end-to-end Indian multi-vendor marketplace connecting buyers, sellers, and platform administrators with localized GST invoicing, checkout simulation, and live-style courier tracking.',
      problem: 'Demo e-commerce projects often stop at a static product grid and skip seller operations, localized tax invoicing, checkout flows, and post-purchase tracking.',
      role: 'Creator & Full Stack Developer — Designed and implemented the TypeScript marketplace portals, AI concierge flow, invoice export, checkout simulation, and Vercel deployment.',
      architecture: [
        { layer: 'Multi-Role Portals', component: 'Customer, Seller & Admin Workspaces', description: 'Tailored navigation and operational views for shoppers, vendors, and platform administrators' },
        { layer: 'Commerce Workflows', component: 'INR GST Invoicing & Razorpay Simulation', description: 'Localized billing calculations with PDF export and interactive checkout flow' },
        { layer: 'Discovery & Fulfillment', component: 'NOVA AI Concierge & BlueDart GPS Tracking', description: 'Guided shopping assistance paired with live-style order transit visibility' }
      ],
      challenges: [
        {
          challenge: 'Unifying customer shopping, seller management, and admin oversight without cluttering a single interface.',
          solution: 'Structured distinct role-focused portal workflows inside one shared marketplace application.'
        },
        {
          challenge: 'Representing India-specific commerce details cleanly in a browser-first demo.',
          solution: 'Built INR GST invoice generation with PDF export alongside an interactive Razorpay checkout simulation and courier tracking view.'
        }
      ],
      futureImprovements: [
        'Connect live merchant sandbox webhooks and persistent multi-vendor order storage',
        'Add vendor fulfillment SLA summaries and comparative payout reports'
      ]
    },
    stackMetrics: {
      stackDistribution: [
        { label: 'Role Portals UI', percentage: 45, color: 'bg-indigo-500', detail: 'Customer, Seller & Admin Marketplace Views' },
        { label: 'Commerce & PDF', percentage: 30, color: 'bg-emerald-500', detail: 'INR GST Invoicing, Razorpay Flow & GPS Tracking' },
        { label: 'AI Concierge', percentage: 25, color: 'bg-cyan-500', detail: 'NOVA Shopping Assistant Workflow' }
      ],
      architecturePattern: 'Multi-Portal Commerce SPA + AI Concierge',
      apiSurface: 'Customer · Seller · Admin Workflows',
      bundleOrFootprint: 'TypeScript · GitHub (1 Star)',
      latencyBenchmark: 'Last Pushed: 2026-12-03',
      runtimeTier: 'Balanced Full-Stack'
    },
    previewSnippets: [
      {
        id: 'nexora-overview',
        title: 'Multi-Vendor Marketplace & Tracking View',
        subtitle: 'Vendor catalog, invoice summaries, and GPS delivery route layout',
        type: 'ui_screenshot',
        badge: 'UI View',
        image: '/assets/images/project_nexora_v3.jpg'
      },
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
  paymentMode: 'razorpay_simulation';
  carrier: 'BlueDart Express';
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
        codeSnippet: `[ NOVA AI Concierge ] ──► [ Customer Portal ]
                                  │
                                  ▼
[ Seller Portal ] ◄── [ Razorpay Simulation ]
        │                         │
        ▼                         ▼
[ INR GST PDF Invoice ]   [ BlueDart GPS Track ]`
      }
    ]
  },
  {
    id: 'tracenest',
    title: 'TRACENEST',
    tagline: 'AI-Powered Product Safety, Recall Intelligence & Inventory Platform',
    description: 'AI-powered Product Safety, Recall Intelligence, and Personal Inventory Management Platform.',
    image: '/assets/images/project_tracenest.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/TRACENEST',
    liveUrl: 'https://tracenest.ai.studio',
    technologies: ['TypeScript', 'React', 'AI Intelligence', 'Recall Monitoring', 'Inventory Management'],
    primaryTechnologies: ['TypeScript', 'React', 'AI Intelligence'],
    category: 'AI & Web',
    projectTypes: ['AI/ML', 'Tools', 'Web'],
    dateCompleted: 'Dec 2026',
    timeline: 'Updated Dec 2026',
    features: [
      'Personal inventory workspace for cataloging owned household or gear products',
      'Product safety overview focused on surfacing recall intelligence signals',
      'AI-assisted safety analysis helping users review tracked items efficiently',
      'Published TypeScript web application hosted on AI Studio'
    ],
    highlights: ['Product Safety Intel', 'Recall Monitoring', 'Personal Inventory Vault'],
    caseStudy: {
      overview: 'TRACENEST combines personal inventory tracking with AI-powered product safety and recall intelligence so owners can keep tabs on the items they rely on.',
      problem: 'Households and buyers rarely cross-check their owned items against product safety notices or recalls once a purchase is completed.',
      role: 'Creator & Full Stack Developer — Built the TypeScript inventory workflows, safety intelligence interface, and live hosted deployment.',
      architecture: [
        { layer: 'Inventory Workspace', component: 'TypeScript Item Catalog UI', description: 'Structured personal inventory management for organizing owned products' },
        { layer: 'Safety Intelligence', component: 'Recall Intelligence Layer', description: 'Surfaces product safety context and recall awareness alongside cataloged items' },
        { layer: 'AI Assistance', component: 'Guided Safety Review', description: 'Helps users evaluate safety notices and prioritize affected inventory entries' }
      ],
      challenges: [
        {
          challenge: 'Balancing structured inventory organization with prominent safety and recall visibility.',
          solution: 'Elevated verification status and recall context directly into the product tracking workflow.'
        },
        {
          challenge: 'Keeping safety insights easy to scan without overwhelming everyday inventory management.',
          solution: 'Grouped safety signals alongside clean item records so action items stand out immediately.'
        }
      ],
      futureImprovements: [
        'Add recurring recall notice reminders and warranty timeline tracking',
        'Support batch export of personal inventory safety records'
      ]
    },
    stackMetrics: {
      stackDistribution: [
        { label: 'Inventory UI', percentage: 40, color: 'bg-emerald-500', detail: 'TypeScript Personal Catalog & Status Views' },
        { label: 'Recall Intelligence', percentage: 35, color: 'bg-cyan-500', detail: 'Product Safety Context & Verification Flow' },
        { label: 'AI Layer', percentage: 25, color: 'bg-indigo-500', detail: 'AI-Assisted Safety Evaluation' }
      ],
      architecturePattern: 'Inventory Vault + AI Safety Intelligence',
      apiSurface: 'Recall & Inventory Workflows',
      bundleOrFootprint: 'TypeScript · GitHub (1 Star)',
      latencyBenchmark: 'Last Pushed: 2026-12-14',
      runtimeTier: 'AI-Augmented'
    },
    previewSnippets: [
      {
        id: 'tracenest-overview',
        title: 'Product Safety & Inventory Interface',
        subtitle: 'Shielded recall monitoring paired with personal item tracking',
        type: 'ui_screenshot',
        badge: 'UI View',
        image: '/assets/images/project_tracenest.jpg'
      },
      {
        id: 'tracenest-schema',
        title: 'Inventory Safety Record (Conceptual)',
        subtitle: 'Typed domain model linking owned items with recall intelligence',
        type: 'code_snippet',
        badge: 'Domain Model',
        codeLanguage: 'TypeScript',
        codeSnippet: `// Conceptual product safety record for TRACENEST
export interface InventorySafetyItem {
  itemId: string;
  productName: string;
  recallStatus: 'clear' | 'review' | 'recalled';
  safetyNotes: string;
}`
      },
      {
        id: 'tracenest-architecture',
        title: 'Inventory to Safety Alert Flow',
        subtitle: 'Verified functional pipeline across catalog and recall intelligence',
        type: 'architecture_diagram',
        badge: 'Architecture',
        codeLanguage: 'Flow Map',
        codeSnippet: `[ Personal Inventory Catalog ]
              │
              ▼
[ Recall Intelligence Check ]
              │
              ▼
[ AI Safety Review & Action Summary ]`
      }
    ]
  },
  {
    id: 'quizverse-nexus',
    title: 'QuizVerse Nexus',
    tagline: 'AI-Powered Quiz, Learning & Live Multiplayer Assessment Ecosystem',
    description: 'AI-powered quiz, learning, and assessment ecosystem with live multiplayer arena, adaptive analytics, and verified certificates.',
    image: '/assets/images/project_quizverse_nexus.jpg',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/QuizVerse-Nexus',
    liveUrl: 'https://quiz-verse-nexus.vercel.app',
    technologies: ['TypeScript', 'React', 'AI Quiz Generation', 'Multiplayer Arena', 'Adaptive Analytics', 'Certificates'],
    primaryTechnologies: ['TypeScript', 'React', 'AI Quiz Generation'],
    category: 'AI & Web',
    projectTypes: ['AI/ML', 'Web'],
    dateCompleted: 'Dec 2026',
    timeline: 'Updated Dec 2026',
    features: [
      'AI-powered quiz creation, learning flows, and structured assessments',
      'Live multiplayer arena designed for competitive real-time quiz sessions',
      'Adaptive analytics tracking learner performance and topic progression',
      'Verified certificate generation upon assessment completion'
    ],
    highlights: ['Live Multiplayer Arena', 'Adaptive Analytics', 'Verified Certificates'],
    caseStudy: {
      overview: 'QuizVerse Nexus unites AI-assisted assessments, competitive live multiplayer quiz rooms, adaptive learner analytics, and verified certificates in one TypeScript web platform.',
      problem: 'Most practice quiz apps treat learning as isolated multiple-choice drills without adaptive analytics, collaborative competition, or shareable completion credentials.',
      role: 'Creator & Full Stack Developer — Built the TypeScript frontend, assessment ecosystem, multiplayer arena experience, analytics views, and Vercel deployment.',
      architecture: [
        { layer: 'Learning & Arena UI', component: 'TypeScript Quiz & Multiplayer Interface', description: 'Supports solo assessments alongside live competitive arena sessions' },
        { layer: 'Adaptive Analytics', component: 'Performance & Progression Tracking', description: 'Surfaces topic mastery patterns and learning feedback across attempts' },
        { layer: 'Credentials Layer', component: 'Verified Certificate Workflows', description: 'Issues shareable completion certificates tied to finished assessments' }
      ],
      challenges: [
        {
          challenge: 'Connecting solo adaptive learning, live multiplayer sessions, and credentialing without fragmenting navigation.',
          solution: 'Organized the platform into focused quiz, arena, analytics, and certificate modules under one unified ecosystem.'
        },
        {
          challenge: 'Making assessment progress meaningful rather than showing only a raw final score.',
          solution: 'Built adaptive analytics surfaces alongside verified certificate milestones.'
        }
      ],
      futureImprovements: [
        'Expand host moderation controls for larger classroom or club competitions',
        'Add downloadable cohort analytics summaries for instructors'
      ]
    },
    stackMetrics: {
      stackDistribution: [
        { label: 'Arena & Quiz UI', percentage: 45, color: 'bg-indigo-500', detail: 'TypeScript Learning Flows & Multiplayer Arena' },
        { label: 'Adaptive Analytics', percentage: 30, color: 'bg-cyan-500', detail: 'Performance & Mastery Feedback Views' },
        { label: 'Certificates & AI', percentage: 25, color: 'bg-emerald-500', detail: 'AI Assessment Tools & Verified Certificates' }
      ],
      architecturePattern: 'Assessment Ecosystem + Multiplayer Arena',
      apiSurface: 'Solo, Arena & Certificate Flows',
      bundleOrFootprint: 'TypeScript · GitHub (1 Star)',
      latencyBenchmark: 'Last Pushed: 2026-12-02',
      runtimeTier: 'AI-Augmented'
    },
    previewSnippets: [
      {
        id: 'quizverse-overview',
        title: 'Multiplayer Arena & Adaptive Analytics View',
        subtitle: 'Interactive quiz progression rings, rankings, and credential highlights',
        type: 'ui_screenshot',
        badge: 'UI View',
        image: '/assets/images/project_quizverse_nexus.jpg'
      },
      {
        id: 'quizverse-schema',
        title: 'Assessment & Certificate Model (Conceptual)',
        subtitle: 'Typed domain model covering arena sessions, analytics, and certificates',
        type: 'code_snippet',
        badge: 'Domain Model',
        codeLanguage: 'TypeScript',
        codeSnippet: `// Conceptual assessment summary for QuizVerse Nexus
export interface AssessmentOutcome {
  sessionId: string;
  mode: 'solo' | 'multiplayer_arena';
  adaptiveTopics: string[];
  certificateIssued: boolean;
}`
      },
      {
        id: 'quizverse-architecture',
        title: 'Assessment, Arena & Certificate Flow',
        subtitle: 'Unified learning ecosystem verified from live repository metadata',
        type: 'architecture_diagram',
        badge: 'Architecture',
        codeLanguage: 'Flow Map',
        codeSnippet: `[ AI Quiz & Learning Module ]
              │
       ┌──────┴──────┐
       ▼             ▼
[ Solo Practice ]  [ Live Multiplayer Arena ]
       │             │
       └──────┬──────┘
              ▼
[ Adaptive Analytics & Verified Certificate ]`
      }
    ]
  }
];

export const JOURNEY_MILESTONES: JourneyMilestone[] = [
  {
    year: '2021',
    title: 'Secondary Education Milestone',
    organization: 'CBSE Board',
    category: 'Education',
    description: 'Achieved 73% in Class X with strong academic performance in Mathematics, Science, and Foundations of Information Technology.',
    badges: ['Academic Excellence', 'Logical Foundations', '73% Score']
  },
  {
    year: '2023',
    title: 'Senior Secondary Graduation (Class XII)',
    organization: 'CBSE Board',
    category: 'Education',
    description: 'Graduated Science stream (70%) with Computer Science and Mathematics, building early algorithmic programming and computational logic.',
    badges: ['Science Stream', 'Computer Science', '70% Score']
  },
  {
    year: '2025',
    title: 'B.Tech in Computer Science Engineering',
    organization: 'IMS Engineering College (AKTU)',
    category: 'Education',
    description: 'Commenced undergraduate engineering studies in CSE (2025–2029). Engaged in active software development, data structures, and tech clubs.',
    badges: ['Undergrad CSE', 'Software Engineering', 'AKTU Affiliated']
  },
  {
    year: 'Mid 2025',
    title: 'Web Development Internship',
    organization: 'CodSoft',
    category: 'Internship',
    description: 'Built responsive client web applications, mastering semantic HTML5, modern CSS3 layouts, cross-browser compatibility, and Git workflows.',
    badges: ['Frontend Dev', 'Responsive UI', 'Git Collaboration']
  },
  {
    year: 'Late 2025',
    title: 'Full Stack Development Internship',
    organization: 'CodeAlpha',
    category: 'Internship',
    description: 'Delivered two major applications: the Agile Project Management Tool (MERN stack) and the Simple E-commerce Store with SQLite.',
    badges: ['Full Stack Dev', 'MERN Stack', 'SQLite & REST APIs']
  },
  {
    year: '2025 – 2026',
    title: 'Full Stack Internship & Campus Leadership',
    organization: 'Thiranex & MyGov India',
    category: 'Leadership',
    description: 'Deepened full-stack engineering at Thiranex while leading campus digital awareness and civic technical challenges as MyGov Campus Ambassador.',
    badges: ['Full Stack Web', 'Campus Ambassador', 'Leadership']
  },
  {
    year: '2026',
    title: 'SkillSync AI Platform & Verified Credentials',
    organization: 'Independent Engineering & Industry Certifications',
    category: 'Project',
    description: 'Architected SkillSync AI platform. Earned verified credentials from IBM SkillsBuild (AI), Google Skills Profile, be10x, and Unstop.',
    badges: ['SkillSync AI', 'IBM Credly Badge', 'Google Skills Profile']
  },
  {
    year: '2026+',
    title: 'Future Ambition: Production Software Engineering',
    organization: 'Career Horizon',
    category: 'Leadership',
    description: 'Actively preparing for software engineering and full-stack internships, focusing on robust distributed architectures and intelligent AI systems.',
    badges: ['Continuous Learning', 'Engineering Impact', 'Internship Ready']
  }
];

export const EXPERIENCES: Experience[] = [
  {
    id: 'exp-codsoft',
    organization: 'CodSoft',
    role: 'Web Development Intern',
    period: 'Verified Internship',
    type: 'Internship',
    description: 'Engineered responsive web applications and modular UI components, focusing on cross-browser compatibility, clean code standards, and modern frontend development best practices.',
    responsibilities: [
      'Developed modern user interfaces using semantic HTML5, CSS3, and modern JavaScript',
      'Implemented responsive design techniques ensuring seamless mobile and desktop experiences',
      'Structured reusable web components and collaborated on version control via Git and GitHub',
      'Refactored client-side code for enhanced speed, accessibility, and clean architecture'
    ],
    technologies: ['HTML5', 'CSS3', 'JavaScript', 'Git', 'Responsive Design'],
    verifiedStatus: 'Verified Internship Certificate'
  },
  {
    id: 'exp-codealpha',
    organization: 'CodeAlpha',
    role: 'Full Stack Development Intern',
    period: 'Verified Internship',
    type: 'Internship',
    description: 'Built end-to-end web applications including full-stack project management systems and e-commerce stores, connecting robust backend APIs with responsive client interfaces.',
    responsibilities: [
      'Engineered the Project Management Tool using React.js, Node.js, Express.js, and MongoDB',
      'Developed the Simple E-commerce Store with authentication, cart handling, and SQLite database',
      'Designed and documented RESTful API endpoints for CRUD operations and data persistence',
      'Implemented client-side state management and error boundary feedback'
    ],
    technologies: ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'SQLite', 'REST APIs'],
    verifiedStatus: 'Verified Internship Certificate'
  },
  {
    id: 'exp-thiranex',
    organization: 'Thiranex',
    role: 'Full Stack Web Development Intern',
    period: 'Verified Internship',
    type: 'Internship',
    description: 'Contributed to full-stack web solutions, backend service endpoints, database integration, and component lifecycle management in an agile learning environment.',
    responsibilities: [
      'Implemented full stack web workflows integrating frontend components with server routes',
      'Participated in code reviews, bug fixes, and feature enhancements',
      'Deepened practical skills in modern asynchronous JavaScript, API testing, and database queries',
      'Applied software design patterns to maintain scalable, clean project structures'
    ],
    technologies: ['Full Stack Web', 'Node.js', 'JavaScript', 'Database Management', 'Git'],
    verifiedStatus: 'Verified Internship Certificate'
  },
  {
    id: 'exp-mygov',
    organization: 'MyGov India',
    role: 'Campus Ambassador',
    period: 'Leadership & Outreach',
    type: 'Ambassadorship',
    description: 'Represented MyGov India initiatives across campus, fostering student engagement in national digital literacy programs, hackathons, and citizen participation challenges.',
    responsibilities: [
      'Conducted outreach and awareness sessions for digital governance and student innovation campaigns',
      'Coordinated participation in technical competitions, quizzes, and policy awareness drives',
      'Facilitated student peer networks and communicated community feedback to regional coordinators',
      'Strengthened campus leadership, public speaking, and community-building capabilities'
    ],
    technologies: ['Campus Leadership', 'Community Outreach', 'Communication', 'Digital Governance'],
    verifiedStatus: 'Official Campus Ambassador'
  }
];

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    title: 'Frontend Development',
    skills: [
      { name: 'HTML5', level: 'Used in projects', description: 'Semantic structure, accessibility, modern standards' },
      { name: 'CSS3', level: 'Used in projects', description: 'Flexbox, Grid, custom animations, responsive layouts' },
      { name: 'JavaScript (ES6+)', level: 'Used in projects', description: 'Modern syntax, async/await, DOM manipulation' },
      { name: 'React.js', level: 'Used in projects', description: 'Functional components, hooks, component architecture' },
      { name: 'Tailwind CSS', level: 'Used in projects', description: 'Utility-first modern styling, responsive layouts' }
    ]
  },
  {
    title: 'Backend Development',
    skills: [
      { name: 'Node.js', level: 'Used in projects', description: 'Server-side runtime, event loop, asynchronous IO' },
      { name: 'Express.js', level: 'Used in projects', description: 'RESTful routing, middleware pipelines, error handling' },
      { name: 'REST APIs', level: 'Used in projects', description: 'Resource architecture, status codes, JSON payload design' }
    ]
  },
  {
    title: 'Databases',
    skills: [
      { name: 'SQLite', level: 'Used in projects', description: 'File-based relational database, local embedded storage' },
      { name: 'MongoDB', level: 'Used in projects', description: 'NoSQL document modeling, Mongoose ODM, collections' },
      { name: 'SQL', level: 'Currently learning', description: 'Relational queries, table joins, schema design' }
    ]
  },
  {
    title: 'Programming & Foundations',
    skills: [
      { name: 'TypeScript', level: 'Used in projects', description: 'Static typing, strict interfaces, primary language across live GitHub repositories' },
      { name: 'Python', level: 'Familiar with', description: 'Core programming, automation scripts, profile tooling' },
      { name: 'Data Structures & Algorithms', level: 'Currently learning', description: 'Arrays, linked lists, sorting, complexity analysis' }
    ]
  },
  {
    title: 'Developer Tools',
    skills: [
      { name: 'Git', level: 'Demonstrated in verified work', description: 'Version control, branching, merge conflict resolution' },
      { name: 'GitHub', level: 'Demonstrated in verified work', description: 'Remote repositories, pull requests, collaboration' },
      { name: 'VS Code', level: 'Demonstrated in verified work', description: 'Modern development environment, extensions, debugging' }
    ]
  },
  {
    title: 'Additional Knowledge',
    skills: [
      { name: 'AI Fundamentals', level: 'Demonstrated in verified work', description: 'Machine learning concepts, prompt engineering, neural basics' },
      { name: 'AI Coding Tools', level: 'Used in projects', description: 'Leveraging AI for rapid prototyping, debugging, and review' },
      { name: 'Cloud Computing Fundamentals', level: 'Familiar with', description: 'Cloud architectures, deployment, storage basics' },
      { name: 'Cybersecurity Fundamentals', level: 'Familiar with', description: 'Security best practices, auth principles, protection' }
    ]
  }
];

export const CERTIFICATIONS: Certification[] = [
  {
    id: 'cert-ibm-ai',
    title: 'Getting Started with Artificial Intelligence',
    issuer: 'IBM SkillsBuild',
    verificationUrl: 'https://www.credly.com/badges/08a80293-7df7-4d1d-b095-a1b0a3d46e3a',
    badgeUrl: 'https://www.credly.com/badges/08a80293-7df7-4d1d-b095-a1b0a3d46e3a',
    description: 'Comprehensive IBM credential covering core AI principles, natural language processing, computer vision, and machine learning foundations.',
    skillsGained: ['Artificial Intelligence', 'Machine Learning Concepts', 'NLP Basics', 'AI Ethics']
  },
  {
    id: 'cert-google-skills',
    title: 'Google for Education / Google Skills Profile',
    issuer: 'Google Skills',
    verificationUrl: 'https://www.skills.google/public_profiles/ce4bcd61-6585-4179-bb76-dc4781eb64fc',
    description: 'Verified public skill achievements in Google technical curricula and modern digital productivity pathways.',
    skillsGained: ['Cloud Literacy', 'Digital Tools', 'Modern Computing', 'Technical Skills']
  },
  {
    id: 'cert-be10x-ai',
    title: 'AI Tools and Claude Workshop',
    issuer: 'be10x',
    description: 'Intensive workshop focused on modern AI tools, Claude prompting strategies, and workflow automation for software developers.',
    skillsGained: ['Claude Prompting', 'AI Workflows', 'Developer Automation', 'Productivity']
  },
  {
    id: 'cert-unstop-cloud',
    title: 'Cloud Computing with AI',
    issuer: 'Unstop',
    description: 'Rigorous assessment in cloud infrastructure models, virtualized systems, and integration of AI services on cloud platforms.',
    skillsGained: ['Cloud Architectures', 'Virtualization', 'AI on Cloud', 'Deployment Basics']
  },
  {
    id: 'cert-unstop-cybersecurity',
    title: 'Cybersecurity Mastery',
    issuer: 'Unstop',
    description: 'Certification assessing network defense mechanisms, web security vulnerabilities, data privacy, and secure coding practices.',
    skillsGained: ['Web Application Security', 'Authentication', 'Threat Mitigation', 'Secure Coding']
  }
];

export const EDUCATION: EducationItem[] = [
  {
    degree: 'B.Tech – Computer Science Engineering',
    institution: 'IMS Engineering College',
    affiliation: 'Dr. A.P.J. Abdul Kalam Technical University (AKTU)',
    period: '2025 – 2029',
    status: 'Currently Pursuing (Second Year)',
    highlights: [
      'Focusing on Full Stack Web Development, Operating Systems, Database Management Systems, and Object-Oriented Programming',
      'Active participant in technical student clubs and collaborative developer teams',
      'Maintaining strong academic rigor alongside self-driven practical project engineering'
    ]
  },
  {
    degree: 'Senior Secondary (Class XII)',
    institution: 'CBSE Board',
    period: 'Completed',
    status: 'Graduated',
    score: '70%',
    highlights: [
      'Science Stream with Computer Science and Mathematics foundations',
      'Developed strong algorithmic analytical thinking and logical problem-solving skills'
    ]
  },
  {
    degree: 'Secondary School (Class X)',
    institution: 'CBSE Board',
    period: 'Completed',
    status: 'Graduated',
    score: '73%',
    highlights: [
      'Core science, mathematics, and English communication excellence',
      'Active involvement in co-curricular science exhibitions and competitions'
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
