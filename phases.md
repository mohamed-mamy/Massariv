# Construction phases

Source: `cahier_charge.md` (version 1.0, 16 December 2026). This file splits section 10 into session-sized phases. It adds no feature, screen, field, library, or technical decision beyond that document.

Section 10 stays the backbone:

| Section 10 phase | Phases in this file |
| --- | --- |
| 1. Project setup and an empty run on both devices | Phases 1–2 |
| 2. Storage, domain, and tests | Phases 3–6 |
| 3. Home and the registration form | Phases 7–8 |
| 4. Expenses list, filter, edit, and delete | Phases 9–11 |
| 5. Backup: export, import, validation, reminder | Phases 12–14 |
| 6. Polish, real-device tests, icon, splash, both builds | Phases 15–17 |

Written defaults from section 12 are used only where a phase says so, and only as a marked assumption. Choices written as “or” in section 7.1 are not picked here.

## Phase 1 — Project shell, RTL, and navigation

**Goal:** A Vite web shell with the two required pages, Arabic RTL, and the folder layout, runnable before any expense logic exists.

**Tasks:**

- [ ] Add React + Vite + TypeScript, React Router in HashRouter mode, and Tailwind CSS using logical properties (`ms`, `me`, `ps`, `pe`), avoiding physical `ml` and `pr`.
- [ ] Set `dir=rtl` and `lang=ar` at page level.
- [ ] Add the bottom tab bar with exactly **الرئيسية** and **المصاريف**, and two routes. Exact path strings are not in the document; see Open Questions. Do not invent them as a product decision.
- [ ] Create the empty folders from section 7.2: `src/storage`, `src/domain`, `src/lib`, `src/features/home`, `src/features/expenses`, `src/features/expense-form`, `src/features/backup`, `src/app`.
- [ ] Add Vitest.
- [ ] Do not add a network font, analytics, or a backend. The local font task waits on Cairo vs Tajawal.

**Related requirements:** section 2, section 3.5, section 7.1, section 7.2, section 8, section 10 phase 1.

**Deliverables:** Dev shell shows two empty RTL tabs. Required folders exist. Vitest runs.

**Definition of done:** No section 9 criterion is finished. This phase starts the section 9.3 RTL criterion («واجهة RTL سليمة بلا عناصر مقلوبة أو مقطوعة»).

**Dependencies:** none.

## Phase 2 — Capacitor projects and empty device launch

**Goal:** The same shell is wrapped for Android and iOS and launches empty on both targets named in the test section.

**Tasks:**

- [ ] Add Capacitor for iOS and Android. This uses the section 12 decision 1 default and must be labeled an assumption.
- [ ] Add `@capacitor/filesystem`, `@capacitor/share`, and `@capacitor/app` without using them yet.
- [ ] Launch the empty app on a real Android phone and on an iOS device or simulator, as written in section 9.2.
- [ ] Do not add network calls.
- [ ] The adopted Capacitor version is not named in the document. Do not pin one until Open Questions is answered.

**Related requirements:** section 2, section 6 (offline, compatibility), section 7.1, section 9.2, section 10 phase 1, section 11 (test file behavior early on both platforms), section 12 decision 1.

**Deliverables:** Android and iOS projects exist and the empty shell launches on both targets.

**Definition of done:** Empty launch only. The full section 9.2 airplane-mode pass of every function belongs to Phase 16.

**Dependencies:** Phase 1.

## Phase 3 — Dates, money, and validation

**Goal:** Pure helpers and unit tests for local dates, integer money, form fields, and import-file checks, with no UI.

**Tasks:**

