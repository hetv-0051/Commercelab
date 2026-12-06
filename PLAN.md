# CommerceLab — conversion plan (v35 → multi-file app built like JEEForge)

## Goal
An app for **GSEB Std 11 and 12 Commerce** students to **score the most marks in Section A and Section B** of the board paper.
Built the same way as JEEForge (several files, its own server), with the CommerceLab name, CommerceLab content and the same Firebase project.

## Decisions (agreed)
| Item | Decision |
|---|---|
| Subjects | Accountancy, OCM (BS), Economics, Statistics. **SPCC removed** (still in `archive/CommerceLab_v35.html`). |
| OCM | Same subject as Business Studies; shown as **"OCM (BS)"**; code `bs` |
| Language | **English and Gujarati**, with a switch |
| Std 11 | Practice, notes, syllabus; **no mock tests** |
| Std 12 | Everything, including board-pattern mocks (from your blueprints) |
| Structure | Subject → **Chapter** (no topic level) |
| Section A | MCQ / objective practice: daily set, chapter practice, most asked, past papers, mocks (Std 12) |
| Section B | **Notes cover every Section B question** (question + model answer), from your list |
| Marking | No negative marking; patterns only from your blueprints |
| Sign-in | Own server, built like JEEForge's but separate. **No approval wait**: sign up or log in and start. Admin panel stays. |
| Admin | hetvaghela2117@gmail.com |
| Firebase | Same project `commercelab-2269`; existing users keep their data |
| Hosting | Netlify later; **development first** |
| Plans / payments | Decided later |
| Theme | You choose later |

## Most asked (as in JEEForge)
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
| 3 | App screens in JEEForge's layout: Home, Practice, Syllabus, Notes, Progress, Profile; quiz, results, mistake book, formula flashcards, practicals, leaderboard, dark mode, English/ગુજરાતી switch; AI doubt solver shown as "Under development" | Theme |
| 4 | Admin panel (`admin.html`): users, search, block, plan grant, question reports, notices | — |
| 5 | Syllabus for Std 11 + 12; tag every question with its chapter; remove v35 duplicates you approve | Syllabus |
| 6 | Past papers: papers screen, **most asked** chapters and repeated questions, Section A tagging | Past papers |
| 7 | Section B notes (English + Gujarati), most asked first; formula flashcards | Section B question list |
| 8 | Std 12 board mocks + board score estimator + March countdown | Blueprints, GSEB timetable |
| 9 | Gujarati versions of all questions | See open question |
| 10 | Tests (like JEEForge `tools/e2e_*`), offline check, phone-size check, Netlify set-up | — |

## Open
- Gujarati versions of the 2,243 existing questions: do you have them, or do I translate them for a teacher to check?
- 178 questions appear twice in v35 (same text in two banks): remove the copies?
