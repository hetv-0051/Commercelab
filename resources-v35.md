# CommerceLab v35 — resource inventory (Step 0)

Source: CommerceLab_v35.html (15,105 lines). Counted by evaluating the data section in a sandbox.

## Summary
- MCQ bank (QB): **2505** questions in 85 banks; every question has q, opts, ans, exp (diff added at runtime). **No chapter tag.**
- Questions flagged isPYQ: 53
- PRACTICAL_Q: **219** (10 Accountancy/Statistics practicals + 209 board-pattern MCQs)
- **Grand total questions: 2724**
- NOTES_TREE: 66 chapters, 384 key points/formulas; NOTES_DATA: per-subject Class 11/12 topic summaries
- Images: 10 inline data: URIs (logo, OG image, iOS splash screens); 0 <img> files
- Storage: localStorage key commercelab_v2 (+ cl_feedback); Firebase RTDB project commercelab-2269, paths users/, referrals/, password_resets/, notifications, admin_settings

## QB banks
| Bank key | Count |
|---|---|
| c11_ac_b2 | 20 |
| c11_ac_b3 | 14 |
| c11_ac_extra | 39 |
| c11_ac_mcq | 121 |
| c11_ac_pyq | 5 |
| c11_ec_b2 | 20 |
| c11_ec_b3 | 15 |
| c11_ec_extra | 25 |
| c11_ec_mcq | 70 |
| c11_ec_pyq | 3 |
| c11_oc_b2 | 12 |
| c11_oc_extra | 23 |
| c11_oc_mcq | 61 |
| c11_oc_pyq | 3 |
| c11_sp_b2 | 10 |
| c11_sp_extra | 20 |
| c11_sp_mcq | 54 |
| c11_sp_pyq | 3 |
| c11_st_b2 | 20 |
| c11_st_b3 | 10 |
| c11_st_extra | 31 |
| c11_st_mcq | 106 |
| c11_st_pyq | 3 |
| c12_ac_b2 | 42 |
| c12_ac_b3 | 20 |
| c12_ac_b4 | 10 |
| c12_ac_b5 | 51 |
| c12_ac_extra | 38 |
| c12_ac_mcq | 101 |
| c12_ac_pyq | 9 |
| c12_ec_b2 | 29 |
| c12_ec_b3 | 15 |
| c12_ec_b5 | 49 |
| c12_ec_extra | 28 |
| c12_ec_mcq | 73 |
| c12_ec_pyq | 6 |
| c12_mixed | 10 |
| c12_oc_b2 | 31 |
| c12_oc_b3 | 12 |
| c12_oc_b5 | 50 |
| c12_oc_extra | 31 |
| c12_oc_mcq | 76 |
| c12_oc_pyq | 6 |
| c12_sp_b2 | 20 |
| c12_sp_b3 | 10 |
| c12_sp_b5 | 49 |
| c12_sp_extra | 19 |
| c12_sp_mcq | 69 |
| c12_sp_pyq | 9 |
| c12_st_b2 | 32 |
| c12_st_b3 | 15 |
| c12_st_b5 | 48 |
| c12_st_extra | 37 |
| c12_st_mcq | 66 |
| c12_st_pyq | 6 |
| gseb_ac | 50 |
| gseb_ac_b2 | 50 |
| gseb_ec | 50 |
| gseb_ec_b2 | 50 |
| gseb_oc | 50 |
| gseb_oc_b2 | 50 |
| gseb_sp | 51 |
| gseb_sp_b2 | 50 |
| gseb_st | 50 |
| gseb_st_b2 | 50 |
| set1_ac_base | 10 |
| set1_ec_base | 10 |
| set1_oc_base | 10 |
| set1_sp_base | 5 |
| set1_st_base | 10 |
| set2_ac_extreme | 25 |
| set2_ac_extreme2 | 15 |
| set2_ec_extreme | 25 |
| set2_ec_extreme2 | 9 |
| set2_oc_extreme | 25 |
| set2_oc_extreme2 | 6 |
| set2_sp_extreme | 25 |
| set2_sp_extreme2 | 5 |
| set2_st_extreme | 25 |
| set2_st_extreme2 | 10 |
| set3_ac_extreme | 10 |
| set3_ec_extreme | 2 |
| set3_oc_extreme | 5 |
| set3_sp_extreme | 2 |
| set3_st_extreme | 15 |
| **QB total** | **2505** |

## Practicals and board sets
| PRACTICAL_Q key | Count | Fields |
|---|---|---|
| ac | 5 | stmt, dr, cr, amt, note, hint |
| st | 5 | stmt, data, type |
| board_ac | 35 | q, opts, ans, exp, diff |
| board_st | 35 | q, opts, ans, exp, diff |
| board_oc | 35 | q, opts, ans, exp, diff |
| board_ec | 34 | q, opts, ans, exp, diff |
| board_sp | 70 | q, opts, ans, exp, diff |
| **total** | **219** | |

## Notes
| Subject | Class | Notes chapters |
|---|---|---|
| ac | c11 | 7 |
| ac | c12 | 13 |
| st | c11 | 4 |
| st | c12 | 9 |
| ec | c11 | 4 |
| ec | c12 | 6 |
| oc | c11 | 1 |
| oc | c12 | 11 |
| sp | c11 | 1 |
| sp | c12 | 10 |

## After Phase 0 (moved to data/questions)
- Kept: **2,065** questions, English medium (ac 619, bs 440, ec 474, st 532) + 10 practicals; checked field by field by `tools/verify_v35.js` (PASS)
- Left out: **471** SPCC questions (subject removed; still in archive/CommerceLab_v35.html)
- 209 board-pattern questions (`PRACTICAL_Q.board_*`) were never shown by v35 (it read them from `QB`); they are now in the bank
- 10 `c12_mixed` questions had no subject (shown in every subject); each now has one subject
- **178 duplicates removed** (same subject + same question text; list in `data/v35/duplicates-removed.json`). One pair gave different answers: the correct copy (₹10,000 securities premium) was kept
- The v35 chapter question counts ("18 Qs") were typed by hand, not counted