- [ ] Add `src/lib/dates.ts`: local device date, not UTC; current Gregorian month from the first day through the last day; `YYYY-MM-DD`.
- [ ] Add `src/lib/money.ts`: integer amounts only; one `Intl.NumberFormat` setup; thousands separator. Locale and numbering system are Open Questions. Display currency «أوقية» is the section 12 decision 2 default and must be marked an assumption.
- [ ] Add `src/lib/validate.ts` for الوصف (1–100 after handling «الفراغات الزائدة»), المبلغ (integer greater than 0 and less than or equal to 999,999,999), and a valid التاريخ. Future dates stay allowed as the section 12 decision 4 default, also stated in section 5, and must be marked an assumption.
- [ ] Validate an import payload before any write: JSON shape, `version`, and field types and values from section 4. Unit-test a فارغ file, a missing field, a negative amount, an invalid date, and an unknown version.
- [ ] Do not decide trim-versus-collapse, the exact meaning of «ملف فارغ», duplicate `id`s, or unknown extra fields.

**Related requirements:** section 3.2, section 4, section 5, section 8, section 9.1, section 12 decisions 2–4.

**Deliverables:** `dates.ts`, `money.ts`, `validate.ts`, and passing Vitest tests for the section 9.1 validation cases.

**Definition of done:** Section 9.1 bullet on form-field and import-file validation passes. Inclusive filter tests belong to Phase 4.

**Dependencies:** Phase 1.

## Phase 4 — Expense domain rules

**Goal:** All expense calculations and list rules live in `src/domain/expenses.ts` and are covered by unit tests.

**Tasks:**

- [ ] Add, edit, and delete expenses. Generate `id` with `crypto.randomUUID()`.
- [ ] Compute today’s total and the current calendar month’s total, including the first day, the last day, and the change of day at midnight.
- [ ] Filter from date to date, inclusive of both ends as written in section 9.1. If the start is after the end, do not apply that filter.
- [ ] Sort newest `date` first; when `date` ties, newest `createdAt` first.
- [ ] Merge: if `id` already exists on the device, keep the device row and do not duplicate it. Replace is specified as «استبدال كل البيانات»; do not decide what happens to `version`, `updatedAt`, and `lastBackupAt`.
- [ ] Keep amounts as integers so sums have no rounding.

**Related requirements:** FR-H1, FR-H2, FR-E1, FR-E3, FR-E5, section 3.4 merge and replace, section 4, section 5, section 9.1.

**Deliverables:** `expenses.ts` and passing Vitest tests for totals, midnight, inclusive filter, start-after-end, merge, and replace.

**Definition of done:** The section 9.1 bullets on day and month sums, filtering, merge, and replace pass.

**Dependencies:** Phase 3.

## Phase 5 — Load and save data.json

**Goal:** `src/storage/storage.ts` is the only file that touches the filesystem, and it can load and save a valid `data.json`.

**Tasks:**

- [ ] On start, read `data.json` from the app data directory. If it is missing, create an empty file with `version` 1, `updatedAt`, `lastBackupAt: null`, and `expenses: []`.
- [ ] On change, save after a short delay. The document says «نحو 300 مللي ثانية»; keep that wording and do not replace it with a new timing rule.
- [ ] Write `updatedAt` as local time on save.
- [ ] Hold the document in app state. Zustand or React Context stays an Open Question; do not choose one.

**Related requirements:** section 4, section 6 (storage isolated in one file), section 7.2, section 7.3 points 1–2, section 7.1 state library.

**Deliverables:** `storage.ts` loads and saves `data.json` through `@capacitor/filesystem`.

**Definition of done:** No section 9 criterion is fully met yet. This phase is the base for the section 9.3 persistence criterion.

**Dependencies:** Phases 2 and 4.

## Phase 6 — Safe writes, recovery, and background flush

**Goal:** A save cannot silently replace a good file with an empty or corrupt one, and backgrounding flushes immediately.

**Tasks:**

- [ ] Write to a temporary file, then replace `data.json`, and keep `data.bak.json` as the last good copy.
- [ ] On `@capacitor/app` background, save immediately without waiting for the debounce.
- [ ] If `data.json` is corrupt, try `data.bak.json`. If that also fails, show the error screen from section 7.3 point 5 with an import option, and do not write over the corrupt file. Exact Arabic copy for that screen is an Open Question. The import action itself is connected in Phase 13.
- [ ] Leave a migration function slot for a future `version` bump. Startup behavior when the local file’s `version` is not 1 is an Open Question. Do not invent it.
- [ ] Record that replace behavior must be tried on both platforms because section 7.3 point 4 and section 11 say it differs.

