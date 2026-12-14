#!/usr/bin/env python3
"""Coach confirmation records M5-I, M6-J, M7-J, M8-H, M9-N. Check lists are copied from the Mission 5-9 record tables.
Evidence references are validated against the M5-M9 field dictionary and the Deliverable 3 scorecard.
Usage: python3 build_coach_records_m5_m9.py <out_dir>
"""
import sys, os, json
OUT = sys.argv[1] if len(sys.argv) > 1 else "/mnt/user-data/outputs"
FD = json.load(open(os.path.join(OUT, "mission_records_field_dictionary_M5-M9.json"), encoding="utf-8"))
NR = json.load(open(os.path.join(OUT, "new_record_specs_M1E_scorecard.json"), encoding="utf-8"))
KNOWN = {r["record"]: {f["name"] for f in r["fields"]} for r in FD["records"]}
sc = NR["records"][1]
KNOWN["SCORECARD"] = {f["name"] for f in sc["header_fields"] + sc["row_fields"]}
PF, PFL = ["pass", "fix"], ["pass", "flag"]
def C(name, label, outcome, criterion, evidence, hint="", note="", active=True):
    return dict(name=name, label=label, outcome=("pass / fix" if outcome == PF else "pass / flag"), choices=outcome, criterion=criterion,
                evidence=evidence, app_hint=hint, note=note, active=active)
COMMON = [
    dict(name="confirmation_id", label="Confirmation ID", kind="readonly_text", data_type="string", required=True, rule_text="System.", auto_fill="system"),
    dict(name="submission_id", label="Submission reviewed", kind="link", data_type="string", required=True, rule_text="One confirmation per submission.", auto_fill="system"),
    dict(name="mission_id", label="Mission", kind="readonly_text", data_type="string", required=True, rule_text="M5 to M9.", auto_fill="from submission"),
    dict(name="status", label="Status", kind="select", data_type="enum", required=True, choices=["Confirmed", "Needs resubmission"], rule_text="Set by the coach after every active check is answered."),
    dict(name="coach_feedback", label="Feedback to the owner", kind="long_text", data_type="string", required=False, required_when="status = Needs resubmission",
         rule_text="Plain facts about the evidence. Required when the status is Needs resubmission. No staff names; no money figures.", scan_for_flags=True, flags=["money_figure", "private_name", "verdict_word"]),
    dict(name="resubmission_count", label="Resubmissions so far", kind="number", data_type="integer", required=True, min=0, max=1, integer=True, read_only=True,
         rule_text="0 on the first submission's confirmation, 1 on the resubmission's. System-managed.", auto_fill="system"),
    dict(name="confirmed_at", label="Confirmed at", kind="readonly_text", data_type="datetime", required=False, read_only=True, rule_text="System timestamp. Not a deadline.", auto_fill="system"),
]
REC = []
REC.append(dict(record="M5-I", mission="M5", title="Mission 5 Coach Confirmation", cardinality="1 per submission",
    reviews=["M5-A", "M5-B", "M5-C", "M5-D", "M5-E", "M5-F", "M5-G", "M5-H"], unlocks="Mission 6 opens when status = Confirmed.",
    checks=[
        C("seats_are_roles", "Seats are roles", PF, "Stranger test, no names.", ["M5-A.seat_role", "M5-A.stranger_test", "M5-C.seat_role", "M5-C.decision_owned"], "Show private-name warnings on seat fields."),
        C("one_owner_per_step", "One owner per step", PF, "No 'mainly', no 'with help from'.", ["M5-B.step", "M5-B.owning_seat", "M5-B.assisting_seats", "M5-B.owner_name_hovering"], "Show 'mainly', 'with help from' and two-seat warnings, and any step where the founder is still the real owner."),
        C("limits_clear_and_measurable", "Limits are clear and measurable", PF, "A number or a condition on every card.", ["M5-C.limit_text", "M5-C.limit_forms", "M5-C.read_aloud_done", "M5-C.hesitation_note"], "Show words with no measure ('reasonable', 'normal', 'as needed') and any square-bracket placeholder left in a limit."),
        C("escalation_is_a_condition", "Escalation is a condition", PF, "No feeling words, same answer in any seat.", ["M5-C.escalation_condition", "M5-C.escalates_to_seat", "M5-C.what_happens_next", "M5-C.two_people_test"], "Show feeling-word warnings ('if unsure', 'if risky', 'if it feels big')."),
        C("outcome_owner_on_each_card", "Outcome owner on each card", PF, "Every Seat Card names its outcome owner.", ["M5-C.outcome_owner", "M5-H.honest_audit_decision"], "Show the outcome owner on each card beside the honest audit."),
        C("handover_chosen_well", "Handover chosen well", PF, "Repeats, rule, reversible, one decision, one willing person.", ["M5-A.repeats", "M5-A.describable_as_rule", "M5-A.reversible", "M5-A.high_stakes", "M5-A.high_stakes_reason", "M5-E.handover_card_id", "M5-E.one_willing_person", "M5-D.power_over_outcome", "M5-D.willingness", "M5-D.role"], "Show the chosen card's tests and the seat holder's role. A high-stakes selection shows the owner's written reason."),
        C("seat_told_out_loud", "Seat told out loud", PF, "The seat was announced out loud, covering the five points.", ["M5-E.announced_out_loud", "M5-E.announced_date", "M5-E.five_points_covered", "M5-E.test_start_date"], "Show the announced date beside the start date."),
        C("seat_decided_without_owner", "Seat decided without the owner", PFL, "At least once, or an honest reason.", ["M5-G.decided_by", "M5-G.inside_limit", "M5-H.decided_without_owner", "M5-H.q1_seat_decided_without_me", "M5-H.status_reason"], "Show the count and the owner's reason when it is zero. A zero is a valid result, not a fix.", note="Codex acceptance sign."),
        C("overrides_logged_as_facts", "Overrides logged as facts", PFL, "Flags unlogged step-ins, back-dated entries, verdict words.", ["M5-F.override_date", "M5-F.what_i_did", "M5-F.reason", "M5-F.told_seat_holder", "M5-F.outcome", "M5-G.linked_override_id"], "Show an empty log after a week with observed decisions, back-dated entries (timestamp later than the date), and verdict words."),
        C("result_matches_log", "Result matches the log", PF, "The written result agrees with the observed decisions and override log.", ["M5-H.decisions_observed", "M5-H.overrides_logged", "M5-H.card_status", "M5-H.limit_clear_to_seat", "M5-G.result_as_fact"], "Show the counts beside the owner's written answers and the Day 1 override baseline."),
    ], notes=["P3 is not scored in this mission. Checkpoint 2 is at the end of Mission 6.", "Names appear only in M5-D name_private. Feedback must not repeat them."]))
