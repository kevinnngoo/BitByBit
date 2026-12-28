import { fillSql, predictSql, type SqlTable } from "./helpers";
import type { QuestionInput } from "./schema";

/**
 * Beginner SQL, batch 1 (December 2026). Each explanation gives the rule, applies it to this
 * data, and says why the most tempting wrong answer is wrong.
 */

const books: SqlTable = {
  name: "books",
  columns: ["id integer", "title text", "genre text", "price integer"],
  rows: [
    [1, "Dune", "scifi", 12],
    [2, "Emma", "classic", 8],
    [3, "Ubik", "scifi", 9],
    [4, "Ulysses", "classic", 15],
  ],
};

const pets: SqlTable = {
  name: "pets",
  columns: ["name text", "kind text", "age integer"],
  rows: [
    ["Rex", "dog", 5],
    ["Milo", "cat", null],
    ["Luna", "cat", 2],
  ],
};

const sales: SqlTable = {
  name: "sales",
  columns: ["id integer", "shop text", "amount integer"],
  rows: [
    [1, "north", 10],
    [2, "north", 30],
    [3, "south", 20],
    [4, "north", 5],
  ],
};

const authors: SqlTable = {
  name: "authors",
  columns: ["id integer", "name text"],
  rows: [
    [1, "Ana"],
    [2, "Ben"],
    [3, "Cy"],
  ],
};

const posts: SqlTable = {
  name: "posts",
  columns: ["id integer", "author_id integer", "title text"],
  rows: [
    [10, 1, "Hello"],
    [11, 1, "Joins"],
    [12, 2, "Tips"],
  ],
};

const tasks: SqlTable = {
  name: "tasks",
  columns: ["id integer", "title text", "done boolean"],
  rows: [
    [1, "Write", true],
    [2, "Test", false],
    [3, "Ship", false],
  ],
};

