# University of Cebu programs (reference data)

Checked 2026-12-07. This is the source for the program list in `src/lib/programs.ts` (the sign-up form, the listing "For program" field and the Browse filter). It is data only: the public pages do not name any college or department, because CampusBid is for students of the whole UC Main campus.

## Sources

- University of Cebu, "Find Your Program": https://uc.edu.ph/academics/ (the old address prod.uc.edu.ph/academics/ redirects there). This was the main source.
- University of Cebu, Main Campus page: https://prod.uc.edu.ph/maincampus/ (says the campus has 80+ programs and 25,000+ students).
- uniRank program listing, as a cross-check: https://www.unirank.org/ph/uni/university-of-cebu/programs-courses/

The academics page lists programs by college but does not say which campus offers each one. We used the whole undergraduate list, and "Other" covers anything missing. In the app, the majors under Secondary Education and Business Administration are merged into one entry each, to keep the list short.

## Undergraduate programs by college (as listed on uc.edu.ph/academics)

- **Arts and Sciences:** AB English Language, AB Political Science, AB Psychology, Bachelor of Performing Arts, BS Psychology, BS Social Work
- **Education:** Bachelor of Elementary Education, Bachelor of Early Childhood Education, Bachelor of Secondary Education (Filipino, English, Mathematics, Social Studies, Science; Certificate on Professional Education), Bachelor of Physical Education
- **Business and Accountancy:** BS Accountancy, BS Accountancy - Information Systems, BS Business Administration (Marketing, Human Resources, Financial, Operations Management; HR Development Management), BS Entrepreneurship (including Digital Business), BS Management Accounting, BS Office Administration, BS Real Estate Management
- **Engineering:** BS Civil, Computer, Electrical, Electronics, Industrial and Mechanical Engineering
- **Computer Studies:** BS Computer Science (including the AI major and the AI-focused elective track), BS Information Technology (including Software Engineering), BS Information Systems
- **Criminal Justice Education:** BS Criminology
- **Nursing:** BS Nursing
- **Allied Health Sciences:** BS Medical Technology
- **Hospitality, Tourism and Customs Administration:** BS Customs Administration, BS Hospitality Management, BS Tourism Management
- **Maritime Education:** BS Marine Transportation, BS Marine Engineering, BS Naval Architecture and Marine Engineering

Left out: School of Law, graduate programs and short courses. ETEEAP is also left out, because it repeats programs that are already on the list.