REC.append(dict(record="M6-J", mission="M6", title="Mission 6 Coach Confirmation", cardinality="1 per submission",
    reviews=["M6-A", "M6-B", "M6-C", "M6-D", "M6-E", "M6-F", "M6-G", "M6-H", "SCORECARD (checkpoint_2)"], unlocks="Mission 7 opens when status = Confirmed and two timeline instances are on file.",
    checks=[
        C("flow_passes_three_tests", "Flow passes the three tests", PF, "One flow kept, tests answered honestly.", ["M6-A.clearly_defined", "M6-A.stabilised", "M6-A.stabilised_basis", "M6-A.evidence_gatherable", "M6-A.kept", "M6-A.m4_flow_ref"], "Show whether 'stabilised' has a basis. If the Mission 4 test did not hold it must read 'not stabilised'."),
        C("timeline_matches_records", "Timeline matches the records", PF, "Dates agree with the documents.", ["M6-C.instance_ref", "M6-C.real_instance", "M6-C.completed", "M6-D.real_date", "M6-D.date_proven", "M6-D.proof_type", "M6-D.proof_reference"], "Show each point's date beside its document reference.", note="Codex acceptance."),
        C("dates_honest", "Dates are honest", PFL, "No guessed dates. 'Not proven' used where needed.", ["M6-D.real_date", "M6-D.date_proven", "M6-D.missing_paper"], "Show a proof date changed after the session (flagged) and any date with no document."),
        C("moment_chosen_with_reason", "Moment chosen with a reason", PF, "The owner chose one of the four moments and says why.", ["M6-E.chosen_moment", "M6-E.reason", "M6-E.applied_consistently"], ""),
        C("recorded_before_earned_documented", "Recorded-before-earned documented", PF, "Documented, not judged.", ["M6-E.recorded_before_earned", "M6-E.gap_days", "M6-E.private_line", "M6-E.documenting_not_judging"], "Show the calculated result and the owner's private line (owner and coach only)."),
        C("five_hidden_costs_dated", "Five hidden costs, dated", PF, "Five or more, dated, seats named, estimates marked.", ["M6-F.cost_date", "M6-F.type", "M6-F.seat_involved", "M6-F.hours", "M6-F.is_estimate", "M6-F.where_in_accounts", "M6-F.linked_event_id", "M6-F.linked_run_id", "M6-F.linked_override_id"], "Show the row count and any row with no date, no figure, or an unmarked estimate."),
        C("energy_audit_complete", "Business Energy Audit complete", PF, "Three activities, three zones, red flags where needed.", ["M6-G.activity", "M6-G.mental", "M6-G.operational", "M6-G.emotional", "M6-G.fatigue_alert", "M6-G.rf_count", "M6-G.question_beside_score"], "Show alerts (total 9 or above) that lack red-flag answers or the written question."),
        C("commercial_decision_linked", "Commercial decision linked to a seat", PF, "Linked to a seat.", ["M6-H.seat_with_authority", "M6-H.seat_card_ref", "M6-H.inside_seat_limit", "M6-H.recorded_anywhere", "M6-H.judged_note_check"], ""),
        C("expected_figure_sealed", "Expected figure sealed", PF, "The expected figure is sealed.", ["M6-B.sealed", "M6-B.sealed_timestamp"], "Show the sealed flag and timestamp only. The coach cannot see the figure until the Mission 7 reveal.", note="Sealed from the coach too (app rule V15)."),
        C("nothing_calculated_or_fixed", "Nothing calculated or fixed", PFL, "No NPR calculated. No leak 'fixed'.", ["M6-F.fix_proposed", "M6-F.what_happened"], "Show solution-word warnings in the hidden cost entries."),
        C("scorecard_confirmed", "Checkpoint 2 scorecard confirmed", PF, "Evidence links agree with scores.", ["SCORECARD.self_score", "SCORECARD.evidence_links", "SCORECARD.coach_score", "SCORECARD.agreed_score", "SCORECARD.status"], "Show each parameter beside its linked records. Limits: P4 not above 2; P5 and P6 not above baseline."),
    ], notes=["No money figures are reviewed here. Revenue amounts do not appear before Mission 7.", "P4 note: no P4 score above 2 is possible yet."]))
