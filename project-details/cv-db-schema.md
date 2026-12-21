# CV & SkillsCategory Database Schemas

Defined in `cv-builder-server/src/models/cv.ts` and `cv-builder-server/src/models/skillsCategory.ts`.

---

## `CV` Collection (`cvs`)

Indexed on `{ user: 1 }` with Mongoose `{ timestamps: true }`. `toJSON` transforms `_id` → `id` and strips `__v`.

```ts
{
  id: string,                      // Transformed from _id
  user: string,                    // Owner User ID (indexed, required)
  cvName: string,                  // e.g. "Master CV", "Stripe Backend CV"
  targetJobTitle?: string,         // Optional job title set by Job Tailor
  lastTailoredAt?: Date,

  // Layout & section controls
  sectionVisibility: Record<string, boolean>, // e.g. { projects: false }
  sectionOrder: string[],          // e.g. ["aboutMe", "skills", "workExperience", "custom:<id>"]

  personalInfo: {
    name: string,
    jobTitle: string,
    location?: string,
    tel: string,
    email: string,
    linkedIn: string,              // Validated against javascript:/data: injection
    gitHub?: string
  },

  aboutMe: [
    {
      _id: ObjectId,
      role: string,                // e.g. "Python Backend Engineer", "Product Manager"
      description: string,
      isVisible: boolean
    }
  ],

  workExperience: [
    {
      _id: ObjectId,
      companyName: string,
      position: string,            // Active position displayed on CV
      startDate: string,           // Formatted as "MM/YYYY" (e.g. "05/2024")
      endDate?: string,            // Omitted/empty renders as "present"
      jobDescription: string[],    // Active bullet list displayed on CV
      isVisible: boolean,
      activeVersionId?: string,    // Points to active entry in versions[]
      versions: [
        {
          _id: ObjectId,
          versionName: string,     // e.g. "Software Engineering", "Product Management"
          position?: string,       // Optional role title override
          keywords: string[],      // Used by Job Tailor to score this variant
          jobDescription: string[] // Tailored bullets for this role variant
        }
      ]
    }
  ],

  skills: [
    {
      _id: ObjectId,
      name: string,                // Canonical name shown in editor (never overwritten)
      displayName?: string,        // Optional ATS wording override shown on CV (e.g. "NODEJS")
      categoryId: string,          // e.g. "Programming Languages", "Frameworks & Libraries"
      keywords: string[],          // Spelling variations & matching terms
      isVisible: boolean,          // Default true
      isBold: boolean              // Emphasized on CV (set by Job Tailor or manual toggle)
    }
  ],

  projects: [
    {
      _id: ObjectId,
      name: string,
      description: string,
      techStack: string[],         // Primary weight (+5) during Job Tailor project ranking
      keywords?: string[],         // Secondary weight (+3)
      url: string,
      isVisible: boolean
    }
  ],

  education: [
    {
      _id: ObjectId,
      degree: string,
      fieldOfStudy: string,
      institution: string,
      startYear: number,
      endYear?: number,
      gpa?: string,
      isVisible: boolean
    }
  ],

  languages: [
    { _id: ObjectId, language: string, proficiency: string, isVisible: boolean }
  ],

  certificates: [
    { _id: ObjectId, name: string, issueDate: string, expiryDate?: string, url?: string, isVisible: boolean }
  ],

  customSections: [
    {
      _id: ObjectId,
      title: string,               // e.g. "Volunteering", "Publications", "Awards"
      isVisible: boolean,
      items: [
        {
          _id: ObjectId,
          title: string,
          subtitle?: string,
          dateRange?: string,
          description?: string,
          bullets?: string[]
        }
      ]
    }
  ],

  createdAt: Date,
  updatedAt: Date
}
```

---

## `SkillsCategory` Collection (`skillscategories`)

Compound unique index on `{ user: 1, name: 1 }` so each user's custom categories are persisted independently and never leak across accounts.

```ts
{
  id: string,
  user: string,      // Owner User ID (indexed)
  name: string,      // Category label (trimmed)
  isVisible: boolean,
  createdAt: Date,
  updatedAt: Date
}
```
