# Curriculum

## Where it stands (2026-12-28, bank version 2)

| | Before | Now | Easy / Medium / Tricky | Long-term target |
| --- | --- | --- | --- | --- |
| Java | 118 | 118 | 43 / 62 / 13 | 300 |
| Python | 31 | 83 | 48 / 27 / 8 | 250 |
| JavaScript | 27 | 83 | 46 / 31 / 6 | 250 |
| SQL | 24 | 65 | 37 / 21 / 7 | 200 |

New in this batch: 52 Python, 56 JavaScript and 41 SQL questions, and a "Conditionals & loops" topic for JavaScript, which had none. Every topic
in the three languages now has at least five questions, three of them Easy.

## Writing a question

1. **Teach one idea.** The objective says what someone will be able to do afterwards.
2. **Explain in this order:** the rule, how it applies to this code, and why the most tempting wrong answer is wrong.
3. **Make wrong options real mistakes** (off by one, mixing up `print` and `return`), not nonsense.
4. **Use everyday scenarios and small code.** Easy questions fit in about eight lines.
5. **Write it yourself.** Never copy from a course or another site.
6. **Let the machine check it.**
   - `predictPy`, `predictJs`, `predictSql`: the code shown is the code that runs.
   - `fillPy`, `fillJs`, `fillSql`: put `____` in the code. Every option is run. The right one must work, and **each wrong one must fail**, which catches
     "wrong" answers that also work.
7. **Have a person read it.** Running code proves the answer, not that the question is clear.

Run `npm run verify:questions`. Raise a question's `version` if its answer or meaning changes, and `CONTENT_VERSION` in `src/content/bank.ts` for a
big change to the curriculum. Don't reuse or delete an id that people may have answered.

## Next

1. Read this batch, and fix what testers report.
2. Next batches of 25–40: more Medium questions in Python, JavaScript and SQL, with more "spot the bug" and "choose the implementation".
3. Java: more Easy questions in its later topics.
