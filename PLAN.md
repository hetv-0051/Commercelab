# CommerceLab — plan (v35 single file → multi-file app with its own server)

## Goal
An app for **GSEB Std 11 and 12 Commerce** students to **score the most marks in Section A and Section B** of the board paper.
A multi-file web app with its own server, its own Firebase project (`commercelab-2269`) and its own hosting. **Completely separate from any other app**: no shared code loading, accounts, database, server or hosting.

## Decisions (agreed)
| Item | Decision |
|---|---|
| Subjects | Accountancy, OCM (BS), Economics, Statistics. **SPCC removed** (still in `archive/CommerceLab_v35.html`). |
| OCM | Same subject as Business Studies; shown as **"OCM (BS)"**; code `bs` |
| Medium | **English medium and Gujarati medium**, each with its **own question bank** (`data/questions/en/`, `data/questions/gu/`) |
| Std 11 | Practice, notes, syllabus; **no mock tests** |
| Std 12 | Everything, including board-pattern mocks (from your blueprints) |
| Structure | Subject → **Chapter** (no topic level) |
| Section A | MCQ / objective practice: daily set, chapter practice, most asked, past papers, mocks (Std 12) |
| Section B | **Notes cover every Section B question** (question + model answer), from your list |
| Marking | No negative marking; patterns only from your blueprints |
| Sign-in | CommerceLab's own server. **No approval wait**: sign up or log in and start. Admin panel stays. |
| Admin | hetvaghela2117@gmail.com |
| Firebase | Same project `commercelab-2269`; existing users keep their data |
| Hosting | Netlify later; **development first** |
| Plans / payments | Decided later |
| Theme | You choose later |

## Most asked
Counted only from the real GSEB past papers you send. Nothing is guessed.
- **Syllabus tab:** each chapter shows how often it was asked; the top chapters get a 🔥 **Most asked** badge.
- **Practice tab:** a **"Most asked"** tile lists chapters by count, and tapping one drills that chapter.
- **Questions:** a question that was asked in several years shows **🔁 Asked N× · years**.
- **Section B notes:** most asked questions come first and carry the same badge.

## Phases
| # | Phase | Needs from you |
|---|---|---|
| 0 | Archive v35, new folders, move questions + practicals + notes, check by script ✅ | — |
| 1 | Server + sign-in (email + Google, forgot password), no approval wait, admin role, database rules | — |
| 2 | Move existing users to the new sign-in (same password) and remove the plain passwords v35 keeps in the database; progress moved, `oc` → `bs` | — |
| 3 | App screens: Home, Practice, Syllabus, Notes, Progress, Profile; quiz, results, mistake book, formula flashcards, practicals, leaderboard, dark mode, English/ગુજરાતી switch; AI doubt solver shown as "Under development" | Theme |
| 4 | Admin panel (`admin.html`): users, search, block, plan grant, question reports, notices | — |
| 5 | Syllabus for Std 11 + 12; tag every question with its chapter; remove v35 duplicates you approve | Syllabus |
| 6 | Past papers: papers screen, **most asked** chapters and repeated questions, Section A tagging | Past papers |
| 7 | Section B notes (English + Gujarati), most asked first; formula flashcards | Section B question list |
| 8 | Std 12 board mocks + board score estimator + March countdown | Blueprints, GSEB timetable |
| 9 | Gujarati-medium question bank | Your Gujarati questions |
| 10 | Tests, offline check, phone-size check, Netlify set-up | — |

## Open
- Gujarati-medium questions: you will provide them (separate bank, not translations).
- Duplicates: **removed** (178; list in `data/v35/duplicates-removed.json`).

## Updates since the plan was written

- **Logo:** made from the uploaded image: calculator with a full keypad, `0` on the screen, ₹ coin (`img/logo-master.png`).
- **Pages:** each tab follows the agreed page structure, with only what CommerceLab needs.
- **Themes:** four options built in (`data-theme` = graphite / ledger / display / brass, each with light and dark).
  The final choice is waiting on the owner.
- **Deploy:**
  - `netlify.toml`, `tools/build_site.js` → `dist/`, offline cache (`sw.js`), `manifest.json`, `offline.html`.
  - `DEPLOY.md` covers a local run, a test copy on another Netlify + Firebase account (no code changes:
    `CL_FIREBASE_CONFIG` at build time, service account in the environment), and the real `commercelab-2269` site.
