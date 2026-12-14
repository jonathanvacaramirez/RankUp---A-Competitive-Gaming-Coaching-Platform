# Engineering workflow

1. Inspect the relevant code, existing changes and project notes. Preserve unrelated work. Identify what success looks like and reproduce defects before editing when feasible.
2. For substantial tasks, record acceptance criteria in docs/requirements.md and update only relevant plans. Sequence dependent tasks. Keep small fixes lightweight.
3. Use .agents/skills/implementation/SKILL.md for changes. Make routine reversible decisions yourself. Record durable trade-offs in docs/decisions.md. For material ambiguity, add options, consequences and your recommendation to reports/decisions-needed.md and ask the user directly. Continue independent work.
4. Follow .agents/skills/code-review/SKILL.md, then .agents/skills/verification/SKILL.md. Fix failures and rerun affected checks.
5. Update reports/verification.md for substantial work. Summarize outcomes, evidence and remaining risks. Keep secrets out of files and logs. Propose recurring improvements before making them permanent.
6. Only use .agents/skills/deployment/SKILL.md for requested releases or readiness checks. Local implementation alone does not authorize publishing.
