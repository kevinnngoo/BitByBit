import { choiceIn, predictPy } from "./helpers";
import type { QuestionInput } from "./schema";

/**
 * Original BitByBit Python questions. Every predict-the-output question runs on
 * CPython 3 in `npm run verify:questions`, and the snippet shown is the script run.
 */
export const PYTHON_QUESTIONS: QuestionInput[] = [
  // Variables & types --------------------------------------------------------
  predictPy({
    id: "py-int-division",
    topic: "py-basics",
    subtopic: "division",
    difficulty: 1,
    code: `print(7 / 2, 7 // 2)`,
    options: ["3.5 3", "3 3", "3.5 3.5", "3 3.5"],
    correct: 0,
    explanation:
      "In Python 3, / is always true division and returns a float (3.5). // is floor division and returns 3. This differs from Java and C, where dividing two ints truncates.",
    objective: "Know the difference between / and // in Python 3.",
    tags: ["division", "operators"],
  }),
  predictPy({
    id: "py-floor-negative",
    topic: "py-basics",
    subtopic: "division",
    difficulty: 2,
    code: `print(-7 // 2, -7 % 2)`,
    options: ["-4 1", "-3 -1", "-3 1", "-4 -1"],
    correct: 0,
    explanation:
      "// rounds toward negative infinity, so -7 // 2 is -4 (not -3). The % result takes the sign of the divisor, so -7 % 2 is 1. Together they keep the identity (a // b) * b + a % b == a.",
    objective: "Remember that floor division rounds toward negative infinity.",
    tags: ["floor division", "modulo"],
  }),
  predictPy({
    id: "py-type-str-concat",
    topic: "py-basics",
    subtopic: "types",
    difficulty: 1,
    code: `age = 20
print("Age: " + age)`,
    options: ["Age: 20", "Raises TypeError", "Age: age", "Raises ValueError"],
    correct: 1,
    explanation:
      "Python doesn't convert numbers to strings automatically when you use +. Concatenating a str and an int raises TypeError. Use an f-string (f\"Age: {age}\") or str(age).",
    objective: "Convert values explicitly when concatenating strings.",
    tags: ["str", "TypeError"],
  }),

  // Strings --------------------------------------------------------------
  predictPy({
    id: "py-slice-step",
    topic: "py-strings",
    subtopic: "slicing",
    difficulty: 2,
    code: `word = "bitbybit"
print(word[::-1], word[1:4])`,
    options: ["tibybtib itb", "tibybtib itby", "bitbybit itb", "tibybtib bit"],
    correct: 0,
    explanation:
      "A step of -1 walks the string backwards, giving the reverse. word[1:4] starts at index 1 and stops before index 4: characters 1, 2, 3, which are i, t, b.",
    objective: "Read slice bounds as start inclusive, stop exclusive.",
    tags: ["slicing", "strings"],
  }),
  predictPy({
    id: "py-string-immutable",
    topic: "py-strings",
    subtopic: "immutability",
    difficulty: 2,
    code: `name = "java"
name[0] = "J"
print(name)`,
    options: ["Java", "java", "Raises TypeError", "Raises IndexError"],
    correct: 2,
    explanation:
      "Strings are immutable, so item assignment raises TypeError. Build a new string instead: name = \"J\" + name[1:] or name.capitalize().",
    objective: "Treat strings as immutable and build new ones.",
    tags: ["immutability"],
  }),
  predictPy({
    id: "py-fstring-format",
    topic: "py-strings",
    subtopic: "f-strings",
    difficulty: 2,
    code: `price = 3.14159
print(f"{price:.2f}|{7:03d}")`,
    options: ["3.14|007", "3.14|7", "3.1|007", "3.14159|007"],
    correct: 0,
    explanation:
      "Inside an f-string, :.2f formats a float with two decimals, and :03d pads an integer with zeros to width 3. Format specs are handy for tables and receipts.",
    objective: "Use format specs inside f-strings.",
    tags: ["f-strings", "formatting"],
  }),
  predictPy({
    id: "py-split-join",
    topic: "py-strings",
    subtopic: "methods",
    difficulty: 1,
    code: `parts = "a,b,,c".split(",")
print(len(parts), "-".join(parts))`,
    options: ["4 a-b--c", "3 a-b-c", "4 a-b-c", "3 a-b--c"],
    correct: 0,
    explanation:
      "split(\",\") keeps empty strings between consecutive separators, so the result is ['a', 'b', '', 'c'] with length 4. Joining with \"-\" puts the empty string back between two dashes.",
    objective: "Know that split with a separator keeps empty fields.",
    tags: ["split", "join"],
  }),

  // Conditionals & truthiness ------------------------------------------------
  predictPy({
    id: "py-truthy-values",
    topic: "py-conditionals",
    subtopic: "truthiness",
    difficulty: 2,
    code: `values = [0, "0", [], " ", None, 0.0]
print(sum(1 for v in values if v))`,
    options: ["2", "1", "3", "4"],
    correct: 0,
    explanation:
      "Empty containers, zero numbers and None are falsy. The string \"0\" and the string \" \" are non-empty, so they're truthy. That's 2 truthy values.",
    objective: "Predict which values are truthy and falsy.",
    tags: ["truthiness"],
  }),
  predictPy({
    id: "py-chained-comparison",
    topic: "py-conditionals",
    subtopic: "comparisons",
    difficulty: 2,
    code: `x = 5
print(1 < x < 10, 10 > x > 7)`,
    options: ["True False", "True True", "False False", "Raises TypeError"],
    correct: 0,
    explanation:
      "Python chains comparisons: 1 < x < 10 means 1 < x and x < 10. The second is 10 > x and x > 7, and 5 > 7 is False.",
    objective: "Read chained comparisons as joined with and.",
    tags: ["comparisons"],
  }),
  predictPy({
    id: "py-is-vs-eq",
    topic: "py-conditionals",
    subtopic: "identity",
    difficulty: 2,
    code: `a = [1, 2]
b = [1, 2]
print(a == b, a is b)`,
    options: ["True False", "True True", "False False", "False True"],
    correct: 0,
    explanation:
      "== compares values; is compares identity (the same object in memory). a and b are equal lists but two separate objects. Use is only for None checks and singletons.",
    objective: "Use == for equality and is for identity.",
    tags: ["is", "=="],
  }),

  // Loops & range --------------------------------------------------------------
  predictPy({
    id: "py-range-bounds",
    topic: "py-loops",
    subtopic: "range",
    difficulty: 1,
    code: `print(list(range(2, 10, 3)))`,
    options: ["[2, 5, 8]", "[2, 5, 8, 11]", "[3, 6, 9]", "[2, 4, 6, 8]"],
    correct: 0,
    explanation: "range(start, stop, step) starts at 2, adds 3 each time, and stops before reaching 10: 2, 5, 8.",
    objective: "Use range with a start, stop and step.",
    tags: ["range"],
  }),
  predictPy({
    id: "py-for-else",
    topic: "py-loops",
    subtopic: "for-else",
    difficulty: 3,
    code: `for n in [3, 5, 7]:
    if n % 2 == 0:
        print("even")
        break
else:
    print("none")`,
    options: ["none", "even", "Nothing is printed", "even\nnone"],
    correct: 0,
    explanation:
      "A for loop's else block runs only if the loop finished without break. No number is even, so break never runs and the else prints \"none\".",
    objective: "Know when a for loop's else clause runs.",
    tags: ["for-else", "break"],
  }),
  predictPy({
    id: "py-enumerate",
    topic: "py-loops",
    subtopic: "enumerate",
    difficulty: 1,
    code: `for i, ch in enumerate("abc", start=1):
    print(i, ch, end=" ")`,
    options: ["1 a 2 b 3 c ", "0 a 1 b 2 c ", "a 1 b 2 c 3 ", "1 2 3 a b c "],
    correct: 0,
    explanation:
      "enumerate yields (index, item) pairs; start=1 makes counting begin at 1. end=\" \" replaces the newline with a space, so everything prints on one line with a trailing space.",
    objective: "Use enumerate instead of tracking an index by hand.",
    tags: ["enumerate"],
  }),

  // Functions ---------------------------------------------------------------
  predictPy({
    id: "py-mutable-default",
    topic: "py-functions",
    subtopic: "default arguments",
    difficulty: 3,
    code: `def add(item, bag=[]):
    bag.append(item)
    return bag

add(1)
print(add(2))`,
    options: ["[1, 2]", "[2]", "[1]", "Raises TypeError"],
    correct: 0,
    explanation:
      "Default values are evaluated once, when the function is defined. Every call without bag shares the same list, so it remembers the 1. Use bag=None and create a new list inside the function.",
    objective: "Avoid mutable default arguments.",
    tags: ["defaults", "gotcha"],
  }),
  predictPy({
    id: "py-args-kwargs",
    topic: "py-functions",
    subtopic: "*args",
    difficulty: 2,
    code: `def f(a, *rest, sep="-"):
    return sep.join([str(a)] + [str(r) for r in rest])

print(f(1, 2, 3, sep="+"))`,
    options: ["1+2+3", "1-2-3", "1+(2, 3)", "Raises TypeError"],
    correct: 0,
    explanation:
      "*rest collects extra positional arguments into a tuple (2, 3). sep comes after *rest, so it can only be passed by keyword, and here it's \"+\".",
    objective: "Collect extra arguments with *args and use keyword-only parameters.",
    tags: ["*args", "keyword-only"],
  }),
  predictPy({
    id: "py-scope-unbound",
    topic: "py-functions",
    subtopic: "scope",
    difficulty: 3,
    code: `count = 0

def bump():
    count += 1

bump()
print(count)`,
    options: ["1", "0", "Raises UnboundLocalError", "Raises NameError"],
    correct: 2,
    explanation:
      "Assigning to count inside bump makes count local to the whole function. count += 1 reads the local before it has a value, raising UnboundLocalError. Return the new value instead, or declare global count if you really must.",
    objective: "Understand that assignment makes a name local to a function.",
    tags: ["scope", "global"],
  }),

  // Lists & slicing --------------------------------------------------------
  predictPy({
    id: "py-list-alias",
    topic: "py-lists",
    subtopic: "aliasing",
    difficulty: 2,
    code: `a = [1, 2, 3]
b = a
b.append(4)
c = a[:]
c.append(5)
print(len(a), len(b), len(c))`,
    options: ["4 4 5", "3 4 5", "4 4 4", "5 5 5"],
    correct: 0,
    explanation:
      "b = a makes b another name for the same list, so appending through b changes a. a[:] creates a shallow copy, so appending to c leaves a alone.",
    objective: "Tell aliasing apart from copying a list.",
    tags: ["aliasing", "copy"],
  }),
  predictPy({
    id: "py-list-multiply-nested",
    topic: "py-lists",
    subtopic: "nested lists",
    difficulty: 3,
    code: `grid = [[0] * 2] * 2
grid[0][0] = 9
print(grid)`,
    options: ["[[9, 0], [9, 0]]", "[[9, 0], [0, 0]]", "[[9, 9], [0, 0]]", "[[9, 9], [9, 9]]"],
    correct: 0,
    explanation:
      "Multiplying the outer list repeats a reference to the same inner list, so both rows are one object. Build grids with a comprehension: [[0] * 2 for _ in range(2)].",
    objective: "Create nested lists without shared rows.",
    tags: ["nested lists", "gotcha"],
  }),
  predictPy({
    id: "py-sort-vs-sorted",
    topic: "py-lists",
    subtopic: "sorting",
    difficulty: 2,
    code: `nums = [3, 1, 2]
result = nums.sort()
print(result, nums)`,
    options: ["None [1, 2, 3]", "[1, 2, 3] [1, 2, 3]", "[1, 2, 3] [3, 1, 2]", "None [3, 1, 2]"],
    correct: 0,
    explanation:
      "list.sort() sorts in place and returns None. sorted(nums) returns a new sorted list and leaves the original alone. Pick one depending on whether you need the original order.",
    objective: "Know that sort() works in place and returns None.",
    tags: ["sort", "sorted"],
  }),

  // Dicts & sets -----------------------------------------------------------
  predictPy({
    id: "py-dict-get",
    topic: "py-dicts",
    subtopic: "lookup",
    difficulty: 1,
    code: `stock = {"apple": 3}
print(stock.get("pear", 0), stock.get("apple"))`,
    options: ["0 3", "None 3", "Raises KeyError", "0 None"],
    correct: 0,
    explanation:
      "dict.get returns the default (0) when the key is missing instead of raising KeyError like stock[\"pear\"] would.",
    objective: "Use dict.get with a default for optional keys.",
    tags: ["dict", "get"],
  }),
  predictPy({
    id: "py-dict-missing-key",
    topic: "py-dicts",
    subtopic: "lookup",
    difficulty: 1,
    code: `ages = {"ana": 31}
print(ages["ben"])`,
    options: ["None", "Raises KeyError", "0", "Raises IndexError"],
    correct: 1,
    explanation:
      "Square-bracket lookup of a missing key raises KeyError. Use \"ben\" in ages to check first, or ages.get(\"ben\").",
    objective: "Expect KeyError for missing dict keys.",
    tags: ["KeyError"],
  }),
  predictPy({
    id: "py-set-dedupe",
    topic: "py-dicts",
    subtopic: "sets",
    difficulty: 1,
    code: `tags = ["java", "py", "java", "sql", "py"]
print(len(set(tags)), sorted(set(tags)))`,
    options: ["3 ['java', 'py', 'sql']", "5 ['java', 'py', 'sql']", "3 ['java', 'sql', 'py']", "4 ['java', 'py', 'sql']"],
    correct: 0,
    explanation:
      "A set keeps one copy of each value, so 5 items shrink to 3. Sets have no order, so sorted() turns the set into an alphabetical list.",
    objective: "Use sets to remove duplicates.",
    tags: ["set"],
  }),

  // Comprehensions -------------------------------------------------------
  predictPy({
    id: "py-list-comp-filter",
    topic: "py-comprehensions",
    subtopic: "list comprehensions",
    difficulty: 1,
    code: `print([n * n for n in range(6) if n % 2 == 1])`,
    options: ["[1, 9, 25]", "[0, 4, 16]", "[1, 3, 5]", "[1, 9, 25, 49]"],
    correct: 0,
    explanation: "The comprehension keeps odd n from 0 to 5 (1, 3, 5) and squares each: 1, 9, 25.",
    objective: "Combine a filter and a transformation in a list comprehension.",
    tags: ["comprehension"],
  }),
  predictPy({
    id: "py-dict-comp",
    topic: "py-comprehensions",
    subtopic: "dict comprehensions",
    difficulty: 2,
    code: `words = ["hi", "hey", "yo"]
print({w: len(w) for w in words if "h" in w})`,
    options: ["{'hi': 2, 'hey': 3}", "{'hi': 2, 'hey': 3, 'yo': 2}", "{2: 'hi', 3: 'hey'}", "['hi', 'hey']"],
    correct: 0,
    explanation:
      "A dict comprehension builds key: value pairs. Only words containing \"h\" are kept, each mapped to its length. Dicts keep insertion order.",
    objective: "Build dictionaries with a dict comprehension.",
    tags: ["dict comprehension"],
  }),
  predictPy({
    id: "py-generator-once",
    topic: "py-comprehensions",
    subtopic: "generators",
    difficulty: 3,
    code: `squares = (n * n for n in range(4))
print(sum(squares), sum(squares))`,
    options: ["14 0", "14 14", "0 14", "Raises TypeError"],
    correct: 0,
    explanation:
      "Parentheses make a generator, which produces values lazily and only once. The first sum uses it up (0+1+4+9 = 14), so the second sum sees nothing and returns 0.",
    objective: "Know that generators can only be consumed once.",
    tags: ["generator"],
  }),

  // Classes ---------------------------------------------------------------
  predictPy({
    id: "py-class-attr-shared",
    topic: "py-classes",
    subtopic: "class attributes",
    difficulty: 3,
    code: `class Team:
    members = []

    def __init__(self, name):
        self.name = name

a = Team("a")
b = Team("b")
a.members.append("ana")
print(b.members)`,
    options: ["['ana']", "[]", "Raises AttributeError", "None"],
    correct: 0,
    explanation:
      "members is a class attribute, shared by every instance. Appending through a changes the one shared list. Create per-instance state in __init__: self.members = [].",
    objective: "Keep per-instance state in __init__, not on the class.",
    tags: ["class attribute", "gotcha"],
  }),
  predictPy({
    id: "py-str-repr",
    topic: "py-classes",
    subtopic: "dunder methods",
    difficulty: 2,
    code: `class Point:
    def __init__(self, x, y):
        self.x, self.y = x, y

    def __str__(self):
        return f"({self.x}, {self.y})"

print(Point(2, 3))`,
    options: ["(2, 3)", "<__main__.Point object>", "Point(2, 3)", "Raises TypeError"],
    correct: 0,
    explanation: "print() calls str() on its argument, which uses __str__ when the class defines one.",
    objective: "Define __str__ for readable output.",
    tags: ["__str__"],
  }),
  predictPy({
    id: "py-inheritance-super",
    topic: "py-classes",
    subtopic: "inheritance",
    difficulty: 2,
    code: `class Animal:
    def speak(self):
        return "..."

class Dog(Animal):
    def speak(self):
        return "Woof " + super().speak()

print(Dog().speak())`,
    options: ["Woof ...", "Woof", "...", "Raises AttributeError"],
    correct: 0,
    explanation: "Dog overrides speak, and super().speak() calls the parent's version, so the result combines both.",
    objective: "Call the parent implementation with super().",
    tags: ["inheritance", "super"],
  }),

  // Exceptions ------------------------------------------------------------
  predictPy({
    id: "py-try-finally-order",
    topic: "py-exceptions",
    subtopic: "finally",
    difficulty: 2,
    code: `def load():
    try:
        return "data"
    finally:
        print("closing")

print(load())`,
    options: ["closing\ndata", "data\nclosing", "data", "closing"],
    correct: 0,
    explanation:
      "finally runs before the function actually returns, so \"closing\" prints first. Then print(load()) prints the returned \"data\".",
    objective: "Know that finally runs before a return completes.",
    tags: ["finally"],
  }),
  predictPy({
    id: "py-int-parse-error",
    topic: "py-exceptions",
    subtopic: "ValueError",
    difficulty: 1,
    code: `text = "12a"
try:
    n = int(text)
    print("ok", n)
except ValueError:
    print("not a number")`,
    options: ["not a number", "ok 12", "Raises ValueError", "ok 12a"],
    correct: 0,
    explanation:
      "int(\"12a\") raises ValueError because the text isn't a valid integer. The except clause catches it, so the program prints the friendly message instead of crashing.",
    objective: "Catch ValueError when parsing user input.",
    tags: ["ValueError", "try"],
  }),
  choiceIn("python", {
    id: "py-except-bare",
    topic: "py-exceptions",
    subtopic: "best practice",
    difficulty: 2,
    type: "concept",
    prompt: "Why is a bare `except:` (or `except Exception:` that does nothing) usually a bad idea?",
    code: `try:
    save(order)
except:
    pass`,
    options: [
      "It hides every error, including bugs, so failures go unnoticed",
      "It makes the code run slower",
      "It's a syntax error in Python 3",
      "It only catches KeyboardInterrupt",
    ],
    correct: 0,
    explanation:
      "Swallowing all exceptions turns bugs into silent data loss: save could fail and nobody would know. Catch the specific exceptions you expect, and log or re-raise the rest.",
    objective: "Catch specific exceptions instead of silencing all of them.",
    tags: ["except"],
    checks: [{ kind: "compiles", program: "try:\n    pass\nexcept:\n    pass\n" }],
  }),
];