**Related requirements:** section 6 reliability, section 7.3 points 3–6, section 9.2 force-close bullet, section 11.

**Deliverables:** Atomic save, `data.bak.json`, immediate background save, and a blocking error screen that does not overwrite a corrupt file.

**Definition of done:** Implements the section 9.2 force-close case. Confirmation on real devices is Phase 16.

**Dependencies:** Phase 5.

## Phase 7 — Home screen

**Goal:** Opening the app shows today’s total and the current month’s total from stored expenses.

**Tasks:**

- [ ] Two large cards: today’s sum (FR-H1) and the current Gregorian month’s sum (FR-H2), using the shared number format.
- [ ] When there are no expenses, show zero and a short guidance phrase (FR-H5). The exact Arabic sentence is not in the document; leave it in Open Questions and do not invent a sentence.
- [ ] Recompute the cards immediately after add, edit, or delete, and when the app returns to the foreground, so a day change is picked up (FR-H4).
- [ ] Place the large fixed bottom button **«تسجيل مصروف»** (FR-H3, section 8). It opens the sheet container; the fields arrive in Phase 8.
- [ ] How this button shares the bottom edge with the tab bar is an Open Question. Do not choose a layout in this file.

**Related requirements:** FR-H1, FR-H2, FR-H3, FR-H4, FR-H5, section 3.5, section 8, section 10 phase 3.

**Deliverables:** Home cards, zero state, resume refresh, and the register button.

**Definition of done:** Starts the section 9.3 criterion «مجموعا اليوم والشهر صحيحان ويتحدثان فورًا». The five-second registration criterion is Phase 8.

**Dependencies:** Phases 4 and 6.

## Phase 8 — Expense form sheet

**Goal:** A new expense can be saved from the home button in one bottom sheet, which is also able to edit later.

**Tasks:**

- [ ] Bottom sheet, not a third page, used for both add and edit.
- [ ] Fields: الوصف (text, required, default empty), المبلغ (positive integer, required, default empty), التاريخ (date, required, default the local today at the moment the sheet opens).
- [ ] For a new expense, focus المبلغ and show the numeric keypad.
- [ ] For edit, fill the current expense. Wire the edit entry point in Phase 11.
- [ ] Arabic error text under the invalid field. Save nothing until every field is valid.
- [ ] On success, close the sheet and show «تم الحفظ».
- [ ] Saving updates home totals immediately.

**Related requirements:** section 3.2, FR-H3, FR-H4, section 3.5, section 5, section 9.3 first checkbox, section 10 phase 3.

**Deliverables:** Working add flow from **«تسجيل مصروف»** through «تم الحفظ», plus an edit mode the list can call.

**Definition of done:** Section 9.3 «تسجيل مصروف بالتاريخ الافتراضي في أقل من 5 ثوانٍ».

**Dependencies:** Phases 3 and 7.

## Phase 9 — Expenses list

**Goal:** The المصاريف tab lists the expenses for the current default period, with count and sum.

**Tasks:**

- [ ] Top area shows the count and the sum of the rows currently shown (FR-E1).
- [ ] Apply the default period: the current month (FR-E2 default). Range controls are Phase 10.
- [ ] Sort per FR-E5.
- [ ] Each row shows الوصف, المبلغ, التاريخ, and visible **تعديل** and **حذف** buttons, not swipe-only (FR-E6, section 8).
- [ ] Empty period shows exactly «لا توجد مصاريف في هذه الفترة» (FR-E9).
- [ ] Use the same number format as the home cards.

**Related requirements:** FR-E1, FR-E2, FR-E5, FR-E6, FR-E9, section 8, section 10 phase 4.

**Deliverables:** Expenses page lists stored rows for the current month, or the exact empty sentence.

**Definition of done:** No full section 9.3 checkbox yet. The list is what the filter and edit criteria check in later phases.

