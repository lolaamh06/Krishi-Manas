# Why Beed

KrishiManas is piloted in Beed district, Maharashtra. Beed was chosen from published data.

## Story arc

1. **The problem.** Marathwada reported more farmer suicides in 2025 than in any of the previous four years, and Beed recorded the most of any district in the region.
2. **The question.** "Can we notice earlier?"
3. **The response.** A named volunteer (a Mitra) from the day a farmer registers, a simple regular check-in, and alerts that reach a person and escalate if unanswered.
4. **The limit.** Software finds the signal. A human delivers the help. KrishiManas is not counselling or a crisis service.

Helpline: Tele-MANAS 14416 (`TODO verify before launch`).

## Presentation rules

- Say "reported" or "recorded", never "caused by".
- Never mix sources in one sentence.
- Aggregate statistics only, respectful language, no graphic imagery.
- Prefer "died by suicide" in our own copy, even where a source words it differently.
- Show the helpline wherever these figures appear.
- Only `VERIFIED` rows may appear in the product.

## Statistics

`VERIFIED` means the figure was found on the cited page on the access date. It does not mean the underlying official report was checked. All pages were accessed on 2026-11-30.

| # | Claim | Status | Source | Notes |
|---|---|---|---|---|
| 1 | Marathwada (8 districts): 1,129 farmer suicides in 2025, highest in five years; 2021: 887, 2022: 1,023, 2023: 1,088, 2024: 948 | VERIFIED | [Siasat (PTI), 14 Jan 2026](https://www.siasat.com/over-5000-farmer-suicides-in-5-years-in-maharashtra-highest-last-year-3325864/) | Cites the divisional commissioner's office. The headline says "Maharashtra" but the data is Marathwada only. |
| 2 | Beed recorded the most of any Marathwada district in 2025: 256 | VERIFIED | Same Siasat article | |
| 3 | Beed Jan–Mar 2025: 71, compared with 44 in Jan–Mar 2024 | VERIFIED | [Scroll (PTI), 22 Apr 2025](https://scroll.in/latest/1081590/marathwada-recorded-32-increase-in-farmer-suicides-in-2025) | First quarter only. |
| 4 | Marathwada: 899 in Jan–Oct 2025, of which 537 in May–Oct | TO VERIFY | [ThePrint copy of a PTI report, 18 Nov 2025, attributed to PTI and the divisional commissioner's office](https://theprint.in/india/899-farmers-committed-suicide-in-marathwada-during-january-october/2786696/) | The originally listed Business Standard page returned HTTP 403, so this copy of the PTI report is cited instead. |
| 5 | Reported drivers: high farming costs, crop failure, unremunerative prices, debt, loan sharking, excess-rain damage | TO VERIFY | [Lokmat Times, Apr 2025](https://www.lokmattimes.com/aurangabad/summer-sees-269-farmer-suicides-beed-tops-with-109-deaths) | Page returned HTTP 403. Do not publish this list. Other pages mention only some related factors. |
| 6 | Ex gratia given to families of 193 farmers | TO VERIFY | Same Siasat article as row 1 | The figure appears, but the article does not say whether it covers Beed or the region. Do not use. |
| 7 | National, 2023: 10,786 suicides in the agricultural sector (4,690 farmers, 6,096 agricultural labourers); Maharashtra recorded the most | VERIFIED | [Down To Earth (NCRB 2023), 30 Sep 2025](https://www.downtoearth.org.in/health/ncrb-report-2023-approximately-one-farmer-took-their-own-life-every-day-shows-assessment) | National scope. Do not mix with Marathwada figures. |
| 8 | Beed has 11 talukas: Beed, Ashti, Georai (Gevrai), Ambajogai, Kaij, Parli (Vaijnath), Majalgaon, Patoda, Shirur (Kasar), Wadwani, Dharur; main language Marathi | VERIFIED | [Wikipedia](https://en.wikipedia.org/wiki/Beed_district), [VillageInfo](https://villageinfo.in/maharashtra/beed/) | Neither source gave taluka coordinates. |

## 2026 data (kept separate; not for publication yet)

| Claim | Status | Source | Notes |
|---|---|---|---|
| Beed: 59 farmer suicides in "the first three months of the current year" | TO VERIFY | [Free Press Journal, updated 27 Mar 2026](https://www.freepressjournal.in/pune/59-farmer-suicides-in-3-months-raise-alarm-in-drought-hit-beed) | Attributed only to "official records". The article does not name the year, and it is dated before the quarter ended. Do not compare with row 3. |

**Do not imply a rising trend into 2026.** Beed Q1 2026 (59, unverified) is lower than Q1 2025 (71, row 3). Never present these two as a trend.

No full-year or half-year 2026 figure was found in a search on 2026-11-30. Search again before Phase 2 and before any release.

## Rows used by the landing page (Phase 2)

The landing shows rows 1, 2, 3 and 8 only. Row 1 gives the 1,129 figure and the five-year chart, row 2 gives 256, row 3 gives 71 and 44, and row 8 gives the 11 talukas. Rows 4, 5 and 6 and the 2026 figure are not shown anywhere. Row 7 (national) is not shown. `frontend/src/portals/landing/data/figures.test.js` checks the landing figures against this table. Source dates shown: Siasat 14 Jan 2026, Scroll 22 Apr 2025.
