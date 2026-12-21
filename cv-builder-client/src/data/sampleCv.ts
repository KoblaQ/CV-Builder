import type { CvData, PublicUser } from '../types';

export const buildSampleCvPayload = (
  user: PublicUser,
): Omit<CvData, 'id' | 'user'> => ({
  cvName: 'Sample Multi-Role CV',
  personalInfo: {
    name: `${user.firstName} ${user.lastName}`,
    jobTitle: 'Software Engineer & Product Manager',
    location: 'Helsinki, Finland',
    tel: '+358 40 123 4567',
    email: user.email,
    linkedIn: 'https://linkedin.com/in/example',
    gitHub: 'https://github.com/example',
  },
  aboutMe: [
    {
      role: 'Python Backend Engineer',
      description:
        'Backend-focused Software Engineer experienced in Python, FastAPI, Django, PostgreSQL, and Docker. Passionate about building reliable APIs, data pipelines, and automated CI/CD workflows.',
      isVisible: true,
    },
    {
      role: 'Technical Product Manager',
      description:
        'Technical Product Manager bridging engineering and business strategy. Experienced in owning SaaS roadmaps, leading Agile/Scrum teams, stakeholder management, user research, and driving measurable KPIs.',
      isVisible: false,
    },
  ],
  workExperience: [
    {
      companyName: 'Nordic Cloud Systems',
      position: 'Software Engineer',
      startDate: '2023-03',
      endDate: 'Present',
      isVisible: true,
      jobDescription: [
        'Built scalable REST APIs using Python, FastAPI, and PostgreSQL serving 50k+ daily requests',
        'Containerized microservices with Docker and automated CI/CD pipelines via GitHub Actions',
      ],
      versions: [
        {
          versionName: 'Software Engineering',
          position: 'Software Engineer',
          keywords: [
            'python',
            'fastapi',
            'postgresql',
            'docker',
            'ci/cd',
            'rest api',
            'typescript',
          ],
          jobDescription: [
            'Built scalable REST APIs using Python, FastAPI, and PostgreSQL serving 50k+ daily requests',
            'Containerized microservices with Docker and automated CI/CD pipelines via GitHub Actions',
            'Increased automated test coverage from 48% to 91% across core backend services',
          ],
        },
        {
          versionName: 'Product Management',
          position: 'Technical Product Manager',
          keywords: [
            'product management',
            'roadmap',
            'agile',
            'scrum',
            'jira',
            'stakeholder',
            'kpi',
            'okr',
            'user research',
            'a/b testing',
          ],
          jobDescription: [
            'Owned the core SaaS platform roadmap and prioritized quarterly OKRs across 2 engineering squads',
            'Led Agile/Scrum ceremonies, backlog grooming in Jira, and cross-functional stakeholder alignment',
            'Ran A/B tests and user research interviews, improving self-serve activation KPI by 24%',
          ],
        },
      ],
    },
  ],
  skills: [
    {
      name: 'Python',
      categoryId: 'Programming Languages',
      keywords: ['python', 'py'],
      isVisible: true,
    },
    {
      name: 'TypeScript',
      categoryId: 'Programming Languages',
      keywords: ['typescript', 'ts'],
      isVisible: true,
    },
    {
      name: 'FastAPI',
      categoryId: 'Backend & APIs',
      keywords: ['fastapi', 'rest api'],
      isVisible: true,
    },
    {
      name: 'React',
      categoryId: 'Frontend',
      keywords: ['react', 'reactjs'],
      isVisible: true,
    },
    {
      name: 'PostgreSQL',
      categoryId: 'Databases',
      keywords: ['postgresql', 'postgres', 'sql'],
      isVisible: true,
    },
    {
      name: 'Docker',
      categoryId: 'DevOps',
      keywords: ['docker', 'containers'],
      isVisible: true,
    },
    {
      name: 'CI/CD',
      categoryId: 'DevOps',
      keywords: ['ci/cd', 'github actions'],
      isVisible: true,
    },
    {
      name: 'Product Strategy & Roadmaps',
      categoryId: 'Product Management',
      keywords: ['product management', 'product strategy', 'roadmap', 'okr'],
      isVisible: true,
    },
    {
      name: 'Agile / Scrum & Jira',
      categoryId: 'Product Management',
      keywords: ['agile', 'scrum', 'jira'],
      isVisible: true,
    },
    {
      name: 'Stakeholder Management',
      categoryId: 'Product Management',
      keywords: ['stakeholder', 'stakeholder management'],
      isVisible: true,
    },
    {
      name: 'A/B Testing & KPIs',
      categoryId: 'Product Management',
      keywords: ['a/b testing', 'kpi', 'user research'],
      isVisible: true,
    },
  ],
  projects: [
    {
      name: 'PyFlow Data Pipeline',
      description:
        'Asynchronous ETL and analytics API processing real-time telemetry with automated schema validation.',
      techStack: ['Python', 'FastAPI', 'PostgreSQL', 'Docker'],
      url: 'https://github.com/example/pyflow',
      isVisible: true,
    },
    {
      name: 'CV Tailor SaaS',
      description:
        'Full-stack resume tailoring web application with React, TypeScript, and Node.js.',
      techStack: ['React', 'TypeScript', 'Node.js', 'MongoDB'],
      url: 'https://github.com/example/cv-tailor',
      isVisible: true,
    },
    {
      name: 'Product Roadmap & OKR Tracker',
      description:
        'Internal stakeholder alignment dashboard tracking quarterly KPIs, user research insights, and Jira sprint velocity.',
      techStack: ['Product Strategy', 'Jira', 'A/B Testing', 'SQL'],
      keywords: ['roadmap', 'okr', 'kpi', 'agile', 'stakeholder'],
      url: 'https://github.com/example/roadmap-tracker',
      isVisible: true,
    },
  ],
  education: [
    {
      degree: 'B.Sc.',
      fieldOfStudy: 'Computer Science',
      institution: 'University of Helsinki',
      startYear: 2019,
      endYear: 2023,
      isVisible: true,
    },
  ],
  languages: [
    { language: 'English', proficiency: 'Fluent', isVisible: true },
    { language: 'Finnish', proficiency: 'Intermediate', isVisible: true },
  ],
  certificates: [
    {
      name: 'AWS Certified Cloud Practitioner',
      issueDate: '2024',
      isVisible: true,
    },
  ],
});