**Dependencies:** Phases 3, 6, and 8.

## Phase 10 — Date filter

**Goal:** The user can change the inclusive date range, see errors without losing the previous range, and reset to the current month.

**Tasks:**

- [ ] Controls for من تاريخ and إلى تاريخ (FR-E2).
- [ ] If the start is after the end, show an error and do not apply the filter (FR-E3). Exact error sentence is an Open Question.
- [ ] **«إعادة الضبط»** restores the current month (FR-E4).
- [ ] Count and sum follow the rows after the filter (FR-E1).
- [ ] Both endpoints are inclusive, as section 9.1 states («شامل الطرفين»).

**Related requirements:** FR-E1, FR-E2, FR-E3, FR-E4, section 9.1, section 9.3 filter checkbox, section 10 phase 4.

**Deliverables:** Working range filter, rejected inverted range, and reset.

**Definition of done:** Section 9.3 «الفلترة من–إلى تعطي العدد والمجموع الصحيحين».

**Dependencies:** Phases 4 and 9.

## Phase 11 — Edit and delete

**Goal:** Each row can be edited in the existing sheet or permanently deleted after confirmation, and both totals update at once.

**Tasks:**

- [ ] **تعديل** opens the section 3.2 sheet with the current values (FR-E7).
- [ ] **حذف** asks «حذف هذا المصروف؟» with إلغاء and حذف, then deletes permanently (FR-E8, section 5). The dialog widget is not specified; leave it in Open Questions.
- [ ] After either action, update the list count and sum immediately (FR-E10) and the home totals (FR-H4).
- [ ] Whether edit changes `createdAt` is an Open Question. Do not invent an update rule.

**Related requirements:** FR-E6, FR-E7, FR-E8, FR-E10, FR-H4, section 3.2, section 5, section 9.3, section 10 phase 4.

**Deliverables:** Edit and confirmed delete from the list, with both screens’ figures updated.

**Definition of done:** Section 9.3 «التعديل والحذف يعملان ويحدّثان الأرقام».

**Dependencies:** Phases 8 and 9.

## Phase 12 — Backup export

**Goal:** The home header opens a backup sheet that can export every stored record through the system share sheet.

**Tasks:**

- [ ] Add the header icon on الرئيسية only (FR-H6). The sheet is not a third page (section 3.4, section 3.5). The icon graphic is not specified; leave it in Open Questions.
- [ ] Build `masarif-YYYY-MM-DD.json` containing the data.
- [ ] Hand it to the system share sheet via `@capacitor/share`.
- [ ] On success, set `lastBackupAt`. What counts as success if the user cancels the sheet is an Open Question. Do not decide it.

**Related requirements:** FR-H6, section 3.4 export, section 4 `lastBackupAt`, section 7.1 `@capacitor/share`, section 10 phase 5.

**Deliverables:** Backup sheet opens from the home icon and can share the JSON file.

**Definition of done:** Starts the export half of section 9.3 «التصدير يعمل على المنصتين، والاستيراد يرفض الملفات غير الصالحة دون تغيير البيانات». Platform confirmation is Phase 16.

**Dependencies:** Phases 6 and 7.

## Phase 13 — Backup import

**Goal:** A chosen `.json` file is fully validated, summarized, and then either merged or used to replace data, with a pre-replace copy saved first.

**Tasks:**

- [ ] Pick a `.json` file with `input type=file`.
- [ ] Run the Phase 3 validator before any change. On failure, show a clear message and leave stored data unchanged. Exact failure sentence is an Open Question.
- [ ] Show a summary before confirm: expense count, oldest date, newest date, and total.
- [ ] Offer **استبدال** and **دمج**. Merge uses the Phase 4 id rule.
- [ ] Before **استبدال**, write the current data to `data.pre-import.json`. The directory is not named beyond that file name; leave it in Open Questions.
- [ ] Do not decide whether replace also overwrites `version`, `updatedAt`, and `lastBackupAt`.
- [ ] Connect this same import path to the Phase 6 corrupt-file screen.

