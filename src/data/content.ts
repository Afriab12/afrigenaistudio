export interface NavItem {
  label: string;
  href: string;
}

export interface PrincipleItem {
  title: string;
  description: string;
  iconName: 'ShieldCheck' | 'Cpu' | 'Eye' | 'Briefcase';
}

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  iconName: 'Code2' | 'Database' | 'BarChart3' | 'Workflow' | 'Layers';
}

export interface ProductItem {
  id: string;
  name: string;
  status: 'Initial Product Focus' | 'Planned Product';
  isPlanned: boolean;
  summary: string;
  capabilities: string[];
  iconName: 'PackageCheck' | 'Building2' | 'Bot';
}

export interface WhyUsItem {
  title: string;
  description: string;
  iconName: 'Target' | 'Layers' | 'Zap' | 'Server' | 'MessageSquare' | 'LifeBuoy';
}

export interface SimulatedShipment {
  id: string;
  route: string;
  client: string;
  status: 'In Transit' | 'Cleared' | 'Scheduled' | 'Delivered';
  eta: string;
  stage: string;
}

export interface ExpertiseCategory {
  id: string;
  title: string;
  subtitle: string;
  iconName: 'Code2' | 'Cpu' | 'Layout' | 'Database' | 'Wrench';
  skills: string[];
}

export interface QualificationItem {
  id: string;
  category: 'Certification' | 'Education' | 'Additional Training';
  title: string;
  institution: string;
  period: string;
  certificateId?: string;
  description: string;
  hasPrivateDocument?: boolean;
}

export const navItems: NavItem[] = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Founder', href: '#founder' },
  { label: 'Services', href: '#services' },
  { label: 'Products', href: '#products' },
  { label: 'Portfolio', href: '#portfolio' },
  { label: 'Expertise', href: '#expertise' },
  { label: 'Certifications', href: '#certifications' },
  { label: 'Contact', href: '#contact' },
];

export const targetIndustries: string[] = [
  'Logistics and freight companies',
  'Property management companies',
  'Real estate businesses',
  'Growing SMEs',
  'Service-based businesses',
];

export const aboutPrinciples: PrincipleItem[] = [
  {
    title: 'Reliability',
    description:
      'We engineer software systems with predictable behavior, clean architecture, and dependable uptime for daily business operations.',
    iconName: 'ShieldCheck',
  },
  {
    title: 'Practical Innovation',
    description:
      'We apply AI and modern automation only where it measurably reduces manual workload, speeds up decisions, or improves accuracy.',
    iconName: 'Cpu',
  },
  {
    title: 'Transparency',
    description:
      'Clear project scoping, honest technical communication, and realistic delivery milestones from initial discovery through handover.',
    iconName: 'Eye',
  },
  {
    title: 'Business-Focused Development',
    description:
      'Every interface, data model, and workflow is designed around real operational bottlenecks rather than unnecessary technical complexity.',
    iconName: 'Briefcase',
  },
];

export const services: ServiceItem[] = [
  {
    id: 'custom-software',
    title: 'Custom Software Development',
    description:
      'Tailored web applications and business platforms built around real operational needs.',
    iconName: 'Code2',
  },
  {
    id: 'business-management',
    title: 'Business Management Systems',
    description:
      'Connected systems that organise business processes, information, and daily operations.',
    iconName: 'Database',
  },
  {
    id: 'operational-dashboards',
    title: 'Operational Dashboards',
    description:
      'Clear, actionable views of business activities, performance, and key information.',
    iconName: 'BarChart3',
  },
  {
    id: 'ai-workflow-automation',
    title: 'AI & Workflow Automation',
    description:
      'Practical AI integrations and automated workflows that reduce repetitive tasks.',
    iconName: 'Workflow',
  },
  {
    id: 'saas-product-development',
    title: 'SaaS Product Development',
    description:
      'Designing and developing scalable software products for specific business industries.',
    iconName: 'Layers',
  },
];

export const products: ProductItem[] = [
  {
    id: 'logistics-saas',
    name: 'Logistics Management SaaS',
    status: 'Initial Product Focus',
    isPlanned: false,
    summary:
      'Our primary product initiative designed to help logistics and freight businesses coordinate shipments, customer records, operations, tracking, and reporting.',
    capabilities: [
      'Shipment lifecycle & status coordination',
      'Customer account & order directory',
      'Structured tracking views & milestone logs',
      'Operational reporting & dispatch summaries',
    ],
    iconName: 'PackageCheck',
  },
  {
    id: 'property-saas',
    name: 'Property Management SaaS',
    status: 'Planned Product',
    isPlanned: true,
    summary:
      'A planned platform designed for property managers and real estate teams to organize properties, tenant records, rent schedules, maintenance requests, and documentation.',
    capabilities: [
      'Property & unit portfolio registry',
      'Tenant onboarding & lease records',
      'Rent tracking & payment reminders',
      'Maintenance request & vendor workflows',
    ],
    iconName: 'Building2',
  },
  {
    id: 'automation-platform',
    name: 'Business Automation Platform',
    status: 'Planned Product',
    isPlanned: true,
    summary:
      'A planned workflow platform designed to streamline recurring business processes, internal notifications, client communication, and repetitive operational tasks.',
    capabilities: [
      'Configurable multi-step workflow triggers',
      'Automated client & team notifications',
      'AI-assisted enquiry & document routing',
      'Audit trail for operational actions',
    ],
    iconName: 'Bot',
  },
];

