import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeAndTailorCv, containsTerm } from './tailorService';
import { CvData } from '../types';

const sampleCv: CvData = {
  user: 'user-1',
  cvName: 'Master CV',
  personalInfo: {
    name: 'Alex Rivera',
    jobTitle: 'Engineer & PM',
    tel: '+123456789',
    email: 'alex@example.com',
    linkedIn: 'https://linkedin.com/in/alex',
  },
  aboutMe: [
    {
      _id: 'about-dev',
      role: 'Python Backend Engineer',
      description: 'Backend engineer specializing in Python, FastAPI, PostgreSQL, and Docker.',
      isVisible: true,
    },
    {
      _id: 'about-pm',
      role: 'Technical Product Manager',
      description: 'Product Manager owning SaaS roadmaps, Agile Scrum, OKRs, and stakeholder alignment.',
      isVisible: false,
    },
  ],
  workExperience: [
    {
      _id: 'exp-1',
      companyName: 'Nordic Cloud',
      position: 'Software Engineer',
      startDate: '2023-01',
      endDate: 'Present',
      isVisible: true,
      jobDescription: ['Built Python APIs'],
      versions: [
        {
          _id: 'ver-eng',
          versionName: 'Software Engineering',
          position: 'Software Engineer',
          keywords: ['python', 'fastapi', 'postgresql', 'docker'],
          jobDescription: ['Built scalable FastAPI services in Python with PostgreSQL and Docker'],
        },
        {
          _id: 'ver-pm',
          versionName: 'Product Management',
          position: 'Technical Product Manager',
          keywords: ['roadmap', 'agile', 'scrum', 'jira', 'stakeholder', 'kpi'],
          jobDescription: ['Owned SaaS product roadmap, Agile ceremonies in Jira, and stakeholder KPIs'],
        },
      ],
    },
  ],
  skills: [
    { _id: 'sk-java', name: 'Java', categoryId: 'Languages', keywords: ['java'], isVisible: true },
    { _id: 'sk-js', name: 'JavaScript', categoryId: 'Languages', keywords: ['javascript'], isVisible: true },
    { _id: 'sk-py', name: 'Python', categoryId: 'Languages', keywords: ['python'], isVisible: true },
    { _id: 'sk-pm', name: 'Product Management', categoryId: 'Product', keywords: ['product management', 'roadmap'], isVisible: true },
  ],
  projects: [
    {
      _id: 'proj-js',
      name: 'React Portfolio',
      description: 'Frontend portfolio in JavaScript and React',
      techStack: ['JavaScript', 'React'],
      url: '',
      isVisible: true,
    },
    {
      _id: 'proj-py',
      name: 'PyFlow ETL',
      description: 'High-throughput Python data pipeline',
      techStack: ['Python', 'FastAPI', 'PostgreSQL'],
      url: '',
      isVisible: true,
    },
    {
      _id: 'proj-pm',
      name: 'OKR Roadmap Hub',
      description: 'Product roadmap and stakeholder KPI tracker',
      techStack: ['Roadmap', 'Jira', 'KPI'],
      url: '',
      isVisible: true,
    },
  ],
};

test('containsTerm respects word/tech boundaries (java vs javascript)', () => {
  assert.equal(containsTerm('we use javascript and react', 'java'), false);
  assert.equal(containsTerm('we use java and spring', 'java'), true);
  assert.equal(containsTerm('experience with c++ and node.js', 'c++'), true);
  assert.equal(containsTerm('experience with c++ and node.js', 'node.js'), true);
});

test('Python job ad selects Python skill, Engineering version, and prioritizes Python project', () => {
  const { tailoredCv, report } = analyzeAndTailorCv(sampleCv, {
    jobTitle: 'Python Backend Engineer',
    jobDescription:
      'Looking for a Python engineer with FastAPI, PostgreSQL, Docker, and JavaScript experience.',
  });

  // All skills stay visible by default; Python and JavaScript are bolded, Java did NOT falsely match JavaScript
  const allVisible = (tailoredCv.skills ?? []).every((s) => s.isVisible);
  assert.equal(allVisible, true);
  const boldSkillNames = (tailoredCv.skills ?? [])
    .filter((s) => s.isBold)
    .map((s) => s.name);
  assert.deepEqual(boldSkillNames.sort(), ['JavaScript', 'Python']);

  // Experience switched to Software Engineering version
  assert.equal(tailoredCv.workExperience?.[0].activeVersionId, 'ver-eng');
  assert.equal(tailoredCv.workExperience?.[0].position, 'Software Engineer');

  // Python project prioritized #1
  assert.equal(tailoredCv.projects?.[0].name, 'PyFlow ETL');
  assert.equal(tailoredCv.projects?.[0].isVisible, true);
  assert.equal(report.projectRankings[0].name, 'PyFlow ETL');
});

test('Product Manager job ad switches experience to PM version and prioritizes PM project', () => {
  const { tailoredCv } = analyzeAndTailorCv(sampleCv, {
    jobTitle: 'Technical Product Manager',
    jobDescription:
      'Seeking a Product Manager to own the product roadmap, lead Agile Scrum in Jira, and manage stakeholder KPIs.',
  });

  // Experience switched to PM version
  assert.equal(tailoredCv.workExperience?.[0].activeVersionId, 'ver-pm');
  assert.equal(tailoredCv.workExperience?.[0].position, 'Technical Product Manager');

  // About Me switched to PM summary
  const visibleAbout = (tailoredCv.aboutMe ?? []).filter((a) => a.isVisible);
  assert.equal(visibleAbout.length, 1);
  assert.equal(visibleAbout[0].role, 'Technical Product Manager');

  // PM project prioritized #1
  assert.equal(tailoredCv.projects?.[0].name, 'OKR Roadmap Hub');
  assert.equal(tailoredCv.projects?.[0].isVisible, true);
});

test('ATS wording adaptation adopts exact job ad spelling (e.g. Node.js -> NODEJS)', () => {
  const cvWithNode: CvData = {
    ...sampleCv,
    skills: [
      {
        _id: 'sk-node',
        name: 'Node.js',
        categoryId: 'Backend',
        keywords: ['node.js', 'nodejs', 'node'],
        isVisible: true,
      },
    ],
  };

  const { tailoredCv } = analyzeAndTailorCv(cvWithNode, {
    jobDescription: 'We require strong NODEJS backend engineering experience.',
  });

  assert.equal(tailoredCv.skills?.[0].displayName, 'NODEJS');
  assert.equal(tailoredCv.skills?.[0].isBold, true);
});
