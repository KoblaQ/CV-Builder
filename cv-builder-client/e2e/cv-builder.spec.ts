import { expect, test, type Page } from '@playwright/test';

const MOCK_USER = {
  id: 'user-e2e-1',
  firstName: 'Edem',
  lastName: 'Quashigah',
  email: 'edem@example.com',
  phone: '+358 45 123 4567',
};

const INITIAL_CV = {
  id: 'cv-e2e-1',
  user: MOCK_USER.id,
  cvName: 'Master CV',
  personalInfo: {
    name: 'EDEM QUASHIGAH',
    jobTitle: 'Software Developer',
    location: 'Helsinki, Finland',
    tel: '+358 45 123 4567',
    email: 'edem@example.com',
    linkedIn: 'https://linkedin.com/in/edemq',
    gitHub: 'https://github.com/KoblaQ',
  },
  aboutMe: [
    {
      _id: 'about-1',
      role: 'Software Developer',
      description: 'Full-stack engineer focused on TypeScript, React, and Python.',
      isVisible: true,
    },
  ],
  workExperience: [
    {
      _id: 'exp-1',
      companyName: 'Nordic Cloud Oy',
      position: 'Software Engineer',
      startDate: '05/2024',
      endDate: '12/2024',
      isVisible: true,
      jobDescription: [
        'Built scalable REST APIs with Python and FastAPI.',
        'Automated CI/CD pipelines with GitHub Actions.',
      ],
      versions: [],
    },
  ],
  skills: [
    {
      _id: 'sk-1',
      name: 'Python',
      displayName: 'Python',
      categoryId: 'Programming Languages',
      keywords: ['python'],
      isVisible: true,
      isBold: false,
    },
    {
      _id: 'sk-2',
      name: 'Node.js',
      displayName: 'Node.js',
      categoryId: 'Frameworks & Libraries',
      keywords: ['node.js', 'nodejs'],
      isVisible: true,
      isBold: false,
    },
    {
      _id: 'sk-3',
      name: 'Docker',
      displayName: 'Docker',
      categoryId: 'Cloud & Tools',
      keywords: ['docker'],
      isVisible: false,
      isBold: false,
    },
  ],
  projects: [
    {
      _id: 'proj-1',
      name: 'PyFlow ETL',
      description: 'Python data pipeline with FastAPI.',
      techStack: ['Python', 'FastAPI'],
      url: 'https://github.com/KoblaQ/pyflow',
      isVisible: true,
    },
  ],
  education: [
    {
      _id: 'edu-1',
      degree: 'BBA',
      fieldOfStudy: 'Computer Applications',
      institution: 'HAMK',
      startYear: 2022,
      endYear: 2025,
      isVisible: true,
    },
  ],
  languages: [
    { _id: 'lang-1', language: 'English', proficiency: 'Native', isVisible: true },
  ],
  certificates: [],
  sectionVisibility: {},
  sectionOrder: [],
  customSections: [],
};

async function setupMockApi(page: Page) {
  let currentCv = structuredClone(INITIAL_CV);

  await page.route('**/api/auth/login', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ token: 'fake-jwt-token', user: MOCK_USER }),
    });
  });

  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ user: MOCK_USER }),
    });
  });

  await page.route('**/api/skillsCategories', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        { id: '1', name: 'Programming Languages', isVisible: true },
        { id: '2', name: 'Frameworks & Libraries', isVisible: true },
      ]),
    });
  });

  await page.route('**/api/cvs', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([currentCv]),
    });
  });

  await page.route('**/api/cvs/cv-e2e-1/tailor', async (route) => {
    currentCv = {
      ...currentCv,
      targetJobTitle: 'Python Backend Engineer',
      skills: currentCv.skills.map((s) =>
        s.name === 'Python' ? { ...s, isBold: true } : s,
      ),
    };
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        cv: currentCv,
        report: {
          jobTitle: 'Python Backend Engineer',
          matchScore: 85,
          extractedJobKeywords: ['Python', 'FastAPI'],
          matchedSkills: [
            {
              skillId: 'sk-1',
              name: 'Python',
              categoryId: 'Programming Languages',
              matchedTerms: ['Python'],
              selected: true,
            },
          ],
          unmatchedSkills: [],
          missingKeywords: ['Kubernetes'],
          experienceSelections: [],
          projectRankings: [
            {
              projectId: 'proj-1',
              name: 'PyFlow ETL',
              techStack: ['Python', 'FastAPI'],
              matchedTerms: ['Python'],
              score: 10,
              selected: true,
            },
          ],
          aboutMeSelection: null,
          applied: true,
        },
      }),
    });
  });
}

async function login(page: Page) {
  await page.goto('/');
  await page.getByLabel('Email Address').fill('edem@example.com');
  await page.getByLabel('Password').fill('Password123!');
  await page.getByRole('button', { name: 'Sign In', exact: true }).last().click();
  await expect(
    page.getByRole('heading', { name: 'EDEM QUASHIGAH' }),
  ).toBeVisible();
}

test.describe('TailorCV E2E User Journeys', () => {
  test('logs in, tailors CV to a job ad, and displays match results', async ({
    page,
  }) => {
    await setupMockApi(page);
    await login(page);

    // Click sample Python Engineer job ad button and run scan
    await page.getByRole('button', { name: 'Python Engineer Ad' }).click();
    await page.getByRole('button', { name: 'Scan & Tailor CV' }).click();

    await expect(page.getByText('85% Keyword Match')).toBeVisible();
    await expect(page.getByText('Tailoring Results')).toBeVisible();
  });

  test('searches skills, shows visible vs hidden demarcation, and toggles Add Skill form', async ({
    page,
  }) => {
    await setupMockApi(page);
    await login(page);

    await page.getByRole('button', { name: 'Skills' }).click();

    // Visible & hidden demarcation should be visible
    await expect(page.getByText('Visible on CV (2)')).toBeVisible();
    await expect(page.getByText('Hidden / Inventory Skills (1)')).toBeVisible();

    // Live search filters down to Node.js
    const searchInput = page.getByPlaceholder(/Search skills or variations/i);
    await searchInput.fill('nodejs');
    await expect(page.getByText('Node.js').first()).toBeVisible();
    await expect(page.getByText('Visible on CV (1)')).toBeVisible();

    // Collapsible Add Skill form opens on button click
    await page.getByRole('button', { name: 'Add Skill' }).click();
    await expect(
      page.getByText('Add New Skill', { exact: true }),
    ).toBeVisible();
  });

  test('toggles Dark Mode, opens 1-Page View, and opens Account Settings modal', async ({
    page,
  }) => {
    await setupMockApi(page);
    await login(page);

    // Toggle theme
    const html = page.locator('html');
    const wasDark = await html.evaluate((el) => el.classList.contains('dark'));
    await page.getByRole('button', { name: 'Toggle color theme' }).click();
    const isDarkNow = await html.evaluate((el) => el.classList.contains('dark'));
    expect(isDarkNow).toBe(!wasDark);

    // Open 1-Page View modal
    await page.getByRole('button', { name: '1-Page View' }).click();
    await expect(page.getByRole('dialog', { name: 'One-page CV preview' })).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();

    // Open Account Settings modal from user pill
    await page.getByTitle('Account settings, password & profile').click();
    await expect(page.getByRole('dialog', { name: 'Account Settings' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Password' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Delete' })).toBeVisible();
  });
});
