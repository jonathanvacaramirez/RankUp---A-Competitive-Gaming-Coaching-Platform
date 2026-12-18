# Open backend decisions

These recommendations are provisional. The [local pilot](../plans/backend.md) uses test payments only.

| Question | Options and consequences | Recommendation | Needed before |
|---|---|---|---|
| How should broad regions map to specific servers? | The sample coach Kairo uses Asia Pacific. The picker contains Japan, South Korea and Southeast Asia. Guessing from a time zone can misrepresent where a coach plays. | Retain a broad Asia Pacific code for the demo and ask coaches for explicit supported regions before publishing live data. | Production import and matching rules |
| What does a paid session include? | Variable durations, currencies and cancellation terms affect quotes and refunds. | Sessions are 60 minutes. Retain USD for the pilot. Confirm cancellation terms and payout handling before taking live payments. Late payments receive automatic full refunds. | Production checkout |
