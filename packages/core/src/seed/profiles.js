// Sample businesses for the demo seed. Illustrative only: not real members, not real figures.
// people[0] is always the founder. Contradictions point at [personIndex, statementIndex].

const P = (fn, role, person, s1, s2) => ({ fn, role, person, statements: [s1, s2] });

export const PROFILES = {
  textiles: {
    goal: { outcome: 'I take a full week off in March and orders still leave the godown on time.', q1: 'Every order slip reaches the godown before the last pick', q1Where: 'Flow map and fix runs',
      q2: 'Order desk and billing decide without me', q2Where: 'Decision cards and override log', q3: 'I know what one bulk order really earns', q3Where: 'One order and its costs', q4: 'Two loops run while I am away', q4Where: 'Deviation log' },
    people: [
      P('Founder', 'Owner', 'Ravi', 'I approve every credit order myself because nobody else knows the retailers.', 'Most slips reach the godown by noon.'),
      P('Sales', 'Order desk', 'Suresh', 'I write the slip and wait for Ravi sir to approve the credit before sending it.', 'Some days the slips go to the godown after four, when the pick is over.'),
      P('Stores', 'Godown in-charge', 'Manoj', 'Slips reach us late in the afternoon, so we pick next morning.', 'The stock card is updated on Saturday only.'),
      P('Accounts', 'Billing', 'Latha', 'I raise the invoice only after the bale is packed and someone tells me.', 'Nobody tells me when a retailer is over the limit.'),
      P('Delivery', 'Dispatch', 'Shaji', 'The lorry is booked once all cartons are packed, not before.', 'I wait for billing before I can load.'),
      P('Sales', 'Field sales', 'Anwar', 'I promise dispatch in three days because that is what retailers want.', 'I check stock on the phone with the godown, if they pick up.'),
      P('Operations', 'Packing supervisor', 'Bindu', 'We pack what the godown sends, whenever it comes.', 'Half the waiting is for the approval to come back.')
    ],
    contradictions: [
      { a: [0, 1], b: [1, 1], conflict: 'Founder says slips reach the godown by noon; order desk says some go after four, waiting for approval.' },
      { a: [0, 0], b: [6, 1], conflict: 'Founder approves every credit order himself; packing says half the waiting is for that approval to come back.' },
      { a: [1, 0], b: [2, 0], conflict: 'Order desk waits for approval before sending the slip; godown says slips arrive too late to pick the same day.' },
      { a: [5, 0], b: [2, 1], conflict: 'Field sales promises three-day dispatch from stock; the stock record is counted only on Saturday.' },
      { a: [3, 1], b: [0, 0], conflict: 'Billing says nobody tells her about the credit limit; the founder keeps the limits in his head.' },
      { a: [4, 1], b: [3, 0], conflict: 'Dispatch waits for billing to load; billing waits for someone to tell her the bale is packed.' }
    ],
    issues: [{ title: 'Credit approval sits with one person and stops the slip', links: [0, 1, 2] }, { title: 'Nobody holds the record that sales and billing promise from', links: [3, 4, 5] }],
    anchor: { phrase: 'The credit approval step with no seat other than the founder', trace: 'Founder, order desk, packing and billing each describe work waiting on the founder’s approval.' },
    workflow: { name: 'Retail order to dispatch', link: 'Every order passes through the credit approval step named in the Anchor.', cycleDays: 9,
      documented: ['Order taken', 'Slip to godown', 'Pick and pack', 'Invoice', 'Dispatch'], real: ['Order taken', 'Credit approved', 'Slip to godown', 'Pick and pack', 'Invoice', 'Lorry booked and loaded'] },
    groups: [{ name: 'Slip waits for approval', step: 'Credit approved', events: ['Slip held three hours for approval while the founder was at the bank.', 'Two slips approved after 4 pm; picked next morning.', 'Approval asked on WhatsApp, answered next day.'] },
      { name: 'Lorry booked after packing', step: 'Lorry booked and loaded', events: ['Cartons packed by 11; lorry booked at 11, arrived at 3:30.', 'Lorry booked after billing; waited two hours.', 'Two packed orders sat overnight for a lorry.'] }],
    fix: { change: 'Order desk approves credit up to the retailer’s written limit; only orders above it go to the founder.', rejected: 'Buy a credit-scoring software and train the whole team on it.' },
    cards: { 'Order taken': ['Order desk', '₹50,000', 'per order, for retailers on the approved list', 'Order above ₹50,000, or a retailer not on the list', 'Founder'],
      'Credit approved': ['Order desk', '₹2,00,000', 'outstanding per retailer, with no invoice older than 45 days', 'Outstanding above the limit, or any invoice over 45 days', 'Founder'],
      'Slip to godown': ['Order desk', '3:30 pm', 'cut-off for same-day pick', 'Slip ready after 3:30 pm for a promised date', 'Godown in-charge'],
      'Pick and pack': ['Godown in-charge', '2 bales', 'short against the slip before calling sales', 'Short by more than 2 bales', 'Order desk'],
      'Invoice': ['Billing', '1 hour', 'from packed to invoice', 'Invoice not raised within 1 hour of packing', 'Order desk'],
      'Lorry booked and loaded': ['Dispatch', '1 day', 'ahead: book the lorry when the slip is picked', 'No lorry confirmed by 10 am on dispatch day', 'Godown in-charge'] }
  },
  spices: {
    goal: { outcome: 'Export lots pass inspection without me checking each one, and I spend Fridays with my family.', q1: 'No lot leaves the dryer short of its hours', q1Where: 'Fix runs', q2: 'Grading and drying decide inside written limits', q2Where: 'Decision cards',
      q3: 'I know the real margin on one export container', q3Where: 'One order and its costs', q4: 'One growth initiative runs without a rejected lot', q4Where: 'Strain log' },
    people: [
      P('Founder', 'Owner', 'Joseph', 'Every lot is dried properly; I check the dryer myself.', 'Rejections happen because the buyer is strict this year.'),
      P('Production', 'Dryer operator', 'Tomy', 'When two lots come the same day, the first one comes out early so the next can go in.', 'Seven hours is the rule but I am told to clear the dryer.'),
      P('Operations', 'Grader', 'Saji', 'I grade what the dryer gives me; I do not send lots back.', 'The moisture meter was not used on busy days.'),
      P('Purchase', 'Purchase', 'Biju', 'I buy when the price is right, even if two lots arrive together.', 'Nobody tells me the dryer is full.'),
      P('Production', 'Packing', 'Rosamma', 'We pack the lot as soon as grading gives the sheet.', 'Labels are printed before the grade is final.'),
      P('Delivery', 'Dispatch', 'Anil', 'The container date is fixed by the buyer weeks before.', 'Last month the container left one lot short because it was still drying.'),
      P('Accounts', 'Accounts', 'Mini', 'The rejected lots are sold locally at a lower price.', 'I do not know which lots were rushed.')
    ],
    contradictions: [
      { a: [0, 0], b: [1, 0], conflict: 'Founder says every lot is dried properly; dryer operator says the first lot comes out early when two arrive.' },
      { a: [1, 1], b: [3, 1], conflict: 'Dryer operator is told to clear the dryer; purchase says nobody tells him the dryer is full.' },
      { a: [3, 0], b: [5, 1], conflict: 'Purchase buys two lots together; the container left a lot short because it was still drying.' },
      { a: [2, 0], b: [0, 1], conflict: 'Grader grades whatever comes; founder blames the buyer for rejections.' },
      { a: [2, 1], b: [4, 1], conflict: 'The moisture record was skipped on busy days; labels are printed before the grade is final.' },
      { a: [6, 1], b: [0, 0], conflict: 'Accounts cannot tell which lots were rushed; the founder says he checks every one.' }
    ],
    issues: [{ title: 'One dryer, and no rule for which lot waits', links: [0, 1, 2] }, { title: 'No record shows which lots were rushed', links: [3, 4, 5] }],
    anchor: { phrase: 'The single dryer schedule with no minimum hours held by anyone', trace: 'Dryer, purchase, dispatch, grading and accounts each point to lots leaving the dryer early.' },
    workflow: { name: 'Pods received to lot graded', link: 'Every lot passes through the dryer schedule in the Anchor.', cycleDays: 4,
      documented: ['Pods received', 'Dried', 'Graded', 'Packed'], real: ['Pods received', 'Waiting for dryer', 'Dried', 'Moisture checked', 'Graded', 'Packed and labelled'] },
    groups: [{ name: 'Lot out of the dryer early', step: 'Dried', events: ['Lot left the dryer at five hours to make room.', 'Second lot arrived; first pulled at five and a half hours.', 'Lot pulled early for a container date.'] },
      { name: 'Moisture not checked', step: 'Moisture checked', events: ['No meter reading on the grade sheet.', 'Meter reading written after packing.', 'Busy day: grade sheet blank for moisture.'] }],
    fix: { change: 'A dryer board: each lot gets a slot and seven hours minimum; a waiting lot goes to the cool store.', rejected: 'Buy a second dryer.' },
    cards: { 'Pods received': ['Purchase', '1 lot', 'per day when the dryer board is full', 'A second lot offered on a full day', 'Founder'],
      'Waiting for dryer': ['Dryer operator', '24 hours', 'in the cool store before drying', 'Any lot waiting more than 24 hours', 'Founder'],
      'Dried': ['Dryer operator', '7 hours', 'minimum per lot, recorded on the board', 'Any request to pull a lot before 7 hours', 'Founder'],
      'Moisture checked': ['Grader', '11%', 'moisture maximum on the meter', 'Any reading above 11%', 'Dryer operator'],
      'Graded': ['Grader', '8 mm', 'size line for the export grade', 'More than 5% of pods under the line', 'Founder'],
      'Packed and labelled': ['Packing', '1 label run', 'printed only after the grade sheet is signed', 'No signed grade sheet at packing', 'Grader'] },
    order: { ref: 'Container 2026-07, lot 214', invoiceNo: 'EXP/214', revenue: 1860000, step: 'Grade sheet signed and lot packed' },
    costs: [{ what: 'Cardamom pods, 1,200 kg', amount: 1320000, hidden: 'No' }, { what: 'Dryer fuel and power', amount: 46000, hidden: 'No' }, { what: 'Re-drying a rushed lot', amount: 18500, hidden: 'Yes' },
      { what: 'Cool store rent', amount: 9000, hidden: 'Yes' }, { what: 'Transport to port', amount: 52000, hidden: 'No' }, { what: 'Festival bonus paid this month', amount: 60000, hidden: 'No', exclude: 'Yes', excludeReason: 'Annual bonus paid in this month; not caused by this order.' }],
    margin: { decision: 'Accepted a buyer’s request to pack in 5 kg bags instead of 10 kg.', effect: 'More bags and labour per kilo' },
    gap: { report: 'The monthly report shows drying cost as fuel only.', reality: 'Re-drying rushed lots costs fuel and a lost day each time.', explained: 'Re-drying is booked under general fuel, so the report never shows it.' },
    leaks: [{ name: 'Rushed lots re-dried', recurrence: 5, share: 20, delayedInvoice: 'Yes', delays: 'The container date and the invoice', distortion: 'MEDIUM', costIdx: [2, 3] },
      { name: 'Extra packing on small bags', recurrence: 3, share: 8, delayedInvoice: 'No', delays: 'Packing finish by half a day', distortion: 'LOW', costIdx: [] }],
    loops: [{ signal: 'Lots under seven hours', leak: 0, seat: 'Dryer operator', lagDays: 2, reviewDay: 'Monday', windowDays: 3 }, { signal: 'Moisture above line', leak: 0, seat: 'Grader', lagDays: 1, reviewDay: 'Thursday', windowDays: 2 }],
    initiative: { change: 'Take a second export buyer at one container a month.', leak: 0, indicator: 'Lots under seven hours per week', lagWeeks: 4, hypothesis: 'With the dryer board holding, a second container adds volume without rushed lots.', rollback: 'Pause the second buyer for a month if any week shows two rushed lots.' }
  },
  interiors: {
    goal: { outcome: 'Kitchens hand over on the promised day and I stop visiting every site.', q1: 'No cutting starts on an unsigned drawing', q1Where: 'Fix runs', q2: 'Site supervisors decide within limits', q2Where: 'Decision cards',
      q3: 'I know what one kitchen really earns', q3Where: 'One order and its costs', q4: 'Two loops run on their own', q4Where: 'Deviation log' },
    people: [
      P('Founder', 'Owner', 'Gayathri', 'Our drawings are final before cutting starts.', 'Delays come from clients changing their minds.'),
      P('Operations', 'Designer', 'Rajesh', 'I send a revision as soon as the client asks.', 'Site does not tell me what is already cut.'),
      P('Production', 'Site supervisor', 'Deepak', 'We cut from the drawing we have that morning.', 'Last week we cut twice for the same unit.'),
      P('Purchase', 'Purchase', 'Sunil', 'I order hardware from the first drawing.', 'Returns happen when the drawing changes after I order.'),
      P('Accounts', 'Accounts', 'Reshma', 'Milestone invoices go when the site says a stage is done.', 'Nobody tells me a stage is done until the client asks.'),
      P('Production', 'Carpenter lead', 'Babu', 'Half my week is redoing cuts after changes.', 'I do not see the revision number.'),
      P('Customer service', 'Client coordinator', 'Anu', 'Clients ask for changes because they see the drawing late.', 'I send the drawing after cutting has started.')
    ],
    contradictions: [
      { a: [0, 0], b: [2, 1], conflict: 'Founder says drawings are final before cutting; site cut twice for the same unit.' },
      { a: [1, 0], b: [5, 1], conflict: 'Designer sends revisions at once; the carpenter never sees the revision number.' },
      { a: [2, 0], b: [6, 1], conflict: 'Site cuts from the morning drawing; the client sees the drawing only after cutting starts.' },
      { a: [3, 0], b: [3, 1], conflict: 'Purchase orders from the first drawing; returns happen when it changes after the order.' },
      { a: [4, 1], b: [2, 0], conflict: 'Accounts is not told a stage is done; site never records stage completion.' },
      { a: [0, 1], b: [6, 0], conflict: 'Founder blames clients for changes; the coordinator says clients see the drawing late.' }
    ],
    issues: [{ title: 'Drawings change after cutting starts', links: [0, 1, 2] }, { title: 'No signed record of what stage is done', links: [3, 4, 5] }],
    anchor: { phrase: 'The drawing revision with no site sign-off before cutting', trace: 'Founder, design, site, carpentry and the coordinator each describe cutting on an unsigned revision.' },
    workflow: { name: 'Kitchen drawing to cut list', link: 'Every kitchen passes through the drawing revision in the Anchor.', cycleDays: 10,
      documented: ['Drawing approved', 'Cut list', 'Cutting', 'Fitting'], real: ['Drawing issued', 'Client sees drawing', 'Cut list made', 'Cutting', 'Revision arrives', 'Fitting'] },
    groups: [{ name: 'Cut before sign-off', step: 'Cutting', events: ['Cutting started on revision B; revision C came next day.', 'Corner unit cut twice.', 'Shutters cut before the client confirmed handles.'] },
      { name: 'Hardware ordered early', step: 'Cut list made', events: ['Hinges ordered from revision A.', 'Wrong drawer channels returned.', 'Handles ordered before finish chosen.'] }],
    fix: { change: 'No cutting starts until the site supervisor signs the drawing revision on the cut list.', rejected: 'Hire a project manager for every site.' },
    cards: { 'Drawing issued': ['Designer', '1 revision', 'issued per day, numbered', 'A second change request the same day', 'Founder'], 'Client sees drawing': ['Client coordinator', '2 days', 'for the client to confirm', 'No confirmation in 2 days', 'Founder'],
      'Cut list made': ['Site supervisor', '1 cut list', 'per signed revision', 'Cut list without a signed revision', 'Designer'], 'Cutting': ['Carpenter lead', '0 cuts', 'on an unsigned revision', 'Any request to cut unsigned', 'Site supervisor'],
      'Revision arrives': ['Designer', '₹5,000', 'rework cost before the founder is told', 'Rework above ₹5,000', 'Founder'], 'Fitting': ['Site supervisor', '1 day', 'slip on the fitting plan', 'Slip above 1 day', 'Founder'] },
    order: { ref: 'Kitchen, Thalassery flat 4B', invoiceNo: 'DI/26/041', revenue: 485000, step: 'Fitting signed off by the client' },
    costs: [{ what: 'Boards and laminate', amount: 182000, hidden: 'No' }, { what: 'Hardware', amount: 64000, hidden: 'No' }, { what: 'Recut corner unit', amount: 14500, hidden: 'Yes' }, { what: 'Hinge return and courier', amount: 3200, hidden: 'Yes' }, { what: 'Carpenter wages', amount: 96000, hidden: 'No' }],
    margin: { decision: 'Agreed to change handle finish after cutting.', effect: 'Shutter recut and two extra days' },
    gap: { report: 'The project sheet shows hardware at the quoted price.', reality: 'Returns and couriers added to hardware cost.', explained: 'Returns are paid from petty cash and never reach the sheet.' },
    leaks: [{ name: 'Recuts after revisions', recurrence: 4, share: 15, delayedInvoice: 'Yes', delays: 'The fitting milestone invoice', distortion: 'MEDIUM', costIdx: [2] }, { name: 'Hardware returns', recurrence: 3, share: 5, delayedInvoice: 'No', delays: 'Fitting by a day', distortion: 'LOW', costIdx: [3] }],
    loops: [{ signal: 'Cuts on unsigned revisions', leak: 0, seat: 'Site supervisor', lagDays: 1, reviewDay: 'Monday', windowDays: 2 }, { signal: 'Hardware returns', leak: 1, seat: 'Purchase', lagDays: 3, reviewDay: 'Thursday', windowDays: 3 }]
  },
  dental: {
    goal: { outcome: 'The clinic fills its chairs without me chasing patients, and I leave by seven.', q1: 'Every patient leaves with a booked next sitting', q1Where: 'Fix runs', q2: 'The front desk and assistants decide inside limits', q2Where: 'Decision cards', q3: 'I know what a crown really earns', q3Where: 'One order and its costs', q4: 'No-shows are reviewed weekly without me', q4Where: 'Deviation log' },
    people: [
      P('Founder', 'Dentist and owner', 'Meera', 'Patients book their next sitting before they leave.', 'No-shows are patients being careless.'),
      P('Customer service', 'Front desk', 'Priya', 'The chairside slip says call later, so I wait for the patient to call.', 'Reminders go only when I have time.'),
      P('Operations', 'Chairside assistant', 'Anu', 'I write the next sitting on the slip but I do not book it.', 'The front desk is busy when patients walk out.'),
      P('Operations', 'Second assistant', 'Shiny', 'Trays for tomorrow are made while the last patient waits.', 'Nobody tells us which sittings are second sittings.'),
      P('Purchase', 'Lab coordinator', 'Ravi', 'Lab work returns late, so fittings move.', 'Patients are not told the fitting moved.'),
      P('Accounts', 'Billing', 'Asha', 'I bill the first sitting only.', 'Second sittings are billed whenever the patient comes.'),
      P('HR and admin', 'Clinic manager', 'Joby', 'We have no list of patients with an open treatment.', 'The appointment book is checked only on Monday.')
    ],
    contradictions: [
      { a: [0, 0], b: [2, 0], conflict: 'Founder says patients book before leaving; the assistant writes the date on a slip and does not book it.' },
      { a: [1, 0], b: [2, 1], conflict: 'Front desk waits for the patient to call; the patient walks out while the desk is busy.' },
      { a: [1, 1], b: [6, 1], conflict: 'Reminders go when the desk has time; the book is checked only on Monday.' },
      { a: [4, 1], b: [0, 1], conflict: 'Patients are not told the fitting moved; the founder calls no-shows careless.' },
      { a: [3, 1], b: [6, 0], conflict: 'Assistants are not told which are second sittings; there is no list of open treatments.' },
      { a: [5, 1], b: [1, 0], conflict: 'Second sittings are billed whenever the patient comes; the desk waits for them to call.' }
    ],
    issues: [{ title: 'The next sitting is decided at the chair but booked by nobody', links: [0, 1, 2] }, { title: 'No list of open treatments', links: [3, 4, 5] }],
    anchor: { phrase: 'The next-sitting booking with no seat at the chair', trace: 'Founder, desk, assistants and the manager each describe the next sitting left unbooked.' },
    workflow: { name: 'First sitting to booked second sitting', link: 'Every treatment passes through the next-sitting booking in the Anchor.', cycleDays: 7,
      documented: ['First sitting', 'Next sitting booked', 'Reminder', 'Second sitting'], real: ['First sitting', 'Slip written at chair', 'Slip carried to desk', 'Next sitting booked', 'Reminder', 'Second sitting'] },
    groups: [{ name: 'Left without booking', step: 'Next sitting booked', events: ['Patient left with a call-later slip.', 'Desk busy; patient left unbooked.', 'Slip found in the tray next morning.'] },
      { name: 'No reminder sent', step: 'Reminder', events: ['Crown fitting patient got no reminder.', 'Reminder list not made on a busy day.', 'Reminder sent after the time.'] }],
    fix: { change: 'The assistant books the next sitting in the shared book before the patient stands up.', rejected: 'Buy a clinic management system with automatic reminders.' },
    cards: { 'First sitting': ['Dentist', '2 sittings', 'planned per treatment', 'A plan needing more than 2 sittings', 'Founder'], 'Slip written at chair': ['Chairside assistant', '1 slip', 'per patient with a date', 'No date on the slip', 'Dentist'],
      'Slip carried to desk': ['Chairside assistant', '0 slips', 'left in the tray at close', 'Any slip in the tray at close', 'Clinic manager'], 'Next sitting booked': ['Chairside assistant', '10 minutes', 'from chair to booked', 'Patient leaves unbooked', 'Clinic manager'],
      'Reminder': ['Front desk', '1 day', 'before every second sitting', 'Reminder not sent by 6 pm the day before', 'Clinic manager'], 'Second sitting': ['Dentist', '15 minutes', 'late start before the patient is told', 'Running late more than 15 minutes', 'Front desk'] }
  },
  hardware: {
    goal: { outcome: 'Contractor dues are collected on time and I stop spending afternoons on the phone.', q1: 'Credit is approved by the credit desk only', q1Where: 'Fix runs', q2: 'The credit desk decides within limits', q2Where: 'Decision cards', q3: 'I know what one contractor order earns', q3Where: 'One order and its costs', q4: 'Dues are reviewed weekly without me', q4Where: 'Deviation log' },
    people: [
      P('Founder', 'Owner', 'Arjun', 'Only regular contractors get credit.', 'The credit desk calls every due weekly.'),
      P('Sales', 'Counter sales', 'Biju', 'When the credit desk phone is busy, I write the bill as credit.', 'Contractors ask for credit at the counter.'),
      P('Accounts', 'Credit desk', 'Sree', 'I also cover the counter, so calls happen when it is quiet.', 'The dues list is printed on the first of the month.'),
      P('Stores', 'Stores', 'Vinod', 'Fittings are entered on the bin card the next day.', 'The counter sells from the bin card.'),
      P('Delivery', 'Delivery', 'Raju', 'The tempo goes three times to one site when bills come at different times.', 'I wait for the last bill of the day.'),
      P('Sales', 'Contractor sales', 'Faisal', 'I promise credit to keep the contractor.', 'Nobody tells me who is over the limit.'),
      P('Accounts', 'Accounts', 'Mini', 'Three June invoices passed 45 days.', 'The call book was empty for two weeks.')
    ],
    contradictions: [
      { a: [0, 0], b: [1, 0], conflict: 'Founder says only regulars get credit; the counter writes credit bills when the credit desk phone is busy.' },
      { a: [0, 1], b: [2, 0], conflict: 'Founder says dues are called weekly; the credit desk calls only when the counter is quiet.' },
      { a: [5, 1], b: [2, 1], conflict: 'Sales is not told who is over the limit; the dues list is printed once a month.' },
      { a: [6, 1], b: [0, 1], conflict: 'The call book was empty for two weeks; the founder believes calls are weekly.' },
      { a: [3, 0], b: [3, 1], conflict: 'Fittings reach the bin card next day; the counter sells from the bin card.' },
      { a: [4, 0], b: [1, 1], conflict: 'Delivery makes three trips to one site; contractors add items at the counter all day.' }
    ],
    issues: [{ title: 'Credit is given at the counter without the credit desk', links: [0, 2, 5] }, { title: 'Dues are followed up only when the counter is quiet', links: [1, 3, 4] }],
    anchor: { phrase: 'The credit desk seat shared with the counter', trace: 'Founder, counter, credit desk, sales and accounts each describe credit and calls slipping when the counter is busy.' },
    workflow: { name: 'Contractor credit bill to payment', link: 'Every credit bill passes the credit desk seat in the Anchor.', cycleDays: 14,
      documented: ['Bill raised', 'Credit approved', 'Delivered', 'Due called', 'Paid'], real: ['Bill raised at counter', 'Credit written', 'Delivered', 'Dues list printed', 'Due called', 'Paid'] },
    groups: [{ name: 'Credit without approval', step: 'Credit written', events: ['Credit bill with no approval slip.', 'New contractor given credit at the counter.', 'Credit over limit, no slip.'] },
      { name: 'Due not called', step: 'Due called', events: ['No calls logged that week.', 'Invoice passed 45 days without a call.', 'Call book blank on a busy day.'] }],
    fix: { change: 'The credit desk stops covering the counter from 10 am to noon; credit approvals and due calls happen in that slot.', rejected: 'Hire a full-time collections agent.' }
  },
  bakery: {
    goal: { outcome: 'Make the café more profitable and get better staff ownership.', q1: 'Better mornings', q2: 'More sales', q3: 'Less waste', q4: 'Happier staff' },
    people: [
      P('Founder', 'Owner', 'Divya', 'The bake list is clear every morning.', 'Staff do not take ownership.'),
      P('Production', 'Head baker', 'Thomas', 'The bake list goes up at seven, after we have started.', 'We bake what sold yesterday.'),
      P('Sales', 'Counter', 'Neethu', 'We run out of the morning items by nine.', 'Nobody tells the bakers what ran out.'),
      P('Purchase', 'Purchase', 'Sajan', 'Flour is ordered when the bags are almost empty.', 'I do not see the bake list.'),
      P('Delivery', 'Delivery', 'Akhil', 'Café orders go out late on Mondays.', 'I load whatever is ready.'),
      P('Operations', 'Café supervisor', 'Remya', 'The display is half empty at nine.', 'Bakers start before the list.')
    ],
    contradictions: [
      { a: [0, 0], b: [1, 0], conflict: 'Founder says the bake list is clear; the baker says it goes up after they start.' },
      { a: [2, 1], b: [1, 1], conflict: 'Counter says nobody tells the bakers what ran out; bakers bake what sold yesterday.' },
      { a: [3, 1], b: [0, 0], conflict: 'Purchase never sees the bake list the founder says is clear.' }
    ],
    issues: [{ title: 'The bake list arrives after baking starts', links: [0, 1, 2] }]
  },
  logistics: {
    goal: { outcome: 'Trucks come back loaded and I stop taking calls at night.', q1: 'Return loads booked before the truck leaves', q2: 'Dispatch decides within limits', q3: 'I know what one trip earns', q4: 'Empty returns reviewed weekly' },
    people: [
      P('Founder', 'Owner', 'Sanjay', 'Every truck has a return load booked.', 'Drivers do not plan.'),
      P('Operations', 'Dispatcher', 'Rahul', 'Return loads are booked after the truck reaches Coimbatore.', 'Brokers call me at night.'),
      P('Delivery', 'Driver', 'Kumar', 'I wait a day for a return load.', 'Nobody tells me if a load is booked.'),
      P('Accounts', 'Accounts', 'Leela', 'Empty returns are not marked in the trip sheet.', 'I find out from the diesel bill.'),
      P('Sales', 'Sales', 'Vivek', 'I sell outbound loads only.', 'Return loads are dispatch’s job.'),
      P('HR and admin', 'Office', 'Jincy', 'Brokers have only the owner’s number.', 'Calls after eight go to voicemail.')
    ],
    contradictions: []
  }
};