REC.append(dict(record="M7-J", mission="M7", title="Mission 7 Coach Confirmation", cardinality="1 per submission",
    reviews=["M7-A", "M7-B", "M7-C", "M7-D", "M7-E", "M7-F", "M7-G", "M7-H", "M7-I"], unlocks="Mission 8 opens when status = Confirmed.",
    checks=[
        C("baseline_set_valid", "Baseline set valid", PF, "Last five in order, none skipped, or a reason.", ["M7-A.instance_no", "M7-A.completed", "M7-A.included", "M7-A.exclusion_reason", "M7-A.m6_instance_ref", "M7-A.selection_rule_confirmed", "M7-A.set_size_reason"], "Show whether the set is the last five in sequence and whether both Mission 6 instances are in it."),
        C("proofs_match_records", "Proofs match the records", PF, "The document references support each date.", ["M7-A.order_confirmation_ref", "M7-A.invoice_ref", "M7-A.bank_entry_ref", "M7-A.delivery_proof_ref", "M7-A.books_entry_ref", "M7-A.chosen_moment_proven"], ""),
        C("exclusions_correct", "Exclusions correct", PF, "Unproven instances excluded, not guessed.", ["M7-A.included", "M7-A.exclusion_reason", "M7-A.chosen_moment_proven"], "Show any exclusion outside the listed reasons (flagged)."),
        C("costs_evidenced_not_guessed", "Costs evidenced, not guessed", PF, "Estimates marked and separate.", ["M7-A.direct_cost", "M7-A.cost_evidence_refs", "M7-A.cost_complete", "M7-E.hidden_costs_estimate_part", "M7-E.estimate_share_percent"], "Show the estimate share of all costs."),
        C("distortions_complete", "Distortions complete", PF, "Three or more, three lines each, facts not causes.", ["M7-B.what_happened", "M7-B.should_have_shown_up", "M7-B.what_report_shows", "M7-B.count_in_set", "M7-B.facts_not_causes"], "Show 'because' and verdict-word warnings."),
        C("leak_counts_backed", "Leak counts backed", PF, "Every count ties to records.", ["M7-C.count", "M7-C.linked_ids", "M7-C.instances_affected", "M7-C.incident_or_pattern", "M7-C.feeling_check"], "Show counts against linked records."),
        C("impact_ranked_by_threat", "Impact ranked by threat", PF, "Patterns are ranked by threat to stability, not frequency.", ["M7-D.impact_score", "M7-D.frequency_rank", "M7-D.threat_rank", "M7-D.rank_reason"], "Show rows where the threat rank differs from the frequency rank and whether a reason is given."),
        C("calculation_correct", "Calculation correct", PF, "Arithmetic and formula.", ["M7-E.formula_text", "M7-E.total_revenue_earned", "M7-E.total_direct_costs", "M7-E.hidden_costs_evidenced", "M7-E.net_kept", "M7-E.npr_percent", "M7-E.arithmetic_checked_by_owner"], "Recompute NPR from the stored rows (confirmed formula) and show any mismatch."),
        C("three_figures_recorded", "Three figures recorded", PF, "Reported, expected and verified figures and the gaps are recorded.", ["M7-F.reported_npr", "M7-F.expected_npr", "M7-F.verified_npr", "M7-F.gap_reported_verified", "M7-F.gap_expected_verified", "M7-F.visible_reasons", "M7-F.reflection"], ""),
        C("evidence_stack_complete", "Evidence stack complete", PF, "All six records are complete, dated and consistent.", ["M7-G.record_type", "M7-G.complete", "M7-G.dated", "M7-G.consistent_with_others", "M7-G.all_pass"], ""),
        C("freeze_in_owners_words", "Freeze in the owner's words", PF, "The owner typed the declaration.", ["M7-H.freeze_declaration", "M7-H.freeze_timestamp", "M7-H.status"], "No signature check (DEC-3 extended)."),
        C("trusted_person_shared", "Shared with a trusted person", PF, "Shared with one trusted person who asked 'how do you know?'.", ["M7-I.person_type", "M7-I.share_date", "M7-I.asked_how_do_you_know", "M7-I.questions_asked"], "Show the person type (not staff, not the coach)."),
        C("nothing_fixed_changed_or_targeted", "Nothing fixed, changed or targeted", PFL, "No price, discount or cost changed; no target set.", ["M7-C.fix_parked_note", "M7-H.status"], "Show solution-word warnings in parked fix notes. There is no target field."),
        C("number_not_posted", "Number not posted", PFL, "The number is not posted anywhere public.", ["M7-I.shared_in_community"], "Must be false. The app posts nothing to the Community."),
    ], notes=["The coach reviews evidence, not whether the number is good. No check may depend on the level of the NPR.", "A genuine error found later is a dated correction note, never an edit."]))