export const propVendorCaseStudy = {
  name: 'PropVendor Technologies',
  classification: 'Independently Built Project • Live Website',
  status: 'Live Production Platform',
  category: 'Digital Property & Classified Listings Marketplace',
  liveUrl: 'https://propvendor.com.ng/',
  ownershipNote:
    'Independently built by Abdullahi Abdulraheem as practical engineering work demonstrating digital marketplace and web platform delivery.',
  businessProblem:
    'Prospective buyers, renters, and vehicle shoppers often encounter fragmented listings, inconsistent location filtering, and unclear enquiry paths when searching across separate channels.',
  solutionDeveloped:
    'A digital property marketplace that supports structured property discovery and enquiries across residential rentals, land, commercial spaces, and vehicles in Nigeria.',
  capabilities: [
    'Property and vehicle category discovery',
    'Location-based search across Nigerian states',
    'Structured marketplace listing presentation',
    'Vendor and customer access pathways',
    'Listing enquiry and discovery workflows',
    'Trust, safety and listing moderation concepts',
    'Responsive marketplace experience',
  ],
  technicalCapabilities: [
    'Multi-category search & state-level filtering',
    'Structured listing data modeling',
    'Vendor & buyer enquiry routing',
    'Responsive web interface architecture',
  ],
};

export const zaventraCaseStudy = {
  name: 'Zaventra Holdings',
  classification: 'Frontend Demonstration • Simulated Sample Data',
  status: 'Frontend Demonstration (Simulated Data)',
  category: 'Logistics & Freight Operations Interface',
  businessProblem:
    'Freight coordinators and dispatch teams often rely on scattered spreadsheets and manual status updates, making shipment milestones and hub handoffs hard to track.',
  solutionDeveloped:
    'A structured logistics operations and shipment tracking interface demonstrating how manifest intake, dispatch assignment, and milestone visibility can be unified in one workspace.',
  overview:
    'A frontend demonstration showcasing logistics management interfaces, shipment tracking views, operational summaries, and structured dispatch workflows using simulated sample data.',
  disclosure:
    'Frontend Demonstration Only: All shipment identifiers, routes, and operational statuses shown below are simulated sample data. Live backend services, carrier integrations, and government integrations are not operational.',
  technicalCapabilities: [
    'Interactive shipment status & tab switching',
    '4-stage dispatch workflow visualization',
    'Operational exception & hub overview layout',
    'Simulated dataset state management',
  ],
  simulatedShipments: [
    {
      id: 'ZAV-SIM-1042',
      route: 'Lagos Port → Abuja Hub',
      client: 'Sample Commercial Account A',
      status: 'In Transit',
      eta: 'Simulated ETA: +18h',
      stage: 'Linehaul Dispatch',
    },
    {
      id: 'ZAV-SIM-1043',
      route: 'Port Harcourt → Enugu Depot',
      client: 'Sample Industrial Account B',
      status: 'Cleared',
      eta: 'Simulated ETA: +6h',
      stage: 'Hub Verification',
    },
    {
      id: 'ZAV-SIM-1044',
      route: 'Kano Terminal → Kaduna Center',
      client: 'Sample Distribution Account C',
      status: 'Scheduled',
      eta: 'Simulated ETA: +24h',
      stage: 'Manifest Assigned',
    },
    {
      id: 'ZAV-SIM-1045',
      route: 'Ibadan Yard → Lagos Mainland',
      client: 'Sample Retail Account D',
      status: 'Delivered',
      eta: 'Completed (Simulated)',
      stage: 'POD Logged',
    },
  ] satisfies SimulatedShipment[],
  dispatchSteps: [
    {
      step: '01',
      title: 'Intake & Manifest Validation',
      detail: 'Structured booking intake with route, cargo category, and account reference.',
    },
    {
      step: '02',
      title: 'Dispatch Assignment',
      detail: 'Assign fleet or carrier slot and generate a shareable tracking reference.',
    },
    {
      step: '03',
      title: 'Milestone Visibility',
      detail: 'Status checkpoints surfaced cleanly for internal coordinators and clients.',
    },
    {
      step: '04',
      title: 'Delivery & Reporting',
      detail: 'Completion confirmation and structured operational summary export.',
    },
  ],
};