**Related requirements:** section 3.4 import, section 4, section 5, section 7.1 file input, section 7.3 point 5, section 9.1, section 9.2, section 9.3, section 10 phase 5.

**Deliverables:** Import summary, merge, replace, pre-import file, rejection of invalid files, and the error-screen import action.

**Definition of done:** Completes the import half of the section 9.3 export/import criterion, plus the section 9.1 merge and replace tests at the UI boundary and the section 9.2 corrupt-or-other-version import case.

**Dependencies:** Phases 3, 4, 6, and 12.

## Phase 14 — Backup reminder

**Goal:** Home shows the specified reminder until the user hides it, using only rules written in section 3.4.

**Tasks:**

- [ ] Show a banner on الرئيسية when there is at least one expense and either no backup has ever been taken or more than 7 days have passed since the last one.
- [ ] Allow the user to hide it, and show it again after 7 days.
- [ ] Do not add a data-model field. Where the dismiss time is stored, and whether “7 days” means elapsed time or calendar days, are Open Questions. This phase stays blocked on those answers.
- [ ] Banner copy is not in the document; leave it in Open Questions.

**Related requirements:** section 3.4 reminder, section 4, FR-H6’s home surface, section 11, section 10 phase 5.

**Deliverables:** The banner behavior, once the open storage question is answered. No banner copy is invented before that.

**Definition of done:** No separate section 9 checkbox. The reminder is part of the section 3.4 backup behavior that Phase 16 exercises with export and import.

**Dependencies:** Phases 7 and 12.

## Phase 15 — Visual polish and usability

**Goal:** The existing screens meet the written usability rules without new features.

**Tasks:**

- [ ] Touch targets at least 44 points, readable contrast, and a clear Arabic font (section 6, section 8).
- [ ] Add Cairo or Tajawal through `@fontsource` after that Open Question is answered. Do not load a font from the network.
- [ ] Keep one number format on every screen.
- [ ] Keep every message Arabic, short, and specific about what happened and what the user can do. Use only sentences that appear in the document until Open Questions supply the rest.
- [ ] System dark mode is marked optional in section 8 («يُفضَّل», «اختياري»). Include it only as an optional task, not as new scope and not as an acceptance gate.

**Related requirements:** section 6 usability, section 7.1 fonts, section 8, section 9.3 RTL criterion, section 10 phase 6.

**Deliverables:** The two pages and two sheets meet the touch, contrast, font, number, and message rules. Dark mode only if that optional task is kept.

**Definition of done:** Section 9.3 «واجهة RTL سليمة بلا عناصر مقلوبة أو مقطوعة» on the finished UI.

**Dependencies:** Phases 11, 13, and 14.

## Phase 16 — Manual acceptance on devices

**Goal:** Run the section 9.2 manual script on the stated devices and check the section 9.3 list.

**Tasks:**

- [ ] Airplane mode on a real Android phone and an iOS device or simulator; every function works with no network request in the code.
- [ ] Force-close during a save, reopen, and confirm the file is not lost and a corrupt file was not replaced by an empty one.
- [ ] Export, delete the app, reinstall, import, and compare the data.
- [ ] Change timezone or the clock near midnight.
- [ ] Import a corrupt file and a file with a different version.
- [ ] Check the performance note in section 6: open and show figures in under one second with 5,000 expenses, and still acceptable around 20,000. This is not a section 9.3 checkbox; record it as a section 6 check, not a new feature.

**Related requirements:** section 6, section 9.2, section 9.3, section 11, section 10 phase 6.

**Deliverables:** A completed manual pass of every section 9.2 bullet and every section 9.3 checkbox.

**Definition of done:** All eight section 9.3 checkboxes, confirmed on device, plus every section 9.2 bullet.

**Dependencies:** Phase 15.

## Phase 17 — Icon, splash, and the two builds

**Goal:** Produce the Android and iOS builds described in section 10 phase 6, once branding that the document left open is provided.

**Tasks:**