REC.append(dict(record="M8-H", mission="M8", title="Mission 8 Coach Confirmation", cardinality="1 per submission",
    reviews=["M8-A", "M8-B", "M8-C", "M8-D", "M8-E", "M8-F", "M8-G"], unlocks="Mission 9 opens when status = Confirmed.",
    checks=[
        C("numbers_replace_vague_words", "Numbers replace vague words", PF, "At least two numbers on each record.", ["M8-B.deviation_definition", "M8-B.correction_time_number", "M8-B.escalation_threshold_number", "M8-B.numbers_count", "M8-B.vague_words_found"], "Show vague words found and numbers counted for each record.", note="Codex checkpoint."),
        C("one_seat_per_loop", "One seat per loop", PF, "Each loop has one owning seat.", ["M8-B.owner_seat", "M8-B.escalates_to_seat"], "Show 'and', 'both', 'mainly' warnings."),
        C("escalation_is_number_and_condition", "Escalation is a number and a condition", PF, "Same answer in any seat.", ["M8-B.escalation_condition", "M8-B.escalation_threshold_number", "M8-B.answer_returns_when", "M8-B.owner_may_step_in_earlier"], "Show feeling-word warnings. 'Owner may step in earlier' must be false."),
        C("evidence_is_observable", "Evidence is observable", PF, "Evidence items are checkable, not memory.", ["M8-B.evidence_items"], "Show 'I'm sure' and 'memory' warnings."),
        C("stranger_test_credible", "Stranger test credible", PF, "A stranger could follow the record.", ["M8-B.stranger_test_done", "M8-B.gaps_found", "M8-B.mistake_vague_word", "M8-B.mistake_two_owners", "M8-B.mistake_escalation_is_feeling", "M8-B.mistake_correction_sort_it_out", "M8-B.mistake_evidence_is_memory"], ""),
        C("presented_to_team", "Presented to the team", PF, "Corrections recorded.", ["M8-C.presented", "M8-C.presented_date", "M8-C.audience_seats", "M8-C.team_corrections", "M8-C.loop_owner_understood", "M8-C.changes_made_version_ref"], ""),
        C("log_is_facts", "Log is facts", PFL, "No blame, no back-dating.", ["M8-E.what_happened", "M8-E.observed_at", "M8-E.standard_broken"], "Show verdict, emotional and 'because' warnings, and back-dated entries."),
        C("corrections_closed_on_time_by_loop_owner", "Corrections closed on time by the loop owner", PF, "Each correction finished within the agreed time, with evidence.", ["M8-E.agreed_time", "M8-E.time_taken", "M8-E.within_agreed_time", "M8-E.closed", "M8-E.evidence_refs"], "Show closed-on-time counts per loop.", note="Codex acceptance."),
        C("owner_involvement_honest", "Owner involvement honest", PFL, "The owner's step-ins are logged with their reasons.", ["M8-E.owner_involved", "M8-E.owner_reason", "M8-E.part_that_failed", "M8-F.owner_involvement_count", "M8-F.owner_involvement_outside_condition"], "Show step-ins whose reason is not 'condition met'."),
        C("quiet_loops_checked", "Quiet loops checked", PF, "A loop with no deviations has been checked.", ["M8-F.quiet_loop_loops", "M8-F.quiet_loop_check", "M8-F.quiet_loop_check_evidence", "M8-D.spot_check_planned"], "Show loops with zero deviations and whether a check was written."),
        C("summary_has_counts", "Summary has counts", PF, "Each summary statement contains a count.", ["M8-F.summary_statements", "M8-F.window_honesty_note"], "Show statements with no number."),
        C("profile_evidence_backed", "Founder Dependence Profile evidence-backed", PF, "The structural improvement follows from linked records.", ["M8-G.description", "M8-G.work_class", "M8-G.category", "M8-G.seat_with_authority", "M8-G.statement_of_fact", "M8-G.structural_improvement_text", "M8-G.evidence_links"], "Show the operational share and the top recurring category."),
        C("nothing_changed_beyond_loops", "Nothing changed beyond the loops", PFL, "No price, discount or cost changed.", ["M8-B.activity", "M8-E.what_happened"], ""),
    ], notes=["No scorecard is taken in Mission 8. Checkpoint 3 is at the end of Mission 9.", "P5 note: a 5 is not possible in this programme window."]))
