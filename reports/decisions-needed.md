# Open backend decisions

These recommendations are provisional. The [directory read](../plans/backend.md) can proceed while the write workflows are being designed.

| Question | Options and consequences | Recommendation | Needed before |
|---|---|---|---|
| When should the slot be held? | Holding on request blocks other players while the coach decides. Holding on acceptance allows competing requests. | Hold on acceptance, resolve competing requests atomically and show an explicit payment deadline. Response and payment windows remain open. | Scheduling and expiry jobs |
| How should broad regions map to specific servers? | The sample coach Kairo uses Asia Pacific. The picker contains Japan, South Korea and Southeast Asia. Guessing from a time zone can misrepresent where a coach plays. | Retain a broad Asia Pacific code for the demo and ask coaches for explicit supported regions before publishing live data. | Production import and matching rules |
| What does a paid session include? | Variable durations, currencies and cancellation terms affect quotes and refunds. | Start with 60-minute sessions and one explicit currency. Confirm cancellation terms, payout handling and late-payment refunds before taking payments. | Production checkout |
