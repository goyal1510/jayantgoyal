import type { FormulaCase } from "./formula-cases";

const today = new Date();
const todaySerial =
  Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000 +
  25569;

export const TEXT_AND_DATES: FormulaCase[] = [
  { name: "LEFT", formula: '=LEFT("Studio",3)', expected: "Stu" },
  { name: "RIGHT", formula: '=RIGHT("Studio",3)', expected: "dio" },
  { name: "MID", formula: '=MID("Studio",2,3)', expected: "tud" },
  { name: "LEN", formula: '=LEN("Studio")', expected: 6 },
  { name: "TRIM", formula: '=TRIM("  a   b  ")', expected: "a b" },
  { name: "CLEAN", formula: '=CLEAN(CHAR(10)&"a")', expected: "a" },
  { name: "CONCAT", formula: '=CONCAT("a","b")', expected: "ab" },
  { name: "CONCATENATE", formula: '=CONCATENATE("a","b")', expected: "ab" },
  { name: "TEXTJOIN", formula: '=TEXTJOIN("-",TRUE,"a","b")', expected: "a-b" },
  {
    name: "SUBSTITUTE",
    formula: '=SUBSTITUTE("aba","a","x")',
    expected: "xbx",
  },
  { name: "REPLACE", formula: '=REPLACE("abc",2,1,"x")', expected: "axc" },
  { name: "FIND", formula: '=FIND("b","abc")', expected: 2 },
  { name: "SEARCH", formula: '=SEARCH("B","abc")', expected: 2 },
  { name: "UPPER", formula: '=UPPER("abc")', expected: "ABC" },
  { name: "LOWER", formula: '=LOWER("ABC")', expected: "abc" },
  {
    name: "PROPER",
    formula: '=PROPER("hello world")',
    expected: "Hello World",
  },
  { name: "TEXT", formula: '=TEXT(0.25,"0%")', expected: "25%" },
  { name: "VALUE", formula: '=VALUE("123")', expected: 123 },
  { name: "TODAY", formula: "=TODAY()", expected: todaySerial },
  {
    name: "NOW",
    formula: "=NOW()",
    expected:
      (Date.now() - today.getTimezoneOffset() * 60_000) / 86400000 + 25569,
    tolerance: 60 / 86400,
  },
  { name: "DATE", formula: "=DATE(2024,1,1)", expected: 45292 },
  { name: "DAY", formula: "=DAY(DATE(2024,2,15))", expected: 15 },
  { name: "MONTH", formula: "=MONTH(DATE(2024,2,15))", expected: 2 },
  { name: "YEAR", formula: "=YEAR(DATE(2024,2,15))", expected: 2024 },
  { name: "EOMONTH", formula: "=EOMONTH(DATE(2024,1,1),0)", expected: 45322 },
  { name: "EDATE", formula: "=EDATE(DATE(2024,1,31),1)", expected: 45351 },
  {
    name: "DATEDIF",
    formula: '=DATEDIF(DATE(2024,1,1),DATE(2024,2,1),"d")',
    expected: 31,
  },
  { name: "WORKDAY", formula: "=WORKDAY(DATE(2024,1,1),5)", expected: 45299 },
  {
    name: "NETWORKDAYS",
    formula: "=NETWORKDAYS(DATE(2024,1,1),DATE(2024,1,7))",
    expected: 5,
  },
];