REC.append(dict(record="M9-N", mission="M9", title="Mission 9 Coach Confirmation", cardinality="1 per submission",
    reviews=["M9-A", "M9-B", "M9-C", "M9-D", "M9-E", "M9-F", "M9-G", "M9-H", "M9-I", "M9-J", "SCORECARD (checkpoint_3)", "M9-M (optional)"],
    unlocks="Mission 9 is the last mission. When Confirmed, the programme window ends. The award record (M9-L) is on hold and not built.",
    checks=[
        C("initiative_is_action_one_driver", "Initiative is an action with one driver", PF, "A deliberate change, one profit driver, a source record.", ["M9-B.initiative_text", "M9-B.profit_driver", "M9-B.source_record", "M9-B.source_ref", "M9-B.problem_not_initiative_check", "M9-B.one_driver_check"], "Show 'improve' and 'and' warnings."),
        C("gate_evidence_honest", "Gate evidence honest", PF, "Question 4 not rushed; a 'no' is backed by evidence.", ["M9-C.q1_evidence", "M9-C.q2_evidence", "M9-C.q3_way_back", "M9-C.q4_emotional_push", "M9-C.q4_note", "M9-C.q5_evidence", "M9-C.decision", "M9-C.stopped_by_question"], "Show a 'no' to question 4 with no note. A 'not yet' with an honest reason is a valid result."),
        C("numbers_locked_before_start", "Numbers locked before start", PF, "Starting values come from records, not memory.", ["M9-D.kind", "M9-D.name", "M9-D.starting_value_source", "M9-D.expected_direction", "M9-D.first_review", "M9-D.lock_declaration", "M9-D.lock_timestamp", "M9-F.window_start"], "Show the lock time against the window start and each starting value's source link."),
        C("foundation_cited", "Foundation cited", PF, "Anchor, flow, seat and frozen baseline are cited.", ["M9-D.anchor_ref", "M9-D.flow_ref", "M9-D.seat_ref", "M9-D.baseline_ref"], ""),
        C("rollback_trigger_checkable", "Rollback trigger checkable", PF, "A number or repeated pattern from the logs.", ["M9-E.condition_text", "M9-E.condition_number", "M9-E.condition_unit", "M9-E.decider_seat", "M9-E.rollback_means", "M9-E.locked_with_sheet"], "Show 'if things get hard' and 'if it feels wrong' warnings."),
        C("logs_are_facts", "Logs are facts", PFL, "No back-dating, no 'because', no opinion.", ["M9-G.entry_datetime", "M9-G.what_changed", "M9-G.what_i_saw", "M9-G.neutral_language_test", "M9-G.early_movement_not_proof"], "Show back-dated entries and 'dramatically', 'improved a lot', 'because' warnings."),
        C("strain_logged_honestly", "Strain logged honestly", PFL, "All six strain categories were watched and logged as they happened.", ["M9-H.entry_datetime", "M9-H.category", "M9-H.what_happened", "M9-H.occurrence_count", "M9-H.once_or_pattern", "M9-H.rollback_condition_met"], "Show category counts and whether a pattern met the rollback trigger."),
        C("nothing_rewritten", "Nothing rewritten", PF, "The locked numbers and trigger were not edited after the lock.", ["M9-J.nothing_rewritten", "M9-D.dated_notes", "M9-D.status"], "Show any attempted edit of the locked sheet.", note="Codex acceptance."),
        C("pace_decision_matches_logs", "Pace decision matches the logs", PF, "The pace decision follows the strain log.", ["M9-I.q1_strain_increased", "M9-I.q2_temporary_or_recurring", "M9-I.q4_pace_decision", "M9-I.rollback_triggered", "M9-I.evidence_refs"], ""),
        C("result_matches_locked_numbers", "Result matches the locked numbers", PF, "Each locked number is compared with what happened.", ["M9-J.per_number_rows", "M9-J.outcome", "M9-J.why_interim", "M9-J.review_point"], "Show each locked start and expected direction beside the observed value."),
        C("unexpected_learning_separate", "Unexpected learning kept separate", PF, "Not folded into the outcome and never used to explain a miss.", ["M9-J.unexpected_learning", "M9-J.learning_hidden_in_outcome_check"], ""),
        C("scorecard_confirmed", "Final scorecard confirmed", PF, "Evidence links agree with scores.", ["SCORECARD.self_score", "SCORECARD.evidence_links", "SCORECARD.coach_score", "SCORECARD.agreed_score", "SCORECARD.coach_reason", "SCORECARD.status"], "A 5 is blocked. An agreed 4 needs a written coach reason. P6 at 3 or more needs links to M9-C to M9-H."),
        C("award_check_reviewed", "Award check reviewed", PF, "Eligibility for the Axis Finisher Award is reviewed.", [], "Inactive: the award eligibility record (M9-L) is on hold and not built.", note="Inactive until M9-L is specified.", active=False),
    ], notes=["The optional Diamond interest record (M9-M) is never reviewed, scored or used in any award check.", "Falsified evidence removes award eligibility. That is a coach decision outside these checks."]))

