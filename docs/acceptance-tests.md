# Acceptance tests

`npm test` runs 28 automated tests against the sample data, which is built through the same functions the screens call. Tests 1 to 10 are the Mission 01 acceptance tests. Test 11, NPR truncation, is in `npr.test.js`.

| # | Mission 01 test | File | What it proves |
|---|---|---|---|
| 1 | Member A cannot see Member B's data | `acceptance.test.js` | Every member function refuses another member's records (check 3), and the refusal is audited |
| 2 | A coach sees only assigned members | `acceptance.test.js` | Dashboard, member file, screens and NPR refuse an unassigned member |
| 3 | A Cluster partner cannot open a financial row or file, even with a direct link | `acceptance.test.js` | The financial wall on `openFile`, `npr` and the screens; raw logs only for co-run interviews |
| 4 | The CA upload reads nothing back, rejects bad codes and files, and slows repeated tries | `acceptance.test.js` | Single-use codes, type and magic-byte checks, a 10 MB limit, throttling, the holding list |
| 5 | No role, Admin included, can set a status | `acceptance.test.js` | No function takes a status; the ladder moves only through its actions |
| 6 | No role can delete anything | `acceptance.test.js` | No delete function exists; the store has no delete method |
| 7 | The store cannot be read directly | `acceptance.test.js` | Unknown functions are refused; the browser has only `call()` |
| 8 | The board shows no private data | `acceptance.test.js` | "Member NN" without consent; points only |
| 9 | The member home fits the phone | `acceptance.test.js` | At most three attention lines; only the member's own data |
| 10 | Points never change a certification or a seal | `acceptance.test.js` | Holds and releases leave statuses alone |
| 11 | NPR is cut, never rounded | `npr.test.js` | BigInt division to hundredths |

Further tests cover the NPR chain (`npr.test.js`): money parsing, result words, adjusted profit, chain credit and reset, and no posting before the CA statement. Others cover the ladder, gates, integrity holds and habit points (`ladder-gates.test.js`), and the web-app functions `me`, `steps` and linked-field options (`screens.test.js`).

## By hand, in a browser

The web app was walked in headless Chrome at 1280 px and 390 px. The walk covered every route for every role, against both the local API server and the demo build, with no page errors. These flows were scripted and passed:

1. **Member logs an interview.** The member logs an interview, and locking is refused until a verbatim sentence is logged. After the sentence, Lock works.
2. **Member adds a contradiction.** The system suggests a structural absence and direction from the conflict text.
3. **Member answers the Monday bandwidth check.**
4. **CA uploads a statement.** A wrong code is kept on the Admin holding list, and the CA is told so. The right code is accepted. The coach then enters the CA-confirmed figure and the baseline posts.
5. **Coach reviews.** The coach starts a review and marks four passes, and the result shows Meets standard. Ticking both Strong statements changes it to Strong. Certify adds 15 points.
6. **Coach decides a gate.** The blind call comes first. Pass is blocked before the earliest date. Not yet needs a reason.
7. **Cluster partner confirms a witnessed fix run.**
8. **Member costs an order.** The member attaches evidence to an order, and the Flow Profit Ratio panel updates.

To repeat them on a deployed project, sign in as each role and follow the same steps.