export const SQL_QUESTIONS_2: QuestionInput[] = [
  // SELECT & WHERE ------------------------------------------------------------
  predictSql({
    id: "sql-where-number", topic: "sql-select", subtopic: "WHERE", difficulty: 1, tables: [books],
    query: `SELECT title FROM books
WHERE price > 9
ORDER BY id;`,
    options: ["Dune\nUlysses", "Dune\nUbik\nUlysses", "Emma\nUbik", "Ulysses"], correct: 0,
    explanation: "WHERE keeps only the rows for which the condition is true. 12 and 15 are over 9. Ubik costs exactly 9, and 9 > 9 is false, so it's left out. Use >= to include the limit itself.",
    objective: "Filter rows with WHERE, and choose between > and >=.", tags: ["WHERE"],
  }),
  predictSql({
    id: "sql-select-columns", topic: "sql-select", subtopic: "columns", difficulty: 1, tables: [books],
    query: `SELECT title, price FROM books
WHERE id = 2;`,
    options: ["Emma|8", "2|Emma|classic|8", "Emma", "8|Emma"], correct: 0,
    explanation: "SELECT chooses the columns, in the order you list them, and WHERE chooses the rows. Here that's title then price, for the one row with id 2. You can filter on a column, like id, without showing it. SELECT * would show all four.",
    objective: "Know that SELECT picks columns and WHERE picks rows.", tags: ["SELECT"],
  }),
  predictSql({
    id: "sql-where-text", topic: "sql-select", subtopic: "WHERE", difficulty: 1, tables: [books],
    query: `SELECT COUNT(*) AS n FROM books
WHERE genre = 'Classic';`,
    options: ["0", "2", "4", "Error"], correct: 0,
    explanation: "Comparing text with = is case-sensitive in PostgreSQL. The table stores 'classic' with a small c, so nothing equals 'Classic' and the count is 0. There's no error, just no matches. LOWER(genre) = 'classic' ignores case.",
    objective: "Know that text comparisons are case-sensitive in PostgreSQL.", tags: ["WHERE", "case"],
  }),
  fillSql({
    id: "sql-quotes-text", topic: "sql-select", subtopic: "quotes", difficulty: 1,
    prompt: "Which condition finds the two scifi books?",
    tables: [books],
    query: `SELECT title FROM books
WHERE ____
ORDER BY id;`,
    options: ["genre = 'scifi'", "genre = \"scifi\"", "genre = scifi", "genre == 'scifi'"], correct: 0, expected: "Dune\nUbik",
    explanation: "Text values go in single quotes. Double quotes, or no quotes, make PostgreSQL look for a column called scifi, and there isn't one, so you get an error. SQL also compares with a single =, unlike most programming languages.",
    objective: "Put text values in single quotes and compare with =.", tags: ["quotes"],
  }),
  predictSql({
    id: "sql-between", topic: "sql-select", subtopic: "BETWEEN", difficulty: 1, tables: [books],
    query: `SELECT title FROM books
WHERE price BETWEEN 8 AND 12
ORDER BY price;`,
    options: ["Emma\nUbik\nDune", "Ubik", "Emma\nUbik", "Ubik\nDune"], correct: 0,
    explanation: "BETWEEN includes both ends, so it means price >= 8 AND price <= 12. That keeps 8, 9 and 12. If you expect the ends to be left out, you'd wrongly choose only Ubik.",
    objective: "Know that BETWEEN includes both ends.", tags: ["BETWEEN"],
  }),
  predictSql({
    id: "sql-distinct", topic: "sql-select", subtopic: "DISTINCT", difficulty: 1, tables: [books],
    query: `SELECT DISTINCT genre FROM books
ORDER BY genre;`,
    options: ["classic\nscifi", "classic\nclassic\nscifi\nscifi", "scifi\nclassic", "2"], correct: 0,
    explanation: "Without DISTINCT you'd get one row per book, so each genre would appear twice. DISTINCT removes repeated result rows, leaving each genre once. It gives the values, not how many there are: that's COUNT(DISTINCT genre).",
    objective: "Remove repeated rows with DISTINCT.", tags: ["DISTINCT"],
  }),
  predictSql({
    id: "sql-and-or-simple", topic: "sql-select", subtopic: "AND / OR", difficulty: 1, tables: [books],
    query: `SELECT title FROM books
WHERE genre = 'scifi' AND price < 10;`,
    options: ["Ubik", "Dune\nUbik", "Emma\nUbik", "Dune\nEmma\nUbik"], correct: 0,
    explanation: "With AND, a row must pass both tests. Dune is scifi but costs 12. Emma is under 10 but is a classic. Only Ubik is both. With OR, one test would be enough and you'd get all three.",
    objective: "Use AND when a row must pass every test.", tags: ["AND"],
  }),
  predictSql({
    id: "sql-computed-column", topic: "sql-select", subtopic: "expressions", difficulty: 2, tables: [books],
    query: `SELECT title, price * 2 AS double_price
FROM books
WHERE price * 2 > 20
ORDER BY double_price;`,
    options: ["Dune|24\nUlysses|30", "Dune|12\nUlysses|15", "Ulysses|30\nDune|24", "Error"], correct: 0,
    explanation: "You can calculate in SELECT and name the result with AS. ORDER BY can use that name, but WHERE can't, because WHERE runs before SELECT works out its columns. That's why the calculation is repeated there.",
    objective: "Know that WHERE can't use a name created in SELECT.", tags: ["AS", "order of evaluation"],
  }),

  // NULL -----------------------------------------------------------------------------
  predictSql({
    id: "sql-is-null", topic: "sql-null", subtopic: "IS NULL", difficulty: 1, tables: [pets],
    query: `SELECT name FROM pets
WHERE age IS NULL;`,
    options: ["Milo", "Nothing (no rows)", "Rex\nLuna", "NULL"], correct: 0,
    explanation: "NULL means \"unknown\", and IS NULL is how you ask for it. Milo's age is missing, so Milo is returned. Writing age = NULL would find nothing, because comparing anything with an unknown is never true.",
    objective: "Find missing values with IS NULL.", tags: ["NULL"],
  }),
  predictSql({
    id: "sql-null-greater", topic: "sql-null", subtopic: "comparisons", difficulty: 1, tables: [pets],
    query: `SELECT name FROM pets
WHERE age > 1
ORDER BY name;`,
    options: ["Luna\nRex", "Luna\nMilo\nRex", "Rex", "Error"], correct: 0,
    explanation: "WHERE keeps rows only when the condition is true. Milo's age is unknown, so \"is it over 1?\" is unknown too, and the row is left out without any warning. Add OR age IS NULL if you want those rows as well.",
    objective: "Expect rows with NULL to drop out of comparisons.", tags: ["NULL", "WHERE"],
  }),
  predictSql({
    id: "sql-null-arithmetic", topic: "sql-null", subtopic: "arithmetic", difficulty: 1, tables: [pets],
    query: `SELECT name, age + 1 AS next_age FROM pets
WHERE kind = 'cat'
ORDER BY name;`,
    options: ["Luna|3\nMilo|NULL", "Luna|3\nMilo|1", "Luna|3", "Error"], correct: 0,
    explanation: "Any calculation with NULL gives NULL: an unknown age plus one is still unknown. SQL doesn't treat it as 0, so you don't get 1. If a missing value should count as zero, say so: COALESCE(age, 0) + 1.",
    objective: "Know that arithmetic with NULL gives NULL.", tags: ["NULL", "COALESCE"],
  }),
  predictSql({
    id: "sql-null-vs-empty", topic: "sql-null", subtopic: "empty text", difficulty: 2,
    tables: [{ name: "contacts", columns: ["name text", "phone text"], rows: [["Ana", "555"], ["Ben", ""], ["Cy", null]] }],
    query: `SELECT name FROM contacts
WHERE phone IS NOT NULL
ORDER BY name;`,
    options: ["Ana\nBen", "Ana", "Ana\nBen\nCy", "Cy"], correct: 0,
    explanation: "Empty text is a real value: Ben's phone is known to be ''. NULL means nothing was recorded at all. So Ben passes IS NOT NULL and only Cy is left out. To skip both, use phone <> '', which is never true for NULL.",
    objective: "Tell empty text apart from NULL.", tags: ["NULL", "empty string"],
  }),

  // ORDER BY & LIMIT ----------------------------------------------------------------------
  predictSql({
    id: "sql-order-default", topic: "sql-sorting", subtopic: "ORDER BY", difficulty: 1, tables: [books],
    query: `SELECT title FROM books
ORDER BY price;`,
    options: ["Emma\nUbik\nDune\nUlysses", "Ulysses\nDune\nUbik\nEmma", "Dune\nEmma\nUbik\nUlysses", "8\n9\n12\n15"], correct: 0,
    explanation: "ORDER BY sorts from smallest to largest unless you add DESC. You can sort by a column you don't show: only titles appear, in price order. Without ORDER BY, the database can return rows in any order.",
    objective: "Know that ORDER BY goes from low to high by default.", tags: ["ORDER BY"],
  }),
  fillSql({
    id: "sql-most-expensive", topic: "sql-sorting", subtopic: "LIMIT", difficulty: 1,
    prompt: "Which ending returns only the most expensive book?",
    tables: [books],
    query: `SELECT title FROM books
____;`,
    options: ["ORDER BY price DESC LIMIT 1", "ORDER BY price LIMIT 1", "LIMIT 1 ORDER BY price DESC", "ORDER BY title DESC LIMIT 2"], correct: 0, expected: "Ulysses",
    explanation: "Sort so the row you want comes first, then keep one. The most expensive comes first only with DESC; without it you get the cheapest, Emma. LIMIT is always written after ORDER BY, so the other way round is a syntax error.",
    objective: "Get the top row with ORDER BY … DESC LIMIT 1.", tags: ["ORDER BY", "LIMIT"],
  }),
  predictSql({
    id: "sql-order-text-numbers", topic: "sql-sorting", subtopic: "text order", difficulty: 2,
    tables: [{ name: "rooms", columns: ["number text"], rows: [["9"], ["10"], ["2"]] }],
    query: `SELECT number FROM rooms
ORDER BY number;`,
    options: ["10\n2\n9", "2\n9\n10", "9\n10\n2", "10\n9\n2"], correct: 0,
    explanation: "The column's type is text, so values are compared one character at a time, like words. '10' comes first because '1' is before '2' and '9'. To sort by amount, store numbers as integer, or use ORDER BY number::integer.",
    objective: "Store numbers as numbers, or they sort like words.", tags: ["ORDER BY", "types"],
  }),
  predictSql({
    id: "sql-where-order-limit", topic: "sql-sorting", subtopic: "LIMIT", difficulty: 1, tables: [books],
    query: `SELECT title FROM books
WHERE genre = 'classic'
ORDER BY price
LIMIT 1;`,
    options: ["Emma", "Ulysses", "Ubik", "Emma\nUlysses"], correct: 0,
    explanation: "The steps run in this order: WHERE filters to the two classics, ORDER BY puts the cheaper one first, and LIMIT keeps one row. So it's the cheapest classic, Emma. The limit applies last, after filtering and sorting.",
    objective: "Remember the order: filter, then sort, then limit.", tags: ["WHERE", "LIMIT"],
  }),

  // Aggregates ------------------------------------------------------------------------------------
  predictSql({
    id: "sql-count-where", topic: "sql-aggregates", subtopic: "COUNT", difficulty: 1, tables: [sales],
    query: `SELECT COUNT(*) AS n FROM sales
WHERE amount >= 10;`,
    options: ["3", "4", "60", "2"], correct: 0,
    explanation: "WHERE runs first, leaving the rows with 10, 30 and 20. COUNT(*) then counts those rows, giving 3. It counts rows and doesn't add values: 60 would be SUM(amount).",
    objective: "Count the rows that pass a filter with COUNT(*).", tags: ["COUNT"],
  }),
  predictSql({
    id: "sql-sum-basic", topic: "sql-aggregates", subtopic: "SUM", difficulty: 1, tables: [sales],
    query: `SELECT SUM(amount) AS total FROM sales
WHERE shop = 'north';`,
    options: ["45", "65", "3", "10\n30\n5"], correct: 0,
    explanation: "An aggregate squeezes many rows into one value. For north, that's 10 + 30 + 5 = 45, in a single row. 65 would be the total for every shop, which you'd get without the WHERE.",
    objective: "Add up a column with SUM.", tags: ["SUM"],
  }),
  predictSql({
    id: "sql-count-distinct", topic: "sql-aggregates", subtopic: "COUNT DISTINCT", difficulty: 2, tables: [sales],
    query: `SELECT COUNT(shop) AS a, COUNT(DISTINCT shop) AS b
FROM sales;`,
    options: ["4|2", "2|2", "4|4", "2|4"], correct: 0,
    explanation: "COUNT(shop) counts every row that has a shop, repeats included: 4. Adding DISTINCT counts each different value once: north and south, so 2. \"How many customers bought something?\" usually needs DISTINCT, or regulars count several times.",
    objective: "Count different values with COUNT(DISTINCT column).", tags: ["COUNT", "DISTINCT"],
  }),
  predictSql({
    id: "sql-aggregate-empty", topic: "sql-aggregates", subtopic: "empty results", difficulty: 3, tables: [sales],
    query: `SELECT COUNT(*) AS n, SUM(amount) AS total
FROM sales
WHERE shop = 'west';`,
    options: ["0|NULL", "0|0", "Nothing (no rows)", "NULL|NULL"], correct: 0,
    explanation: "No rows match, but an aggregate without GROUP BY still returns one row. Counting nothing gives 0, while the sum of nothing is NULL, not 0. For a total you plan to show, use COALESCE(SUM(amount), 0).",
    objective: "Expect SUM over no rows to be NULL.", tags: ["SUM", "NULL"],
  }),
  fillSql({
    id: "sql-avg-rounded", topic: "sql-aggregates", subtopic: "AVG", difficulty: 1,
    prompt: "Which expression gives the average price of a book, 11?",
    tables: [books],
    query: `SELECT ____ AS answer FROM books;`,
    options: ["ROUND(AVG(price))", "ROUND(SUM(price))", "ROUND(MAX(price))", "AVERAGE(price)"], correct: 0, expected: "11",
    explanation: "AVG adds the values and divides by how many there are: 44 / 4 = 11. SUM is only the first half of that, 44. The function is called AVG in SQL; AVERAGE is the spreadsheet name and gives an error here. ROUND tidies the decimals.",
    objective: "Work out an average with AVG.", tags: ["AVG"],
  }),
  predictSql({
    id: "sql-min-text-date", topic: "sql-aggregates", subtopic: "MIN / MAX", difficulty: 1, tables: [books],
    query: `SELECT MIN(price) AS low, MAX(price) AS high, MIN(title) AS first
FROM books;`,
    options: ["8|15|Dune", "8|15|Emma", "15|8|Dune", "Error"], correct: 0,
    explanation: "Each aggregate looks at its own column separately. MIN of text is the first in alphabetical order, Dune. It isn't the title of the cheapest book, which is Emma! To get that title, use ORDER BY price LIMIT 1.",
    objective: "Know that each aggregate is worked out on its own.", tags: ["MIN", "MAX"],
  }),

  // GROUP BY & HAVING -----------------------------------------------------------------------------------
  predictSql({
    id: "sql-group-sum", topic: "sql-grouping", subtopic: "GROUP BY", difficulty: 1, tables: [sales],
    query: `SELECT shop, SUM(amount) AS total FROM sales
GROUP BY shop
ORDER BY shop;`,
    options: ["north|45\nsouth|20", "north|65\nsouth|65", "65", "north|10\nnorth|30\nsouth|20\nnorth|5"], correct: 0,
    explanation: "GROUP BY puts rows with the same shop together and works out the SUM once per group, so you get one row per shop. Without GROUP BY, there'd be one total for the whole table: 65.",
    objective: "Get one total per group with GROUP BY.", tags: ["GROUP BY", "SUM"],
  }),
  predictSql({
    id: "sql-group-count", topic: "sql-grouping", subtopic: "GROUP BY", difficulty: 1, tables: [books],
    query: `SELECT genre, COUNT(*) AS n FROM books
GROUP BY genre
ORDER BY genre;`,
    options: ["classic|2\nscifi|2", "classic|4\nscifi|4", "classic|1\nclassic|1\nscifi|1\nscifi|1", "2"], correct: 0,
    explanation: "Rows with the same genre form one group, and COUNT(*) counts the rows inside each. There are two different genres, so two result rows. \"How many of each …?\" is the sign that you need GROUP BY with COUNT.",
    objective: "Answer \"how many of each\" with GROUP BY and COUNT.", tags: ["GROUP BY", "COUNT"],
  }),
  fillSql({
    id: "sql-group-column", topic: "sql-grouping", subtopic: "GROUP BY", difficulty: 1,
    prompt: "Which column completes the query so it shows the highest price in each genre?",
    tables: [books],
    query: `SELECT genre, MAX(price) AS top FROM books
GROUP BY ____
ORDER BY genre;`,
    options: ["genre", "price", "title", "MAX(price)"], correct: 0, expected: "classic|15\nscifi|12",
    explanation: "Group by the thing you want one row for: \"in each genre\" means GROUP BY genre. Any column in SELECT that isn't inside an aggregate must be in GROUP BY, so grouping by price or title is an error here, because genre would have no single value.",
    objective: "Group by whatever follows \"for each\" in the question.", tags: ["GROUP BY", "MAX"],
  }),
  predictSql({
    id: "sql-where-before-group", topic: "sql-grouping", subtopic: "WHERE vs HAVING", difficulty: 2, tables: [sales],
    query: `SELECT shop, COUNT(*) AS n FROM sales
WHERE amount >= 10
GROUP BY shop
ORDER BY shop;`,
    options: ["north|2\nsouth|1", "north|3\nsouth|1", "north|3", "north|2"], correct: 0,
    explanation: "WHERE removes single rows before grouping, so the sale of 5 is gone and north has 2 left. HAVING works after grouping, on whole groups. Use WHERE to ask about rows and HAVING to ask about totals.",
    objective: "Filter rows with WHERE and groups with HAVING.", tags: ["WHERE", "GROUP BY"],
  }),
  fillSql({
    id: "sql-having-count", topic: "sql-grouping", subtopic: "HAVING", difficulty: 2,
    prompt: "Which line keeps only the shops with more than one sale?",
    tables: [sales],
    query: `SELECT shop FROM sales
____;`,
    options: ["GROUP BY shop HAVING COUNT(*) > 1", "WHERE COUNT(*) > 1 GROUP BY shop", "GROUP BY shop WHERE COUNT(*) > 1", "HAVING COUNT(*) > 1"], correct: 0, expected: "north",
    explanation: "The count exists only once rows are grouped, so the test has to come after GROUP BY, and that's what HAVING is for. WHERE runs before any counting, so an aggregate there is an error. WHERE can't be written after GROUP BY either.",
    objective: "Test a group's count with HAVING.", tags: ["HAVING", "COUNT"],
  }),

  // Joins ----------------------------------------------------------------------------------------------------
  predictSql({
    id: "sql-join-basic", topic: "sql-joins", subtopic: "INNER JOIN", difficulty: 1, tables: [authors, posts],
    query: `SELECT p.title, a.name
FROM posts p
JOIN authors a ON a.id = p.author_id
WHERE p.id = 12;`,
    options: ["Tips|Ben", "Tips|2", "Tips|Ana", "Tips|Ana\nTips|Ben\nTips|Cy"], correct: 0,
    explanation: "A join puts rows from two tables side by side where the ON condition is true. Post 12 has author_id 2, and the author with id 2 is Ben. The number 2 is only the link: the join lets you show the name instead.",
    objective: "Follow a foreign key to the matching row with JOIN.", tags: ["JOIN"],
  }),
  predictSql({
    id: "sql-join-repeats", topic: "sql-joins", subtopic: "INNER JOIN", difficulty: 1, tables: [authors, posts],
    query: `SELECT a.name
FROM authors a
JOIN posts p ON p.author_id = a.id
ORDER BY p.id;`,
    options: ["Ana\nAna\nBen", "Ana\nBen", "Ana\nBen\nCy", "Ana\nAna\nBen\nCy"], correct: 0,
    explanation: "You get one row per matching pair. Ana wrote two posts, so she appears twice. Cy wrote none, and a plain JOIN drops rows without a match. Repeated names after a join usually aren't a bug: use DISTINCT or GROUP BY for one row each.",
    objective: "Expect one row for each matching pair in a join.", tags: ["JOIN", "duplicates"],
  }),
  fillSql({
    id: "sql-join-condition", topic: "sql-joins", subtopic: "ON", difficulty: 1,
    prompt: "Which condition matches each post with its own author?",
    tables: [authors, posts],
    query: `SELECT p.title, a.name
FROM posts p
JOIN authors a ON ____
ORDER BY p.id;`,
    options: ["a.id = p.author_id", "a.id = p.id", "a.name = p.title", "a.id <> p.author_id"], correct: 0, expected: "Hello|Ana\nJoins|Ana\nTips|Ben",
    explanation: "posts.author_id stores the id of an author, so that's the pair to compare. a.id = p.id looks natural because both are called id, but it compares author numbers with post numbers, which mean different things. Here it would match nothing.",
    objective: "Join a foreign key to the id it refers to.", tags: ["JOIN", "ON"],
  }),
  fillSql({
    id: "sql-left-join-choose", topic: "sql-joins", subtopic: "LEFT JOIN", difficulty: 2,
    prompt: "Which join lists every author, including Cy, who has no posts?",
    tables: [authors, posts],
    query: `SELECT a.name, COUNT(p.id) AS posts
FROM authors a
____ posts p ON p.author_id = a.id
GROUP BY a.name
ORDER BY a.name;`,
    options: ["LEFT JOIN", "JOIN", "RIGHT JOIN", "INNER JOIN"], correct: 0, expected: "Ana|2\nBen|1\nCy|0",
    explanation: "LEFT JOIN keeps every row of the first table and fills the other side with NULL when nothing matches, so Cy stays with a count of 0. JOIN and INNER JOIN are the same thing and drop Cy. RIGHT JOIN keeps every post, not every author.",
    objective: "Keep rows without a match with LEFT JOIN.", tags: ["LEFT JOIN"],
  }),
  predictSql({
    id: "sql-join-no-condition", topic: "sql-joins", subtopic: "CROSS JOIN", difficulty: 2, tables: [authors, posts],
    query: `SELECT COUNT(*) AS n
FROM authors
CROSS JOIN posts;`,
    options: ["9", "3", "6", "Error"], correct: 0,
    explanation: "With no condition linking the tables, every author is paired with every post: 3 × 3 = 9. If a query suddenly returns far too many rows, look for a missing or wrong ON condition, because it multiplies rows in the same way.",
    objective: "Suspect a missing join condition when rows multiply.", tags: ["CROSS JOIN"],
  }),
  predictSql({
    id: "sql-left-join-where", topic: "sql-joins", subtopic: "LEFT JOIN", difficulty: 3, tables: [authors, posts],
    query: `SELECT a.name
FROM authors a
LEFT JOIN posts p ON p.author_id = a.id
WHERE p.title <> 'Tips'
ORDER BY p.id;`,
    options: ["Ana\nAna", "Ana\nAna\nCy", "Ana\nAna\nBen\nCy", "Ana\nCy"], correct: 0,
    explanation: "The LEFT JOIN does keep Cy, with NULL for the post. But WHERE runs afterwards, and NULL <> 'Tips' isn't true, so Cy is dropped again. To keep authors without a match, move the condition into ON: AND p.title <> 'Tips'.",
    objective: "Put conditions on the optional table in ON, not WHERE.", tags: ["LEFT JOIN", "NULL"],
  }),

  // Subqueries ------------------------------------------------------------------------------------------------------
  predictSql({
    id: "sql-subquery-max", topic: "sql-subqueries", subtopic: "scalar subquery", difficulty: 1, tables: [books],
    query: `SELECT title FROM books
WHERE price = (SELECT MAX(price) FROM books);`,
    options: ["Ulysses", "15", "Dune\nUlysses", "Error"], correct: 0,
    explanation: "Read the inner query first: it gives one value, 15. The outer query then becomes WHERE price = 15 and returns the title, Ulysses. You need the inner query because WHERE price = MAX(price) isn't allowed: aggregates can't go in WHERE.",
    objective: "Work out the inner query first, then the outer one.", tags: ["subquery", "MAX"],
  }),
  predictSql({
    id: "sql-subquery-in", topic: "sql-subqueries", subtopic: "IN", difficulty: 1, tables: [authors, posts],
    query: `SELECT name FROM authors
WHERE id IN (SELECT author_id FROM posts)
ORDER BY name;`,
    options: ["Ana\nBen", "Ana\nAna\nBen", "Ana\nBen\nCy", "Cy"], correct: 0,
    explanation: "The inner query gives the list 1, 1, 2, and IN asks whether each author's id is anywhere in it. Each author is checked once, so Ana appears once even though she has two posts. A JOIN would have listed her twice.",
    objective: "Use IN (SELECT …) to ask whether a match exists.", tags: ["subquery", "IN"],
  }),
  fillSql({
    id: "sql-subquery-cheaper", topic: "sql-subqueries", subtopic: "scalar subquery", difficulty: 1,
    prompt: "Which condition finds books cheaper than Dune, without typing Dune's price?",
    tables: [books],
    query: `SELECT title FROM books
WHERE price < ____
ORDER BY id;`,
    options: ["(SELECT price FROM books WHERE title = 'Dune')", "SELECT price FROM books WHERE title = 'Dune'", "(SELECT title FROM books WHERE title = 'Dune')", "'Dune'"], correct: 0, expected: "Emma\nUbik",
    explanation: "A subquery in parentheses can stand in for a value, here Dune's price, 12. If the price changes, the query is still right. Without the parentheses it's a syntax error, and selecting the title would compare a number with text.",
    objective: "Use a subquery in parentheses as a value.", tags: ["subquery"],
  }),

  // INSERT, UPDATE, DELETE -------------------------------------------------------------------------------------------------
  predictSql({
    id: "sql-insert-basic", topic: "sql-modifying", subtopic: "INSERT", difficulty: 1, tables: [tasks],
    query: `INSERT INTO tasks (id, title) VALUES (4, 'Rest');
SELECT title, done FROM tasks WHERE id = 4;`,
    options: ["Rest|NULL", "Rest|false", "Rest|true", "Error"], correct: 0,
    explanation: "Values are matched to the columns you list, in order. done wasn't listed and has no default, so it's NULL, not false. If new tasks should start as not done, give the column a default: done boolean DEFAULT false.",
    objective: "Know that columns you leave out get their default, or NULL.", tags: ["INSERT", "NULL"],
  }),
  predictSql({
    id: "sql-update-rows", topic: "sql-modifying", subtopic: "UPDATE", difficulty: 1, tables: [tasks],
    query: `UPDATE tasks SET done = true;
SELECT COUNT(*) AS n FROM tasks WHERE done;`,
    options: ["3", "1", "2", "Error"], correct: 0,
    explanation: "There's no WHERE, so UPDATE changes every row, and all three tasks are now done. The database doesn't ask whether you're sure. Before an UPDATE, run a SELECT with the same WHERE to see which rows it will touch.",
    objective: "Remember that UPDATE without WHERE changes every row.", tags: ["UPDATE"],
  }),
  fillSql({
    id: "sql-update-syntax", topic: "sql-modifying", subtopic: "UPDATE", difficulty: 1,
    prompt: "Which statement marks only task 2 as done?",
    tables: [tasks],
    query: `____;
SELECT id FROM tasks WHERE done ORDER BY id;`,
    options: ["UPDATE tasks SET done = true WHERE id = 2", "UPDATE tasks WHERE id = 2 SET done = true", "SET tasks.done = true WHERE id = 2", "INSERT INTO tasks (id, done) VALUES (3, true)"], correct: 0, expected: "1\n2",
    explanation: "The order is UPDATE table, SET the change, WHERE the rows. Task 1 was already done, so the result is 1 and 2. Putting WHERE before SET is a syntax error. INSERT never changes a row that exists; it adds a new one.",
    objective: "Write UPDATE … SET … WHERE in that order.", tags: ["UPDATE"],
  }),
  predictSql({
    id: "sql-delete-where", topic: "sql-modifying", subtopic: "DELETE", difficulty: 1, tables: [tasks],
    query: `DELETE FROM tasks WHERE done = false;
SELECT title FROM tasks;`,
    options: ["Write", "Test\nShip", "Write\nTest\nShip", "Nothing (no rows)"], correct: 0,
    explanation: "DELETE removes the rows that match the WHERE, and everything else stays. Test and Ship aren't done, so they go, and Write is left. It's easy to read this backwards: the condition describes what to delete, not what to keep.",
    objective: "Read DELETE's WHERE as the rows to remove.", tags: ["DELETE"],
  }),
  predictSql({
    id: "sql-update-expression", topic: "sql-modifying", subtopic: "UPDATE", difficulty: 2, tables: [sales],
    query: `UPDATE sales SET amount = amount + 5
WHERE shop = 'north';
SELECT SUM(amount) AS total FROM sales;`,
    options: ["80", "85", "70", "65"], correct: 0,
    explanation: "amount on the right is each row's old value, so all three north sales go up by 5: 65 + 15 = 80. South isn't touched, so it isn't 85. The addition happens once per matching row, not once for the whole table, which would give 70.",
    objective: "Update a column from its old value, row by row.", tags: ["UPDATE", "expressions"],
  }),
];