- [ ] Add the app icon and splash screen. Section 12 decision 5 has no default («يُحدَّد لاحقًا»). Do not invent a name or icon. This task waits for that decision.
- [ ] Build the Android release and the iOS release (section 10 phase 6).
- [ ] Do not submit to stores. Section 12 decision 6 is open. Section 11’s note about an Apple Developer account and the 7-day sideload limit stays a risk note, not an implementation task.

**Related requirements:** section 10 phase 6, section 11, section 12 decisions 5 and 6.

**Deliverables:** Two native builds. Final icon and splash only after decision 5 is answered.

**Definition of done:** Section 9 has no separate build checkbox. Device criteria remain those confirmed in Phase 16. This phase is done when both release builds exist.

**Dependencies:** Phase 16.

## Coverage table

### Functional requirements

| Item | Source | Phase |
| --- | --- | --- |
| FR-H1 | section 3.1 | Phase 4 (logic), Phase 7 (UI) |
| FR-H2 | section 3.1 | Phase 4 (logic), Phase 7 (UI) |
| FR-H3 | section 3.1 | Phase 7 (placement), Phase 8 (opens the form) |
| FR-H4 | section 3.1 | Phase 7; also Phases 8, 11, and 13, because those actions change the stored expenses the totals read |
| FR-H5 | section 3.1 | Phase 7. Copy is blocked by an Open Question |
| FR-H6 | section 3.1 | Phase 12 |
| FR-E1 | section 3.3 | Phase 9 (display), Phase 10 (after filter changes), Phase 11 (after edit or delete) |
| FR-E2 | section 3.3 | Phase 9 (default month), Phase 10 (controls) |
| FR-E3 | section 3.3 | Phase 4 (rule), Phase 10 (message and non-application) |
| FR-E4 | section 3.3 | Phase 10 |
| FR-E5 | section 3.3 | Phase 4 (rule), Phase 9 (list) |
| FR-E6 | section 3.3 | Phase 9 |
| FR-E7 | section 3.3 | Phase 11 |
| FR-E8 | section 3.3 | Phase 11 |
| FR-E9 | section 3.3 | Phase 9 |
| FR-E10 | section 3.3 | Phase 11 |

### Acceptance criteria (section 9.3)

These checkboxes have no IDs in the document. They are quoted as written.

| Item | Source | Phase |
| --- | --- | --- |
| «تسجيل مصروف بالتاريخ الافتراضي في أقل من 5 ثوانٍ.» | section 9.3 | Phase 8, confirmed in Phase 16 |
| «مجموعا اليوم والشهر صحيحان ويتحدثان فورًا.» | section 9.3 | Phase 7, rechecked in Phase 16 |
| «الفلترة من–إلى تعطي العدد والمجموع الصحيحين.» | section 9.3 | Phase 10, confirmed in Phase 16 |
| «التعديل والحذف يعملان ويحدّثان الأرقام.» | section 9.3 | Phase 11, confirmed in Phase 16 |
| «لا اتصال بالشبكة في أي وظيفة.» | section 9.3 | Phases 1–2, confirmed in Phase 16 |
| «البيانات تبقى بعد إغلاق التطبيق وإعادة تشغيل الجهاز.» | section 9.3 | Phases 5–6, confirmed in Phase 16 |
| «التصدير يعمل على المنصتين، والاستيراد يرفض الملفات غير الصالحة دون تغيير البيانات.» | section 9.3 | Phases 12–13, confirmed in Phase 16 |
| «واجهة RTL سليمة بلا عناصر مقلوبة أو مقطوعة.» | section 9.3 | Phases 1 and 15, confirmed in Phase 16 |

### Other specified behavior

Included so nothing written in sections 3, 7, and 9 is dropped. These rows are not extra scope.

