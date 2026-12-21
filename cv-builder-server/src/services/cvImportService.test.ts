import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCvTextToData } from './cvImportService';

const SAMPLE_RESUME = `
EDEM QUASHIGAH
edemq123@gmail.com | +358 45 149 5758 | linkedin.com/in/edemq | github.com/KoblaQ

PROFILE
Technically curious problem solver who enjoys building end-to-end systems and products.

EXPERIENCE
Software Engineer Intern  Shopzi Express Oy · Helsinki  06/2026 – present
• Drive requirements engineering for new features and user stories.
• Shape product design with engineering and create UI/UX wireframes.

Software Developer Intern  HAMK Tech Research Unit  05/2024 – 12/2024
• Automated unit and integration testing.
• Migrated legacy projects from Create React App to Vite.

SKILLS
Programming: JavaScript · TypeScript · Python
Databases: PostgreSQL · MongoDB
Languages: English (native) · Finnish (fluent)

EDUCATION
Bachelor of Business Administration, Computer Applications  08/2022 – 06/2025
Häme University of Applied Sciences · Hämeenlinna
`;

test('parseCvTextToData extracts contact info, profile, experience, skills, languages, and education', () => {
  const parsed = parseCvTextToData(SAMPLE_RESUME, 'Imported Resume');

  assert.equal(parsed.cvName, 'Imported Resume');
  assert.equal(parsed.personalInfo.name, 'EDEM QUASHIGAH');
  assert.equal(parsed.personalInfo.email, 'edemq123@gmail.com');
  assert.equal(parsed.personalInfo.linkedIn, 'https://linkedin.com/in/edemq');
  assert.equal(parsed.personalInfo.gitHub, 'https://github.com/KoblaQ');

  assert.equal(parsed.aboutMe?.length, 1);
  assert.equal(parsed.workExperience?.length, 2);
  assert.equal(parsed.workExperience?.[0].jobDescription.length, 2);
  assert.equal(parsed.workExperience?.[0].endDate, undefined);
  assert.equal(parsed.workExperience?.[1].endDate, '12/2024');

  assert.equal(parsed.skills?.length, 5);
  assert.equal(parsed.languages?.length, 2);
  assert.equal(parsed.languages?.[0].language, 'English');
  assert.equal(parsed.languages?.[0].proficiency, 'native');

  assert.equal(parsed.education?.length, 1);
  assert.equal(parsed.education?.[0].startYear, 2022);
  assert.equal(parsed.education?.[0].endYear, 2025);
});