missing = [(r["record"], c["name"], e) for r in REC for c in r["checks"] for e in c["evidence"] if e.split(".", 1)[0] not in KNOWN or e.split(".", 1)[1] not in KNOWN[e.split(".", 1)[0]]]
if missing:
    print("UNKNOWN EVIDENCE REFS:", missing); sys.exit(1)
for r in REC:
    fields = list(COMMON[:3])
    for c in r["checks"]:
        fields.append(dict(name=c["name"], label=c["label"], kind="select", data_type="enum", required=c["active"], choices=c["choices"], rule_text=c["criterion"], role="coach", active=c["active"]))
    fields += COMMON[3:]
    r["fields"] = fields; r["field_count"] = len(fields); r["active_checks"] = sum(1 for c in r["checks"] if c["active"])
RULES = [
    dict(id="K1-K11", type="reference", text="Rules K1 to K11 of coach_confirmation_records_M1-M4 apply unchanged: every active check answered; Confirmed only with no 'fix' (a 'flag' does not block it); Needs resubmission needs a 'fix' or 'flag' and feedback; the coach alone writes the record; one resubmission; the next mission stays locked until Confirmed; the coach reviews evidence, not the result; patterns view with no names."),
    dict(id="K12", type="blocking", text="The coach cannot see the sealed expected figure (M6-B) before the Mission 7 reveal. The check expected_figure_sealed uses the sealed flag and timestamp only."),
    dict(id="K13", type="rule", text="No check may depend on the level of the Net Profit Ratio. The coach reviews evidence, not whether the number is good."),
    dict(id="K14", type="rule", text="A scorecard check (M6-J, M9-N) can be 'pass' only when all six agreed_score values are set on that stage's scorecard."),
    dict(id="K15", type="rule", text="A check marked inactive (M9-N award_check_reviewed) is not shown to the coach and is not needed to save the record."),
    dict(id="K16", type="view", text="The patterns view for Missions 6 to 9 shows counts of 'fix' and 'flag' per check with no owner names and no figures."),
]
OPEN = [
    dict(id="D7-1", topic="Resubmission window, second 'fix', owner note, owner view", state="Applied", detail="D4-1 to D4-4 defaults carry over: 7 days after feedback; no second resubmission; an optional note to the coach; the owner sees status, feedback and fix/flag checks."),
    dict(id="D7-2", topic="Checks added or changed by the app", state="None", detail="Check lists are copied from the Mission tables. The only additions are hints. M9-N award_check_reviewed is inactive."),
    dict(id="D7-3", topic="Coach records and field dictionary hold", state="Lifted by your request", detail="Taken as lifting the hold for Missions 5 to 9. The award record (M9-L) stays on hold."),
]
spec = dict(version="1.0", scope="Coach confirmation records for Missions 5 to 9", status_values=["Confirmed", "Needs resubmission"],
            outcome_labels=dict(pass_fix=["Pass", "Needs fixing"], pass_flag=["Pass", "Flag"]), common_fields=COMMON, rules=RULES, open_points=OPEN, records=REC)
json.dump(spec, open(os.path.join(OUT, "coach_confirmation_records_M5-M9.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print({r["record"]: (len(r["checks"]), r["active_checks"], r["field_count"]) for r in REC}, "| evidence refs validated:", sum(len(c["evidence"]) for r in REC for c in r["checks"]))