| Item | Source | Phase |
| --- | --- | --- |
| Bottom sheet for add and edit; field rules; focus and numeric keypad; Arabic errors; no save until valid; close and «تم الحفظ» | section 3.2 | Phase 8 (rules in Phase 3) |
| Two tabs only: **الرئيسية** and **المصاريف**. Form and backup are sheets | section 3.5 | Phase 1 (sheets in Phases 8 and 12) |
| Export `masarif-YYYY-MM-DD.json` through the system share sheet; set `lastBackupAt` on success | section 3.4 | Phase 12 |
| Import `.json` only after full validation; summary; **استبدال** or **دمج**; `data.pre-import.json` before replace | section 3.4 | Phase 13 (validation in Phase 3, merge and replace rules in Phase 4) |
| Reminder banner: expenses exist and never backed up, or more than 7 days since the last backup; hide; return after 7 days | section 3.4 | Phase 14, blocked by Open Questions |
| «حساب مجموع اليوم والشهر، بما في ذلك أول/آخر يوم في الشهر وتغيّر اليوم عند منتصف الليل.» | section 9.1 | Phase 4 (date helpers in Phase 3) |
| «الفلترة بين تاريخين (شامل الطرفين) وحالة البداية بعد النهاية.» | section 9.1 | Phase 4 (logic), Phase 10 (UI) |
| «التحقق من حقول النموذج ومن ملف الاستيراد (ملف فارغ، حقل ناقص، مبلغ سالب، تاريخ غير صالح، إصدار غير معروف).» | section 9.1 | Phase 3 |
| «الدمج دون تكرار، والاستبدال.» | section 9.1 | Phase 4 (logic), Phase 13 (UI) |
| «تشغيل على هاتف Android حقيقي وجهاز iOS (أو محاكي) في وضع الطيران.» | section 9.2 | Empty launch in Phase 2; full pass in Phase 16 |
| «إغلاق التطبيق قسرًا أثناء الحفظ ثم إعادة فتحه دون فقدان.» | section 9.2 | Phase 6, confirmed in Phase 16 |
| «تصدير ثم حذف التطبيق ثم إعادة تثبيته ثم استيراد، والتحقق من تطابق البيانات.» | section 9.2 | Phases 12–13, confirmed in Phase 16 |
| «تغيير المنطقة الزمنية أو الوقت قرب منتصف الليل.» | section 9.2 | Logic in Phases 3–4, confirmed in Phase 16 |
| «استيراد ملف تالف أو ملف من إصدار مختلف.» | section 9.2 | Phases 3 and 13, confirmed in Phase 16 |
| Read `data.json` on start; create the empty document if missing; debounced save | section 7.3 points 1–2 | Phase 5 |
| Immediate save on background; temp-file replace; `data.bak.json`; corrupt-file screen without overwrite; migration slot | section 7.3 points 3–6 | Phase 6 (import action on the error screen in Phase 13) |
| Local day and month, integer sums, one number format with a thousands separator, permanent delete, merge keeps the device row | section 5 | Phases 3, 4, 11, and 13 |
| No analytics and no network font | section 6, section 7.1 | Phase 1 (font package in Phase 15 after the font choice) |
| Touch targets of at least 44 points, readable contrast, clear Arabic font | section 6, section 8 | Phase 15 |
| Open and show figures in under one second with 5,000 expenses; still acceptable around 20,000 | section 6 | Phase 16 check |
| Optional system dark mode («يُفضَّل», «اختياري») | section 8 | Phase 15 optional task only |

### Explicitly not in any phase

| Item | Source | Why it has no phase |
| --- | --- | --- |
| Categories, budgets and alerts, charts, recurring expenses, user accounts, cloud sync, multiple currencies, multiple languages, any server or database (MongoDB or SQLite) | section 1.3 | Out of version 1 |
| Last five expenses on the home page, comparison with the previous month, optional categories and simple reports, automatic backup to a folder the user chooses, SQLite, optional sync between devices | section 13 | After version 1 |
| Optional web (PWA) build | section 7.1 note | Not the product goal. Section 12 decision 1’s written default is Capacitor, used as an assumption in Phase 2 |
| Store submission | section 12 decision 6 | Open, with no default. Phase 17 builds the two releases and does not publish them |
| A SQLite engine | section 11, section 13 | Section 11 only requires keeping file access inside `storage.ts` so a later move stays possible |