export const whyWorkWithUs: WhyUsItem[] = [
  {
    title: 'Business-Focused Solutions',
    description:
      'We start with your operational workflows, revenue drivers, and team constraints before writing a single line of code.',
    iconName: 'Target',
  },
  {
    title: 'Custom-Built Systems',
    description:
      'No rigid off-the-shelf compromises. We build software tailored to how your organization actually operates.',
    iconName: 'Layers',
  },
  {
    title: 'Practical Automation',
    description:
      'Focused AI and workflow automation designed to eliminate repetitive manual steps without overcomplicating your stack.',
    iconName: 'Zap',
  },
  {
    title: 'Scalable Architecture',
    description:
      'Clean, modular TypeScript and modern cloud-ready foundations that grow smoothly as your client base and data expand.',
    iconName: 'Server',
  },
  {
    title: 'Clear Communication',
    description:
      'Direct collaboration, transparent progress updates, and plain-language technical decisions at every stage.',
    iconName: 'MessageSquare',
  },
  {
    title: 'Ongoing Technical Support',
    description:
      'Long-term partnership for maintenance, enhancements, and operational continuity after launch.',
    iconName: 'LifeBuoy',
  },
];

export const serviceSelectOptions: string[] = [
  'Custom Software Development',
  'Business Management Systems',
  'Operational Dashboards',
  'AI & Workflow Automation',
  'SaaS Product Development',
];

export const afriGenStudioCaseStudy = {
  name: 'AfriGen AI Studio',
  classification: 'Engineering Studio • Custom Software & AI Solutions',
  status: 'Active Engineering Studio',
  category: 'B2B Software Engineering, Backend Architecture & AI Automation',
  liveUrl: 'https://afrigenaistudio.afrigenai.workers.dev/',
  businessProblem:
    'Growing businesses, startups, and SMEs struggle with disconnected operational tools, repetitive manual workflows, and off-the-shelf software that does not match how their teams operate.',
  solutionDeveloped:
    'End-to-end engineering of custom web platforms, RESTful backend APIs, relational and vector database architectures, and practical LLM/RAG automation workflows tailored to operational needs.',
  technicalCapabilities: [
    'Python (FastAPI, Django, Flask) & Node.js APIs',
    'LangChain, LLM Integration & RAG Pipelines',
    'PostgreSQL, MySQL & Vector Databases',
    'React, TypeScript & Tailwind CSS Frontends',
    'Cloudflare Workers Edge Deployment',
  ],
};

export const technicalExpertise: ExpertiseCategory[] = [
  {
    id: 'programming',
    title: 'Programming',
    subtitle: 'Core languages for backend services, scripting, and full-stack web applications.',
    iconName: 'Code2',
    skills: ['Python', 'JavaScript', 'TypeScript'],
  },
  {
    id: 'backend-ai',
    title: 'Backend & AI Engineering',
    subtitle: 'Scalable APIs, server-side frameworks, LLM orchestration, and retrieval pipelines.',
    iconName: 'Cpu',
    skills: [
      'FastAPI',
      'Django',
      'Flask',
      'Node.js',
      'REST APIs',
      'LangChain',
      'LLM Integration',
      'RAG Pipelines',
      'Prompt Engineering',
    ],
  },
  {
    id: 'frontend',
    title: 'Frontend',
    subtitle: 'Clean, accessible, responsive user interfaces built for business workflows.',
    iconName: 'Layout',
    skills: ['HTML5', 'CSS3', 'JavaScript', 'TypeScript', 'Responsive UI/UX'],
  },
  {
    id: 'databases',
    title: 'Databases',
    subtitle: 'Relational data modeling and vector storage for AI-enabled applications.',
    iconName: 'Database',
    skills: ['PostgreSQL', 'MySQL', 'Vector Databases'],
  },
  {
    id: 'tools',
    title: 'Tools',
    subtitle: 'Version control, API testing, interface design, and AI-assisted engineering environments.',
    iconName: 'Wrench',
    skills: ['Git', 'GitHub', 'VS Code', 'Postman', 'Figma', 'Antigravity IDE'],
  },
];

export const certificationsAndEducation: QualificationItem[] = [
  {
    id: 'ai-backend-bootcamp',
    category: 'Certification',
    title: 'AI Backend Engineer Bootcamp',
    institution: 'Mastering Backend',
    period: 'Completed: December 2026',
    description:
      'Intensive backend and AI engineering program focused on scalable API architecture, LLM integration, RAG pipelines, and production-ready backend patterns.',
    hasPrivateDocument: true,
  },
  {
    id: 'antigravity-backend',
    category: 'Certification',
    title: 'AntiGravity for Backend Engineers',
    institution: 'Mastering Backend',
    period: 'Completed: December 2, 2026',
    certificateId: 'ANA80BD2A48',
    description:
      'Specialized training in agentic backend engineering workflows, system design, and accelerated backend development using Antigravity.',
    hasPrivateDocument: true,
  },
  {
    id: 'niit-python',
    category: 'Education',
    title: 'Diploma in Python Programming',
    institution: 'NIIT Kaduna Campus',
    period: '2019–2020',
    description:
      'Foundational computer programming diploma covering Python fundamentals, data structures, object-oriented programming, and application development.',
  },
  {
    id: 'prompt-engineering',
    category: 'Additional Training',
    title: 'Prompt Engineering',
    institution: 'Udemy Courses',
    period: '2024–2025',
    description:
      'Practical coursework on structured prompt design, deterministic output formatting, and applied LLM workflow optimization.',
  },
];