## Open Questions

### Section 12 decisions that stay open

A phase may use a written default only as a marked assumption. Decisions with no default block the task that needs them.

| # | Decision (section 12) | What this file does |
| --- | --- | --- |
| 1 | Capacitor or PWA only | Assumption from Phase 2: Capacitor. No PWA phase |
| 2 | Displayed currency | Assumption: «أوقية» as a fixed setting |
| 3 | Fractional amounts | Assumption: integers only. Sections 4 and 5 already require this for version 1 |
| 4 | Future dates | Assumption: allowed. Section 5 states the same rule and points here |
| 5 | App name and icon | No default («يُحدَّد لاحقًا»). Blocks Phase 17 artwork. Do not invent a name or icon |
| 6 | Personal use versus store release | No default. Phase 17 builds the two releases and does not submit them. The Apple Developer note in section 11 stays a risk note |

### No default is written, so no phase may choose

1. Section 7.1: Zustand or React Context.
2. Section 7.1: Cairo or Tajawal.
3. Sections 6 and 7.1: which Capacitor version is «إصدار Capacitor المعتمد», and therefore which two major iOS and Android versions are in range.
4. Sections 5 and 8: the fixed `Intl.NumberFormat` locale and numbering system. Only the currency word has a default.
5. Section 7.1: HashRouter path strings for the two tabs.
6. Section 3.2: whether «حذف الفراغات الزائدة» trims the ends only or also collapses internal spaces.
7. Sections 3.2 and 8: missing Arabic copy for the FR-H5 guidance line, field errors, the FR-E3 filter error, import failure, summary labels, the reminder banner, and the corrupt-file screen.
8. Section 8: display format of a stored `YYYY-MM-DD` date.
9. Section 3.2: which date control to use.
10. Section 3.3 FR-E8: which confirmation UI to use for إلغاء / حذف.
11. Section 3.4: when share counts as success if the sheet is cancelled, for setting `lastBackupAt`.
12. Section 3.4 versus section 4: where reminder dismissal is stored. No field exists in the data model. Also whether both “7 days” rules are elapsed time or calendar days. Phase 14 stays blocked on this.
13. Section 3.4: on **استبدال**, whether `version`, `updatedAt`, and `lastBackupAt` are taken from the file, and whether `updatedAt` is then set to now.
14. Section 3.4: which directory holds `data.pre-import.json`.
15. Section 4: textual format of `lastBackupAt`. The `updatedAt` example has no timezone offset.
16. Section 7.3 point 2: the debounce is «نحو 300 مللي ثانية», not an exact value.
17. Section 7.3 point 6 versus section 3.4: startup when local `data.json` has `version` other than 1. Unknown versions are rejected on import. The startup path is not specified.
18. Section 9.1: what «ملف فارغ» means, and whether a valid file with `expenses: []` is accepted.
19. Section 4: duplicate `id`s inside one import file; unknown extra fields; whether `id` must be a UUID.
20. FR-E5: order when `date` and `createdAt` are both equal. Whether an edit preserves `createdAt`.
21. FR-H3, section 3.5, and section 8: how the fixed bottom **«تسجيل مصروف»** button and the bottom tab bar share the bottom edge.
22. Section 7.1 versus section 9.2: “two real devices” versus an iOS simulator being allowed. Phase 2 follows the more specific section 9.2 wording («هاتف Android حقيقي وجهاز iOS (أو محاكي)») and does not drop the real Android phone.
23. Section 7.3 point 5 versus section 3.5: the corrupt-file error screen is required, and the app is also limited to two pages. This file treats that screen as a blocking state, not a third tab. Confirm that reading.
24. Section 8: whether optional system dark mode is in this version. It is listed only as an optional Phase 15 task.
25. Section 3.4: the backup icon graphic is not named.

### Not left open

FR-E2 does not say the range is inclusive. Section 9.1 does («شامل الطرفين»). Phases 4 and 10 follow section 9.1.
