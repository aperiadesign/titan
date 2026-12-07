import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import aperia from "aperia-ds5/eslint";

const JOINED_PARAMETERS = {
  selector:
    "JSXExpressionContainer CallExpression[callee.property.name='join'][callee.object.property.name=/^(violated|vwViolated|params|reAlerted)$/], JSXExpressionContainer CallExpression[callee.property.name='join'][callee.object.callee.name=/^(violatedOf|vwOf|allParams|vwAlertsFor)$/]",
  message:
    "Do not render parameter codes as joined text. Show them as a count that opens their list: DqDetailsLink for one queue's alert, ParameterCount elsewhere, so each parameter's definition is one hover away.",
};

// A divider between sections runs its panel's full width because each section keeps its own padding, never because the
// divider is pulled out through the padding with a negative margin.
const PULLED_DIVIDER = {
  selector:
    "JSXOpeningElement[name.name=/Separator$/] > JSXAttribute[name.name='className'] Literal[value=/(^|\\s)-m[xlrse]-/]",
  message:
    "Do not pull a divider through its panel's padding with a negative margin. Give each section its own padding (such as p-3 in a popover, with the panel's own padding at 0) and draw the line as the next section's border-t, so it runs the full width.",
};

// A new record of a kind the app has is added, never created (ds5 Copy: "Add is the one verb for a new record").
// Create stays for what users build themselves, which here is a saved View or a Report.
const CREATE_RECORD = {
  selector:
    "Literal[value=/^(Create (?!View|Report)[A-Z]|Add New\\b)/], JSXText[value=/^\\s*(Create (?!View|Report)[A-Z]|Add New\\b)/]",
  message:
    'Label a new record "Add <Item>", such as "Add Case", in its button, its sheet title and its save button, and confirm it with "<Item> added.". "Create" is only for something custom that does not exist yet, such as a custom report (ds5 Copy, Words to use).',
};

// A status's color comes from what it means (badges.tsx: attention, progress, paused, settled), so one color never
// means two things on badges that look alike. Only badges.tsx names a status color.
const STATUS_COLOR = {
  selector:
    "Literal[value=/(^|\\s|:)(bg|text|border|ring)-(status-[a-z]+|amber-(50|300|950))\\b/], TemplateElement[value.raw=/(^|\\s|:)(bg|text|border|ring)-(status-[a-z]+|amber-(50|300|950))\\b/]",
  message:
    "Do not set a status's color here. Give the status a meaning in src/components/titan/badges.tsx (attention, progress, paused or settled) and use its badge, such as CASE_BADGE or MEANING_BADGE.settled, so one color keeps one meaning everywhere.",
};

// An ItemTitle set to wrap (`block`) holds a sentence, such as an Activity Log entry. aperia-ds5's ItemTitle keeps loose
// text to one line that ends in "…" (endWithEllipsis), so text loose beside an element breaks inside that element: the
// line broke inside the actor's name ("Dana / Ruiz added a comment.").
// (esquery cannot chain `>` inside :has, so the :has names ItemTitle's own opening tag.)
const WRAPPED_TITLE_PARENT =
  "JSXElement[openingElement.name.name='ItemTitle']:has(JSXOpeningElement[name.name='ItemTitle'] > JSXAttribute[name.name='className'][value.value=/\\bblock\\b/])"
const WRAPPED_TITLE = {
  selector: `${WRAPPED_TITLE_PARENT} > JSXText[value=/\\S/], ${WRAPPED_TITLE_PARENT} > JSXExpressionContainer[expression.type!='JSXEmptyExpression']`,
  message:
    "Put a wrapping ItemTitle's whole sentence in one <span>. ItemTitle keeps loose text to one line, so the line breaks in the wrong place, such as inside a person's name.",
};

// HTML from a comment, VisionWeb's or Titan's, can carry a script. Only RichTextView renders HTML, after cleaning it.
const RAW_HTML = {
  selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
  message:
    "Do not render HTML with dangerouslySetInnerHTML. Show it with RichTextView (src/components/titan/rich-text.tsx), which removes scripts, styles and any tag a comment does not need.",
};

// A save button stays enabled while a field is empty or wrong, so pressing it says what is missing (ds5 Errors and
// Validation, "Keep the save button enabled"). Add Note, Add Comment and Set Disposition's Save waited for a valid form.
// Only a save that is under way may disable it, by a name that says so (pending, saving, submitting).
const DISABLED_SAVE = {
  selector:
    "JSXOpeningElement[name.name='Button']:has(JSXAttribute[name.name='type'][value.value='submit']) > JSXAttribute[name.name='disabled']:not(:has(Identifier[name=/pending|saving|submitting/i]))",
  message:
    'Do not disable a save button until the form is valid. Keep it enabled, check the form when it is pressed, and show the field\'s message under it, such as "Enter a note.", moving focus to that field (ds5 Errors and Validation, Keep the save button enabled).',
};

// DOMPurify needs a browser's DOM: on the server it has no sanitize, and calling it while the server rendered the case
// page crashed it (a 500). Only src/lib/rich-text.ts imports it, behind cleanHtml, which checks first.
const DOMPURIFY = {
  selector: "ImportDeclaration[source.value='dompurify']",
  message:
    "Do not import DOMPurify here. Clean HTML with cleanHtml from @/lib/rich-text, which returns \"\" on the server, where DOMPurify cannot run, and show it with RichTextView.",
};

// Titan has no pane header and no breadcrumb (owner, 2026-12-03): each page names itself in its PageHeader, the sidebar
// leads between sections, and a pane's Close is in its PageHeader's menu slot.
const PANE_HEADER = {
  selector: "ImportDeclaration[source.value='aperia-ds5'] > ImportSpecifier[imported.name=/^(AppHeader|PageCrumb|Breadcrumb)/]",
  message:
    "Titan has no pane header or breadcrumb. Put the page in AppContent alone, name it in its PageHeader (a parent record as its first property, such as Queue), and put a pane's Close in the PageHeader's menu.",
};

// A disabled action's ReasonTooltip in a row of buttons grows to fill the row (its wrapper is flex-1): a disabled Edit
// Case sat at the far start of the case sheet's footer, away from Open in VisionWeb (owner, 2026-12-04).
const REASON_IN_ROW = {
  selector:
    "JSXElement[openingElement.name.name='SheetFooter'] > JSXElement[openingElement.name.name='ReasonTooltip'], JSXAttribute[name.name='actions'] JSXElement[openingElement.name.name='ReasonTooltip']",
  message:
    "In a sheet's footer or a PageHeader's actions, use ReasonAction from @/components/recipes/reason-action, not ReasonTooltip: ReasonTooltip grows to fill the row and pulls its button away from the others.",
};

// aperia-ds5's SheetFooter lays out its buttons: at the end of the row, and stacked with the action on top on a phone.
// A className that made it a row everywhere kept a phone's footer from stacking (owner, 2026-12-04).
const SHEET_FOOTER_LAYOUT = {
  selector: "JSXOpeningElement[name.name='SheetFooter'] > JSXAttribute[name.name='className']",
  message:
    "Give SheetFooter no className: aperia-ds5 puts its buttons at the end of the row, and stacks them on a phone with the action on top. Put the buttons in it as they are.",
};

// A page's address says where it sits: a merchant opened from a queue sits under that queue. A merchant link written by
// hand as `/merchants/${mid}` sent queue users to Alerted Merchants and moved the sidebar off Queues (owner,
// 2026-12-03). Every merchant, case and queue address comes from src/lib/routes.ts.
const HAND_ROUTE = {
  selector: "TemplateLiteral > TemplateElement:first-child[value.raw=/^\\/(merchants|queues)\\//]",
  message:
    "Do not write a merchant, case or queue address by hand. Use merchantHref, caseHref, casePaneHref, reportHref or assignmentHref from @/lib/routes, passing queueOfPath(usePathname()) so a merchant opened from a queue stays under it.",
};

// aperia-ds5's own checks. A later block replaces an earlier block's options for the same rule, so each of Titan's blocks
// below starts from these and adds its own; otherwise aperia-ds5's checks (DatePicker, ListPager's noun…) would be off in
// every file Titan's blocks match (scripts/eslint-ds5-rules.test.mjs checks they stay on).
const DS5 = aperia.find((block) => block.rules?.["no-restricted-syntax"])
const DS5_SYNTAX = DS5.rules["no-restricted-syntax"].slice(1)
const DS5_IMPORTS = DS5.rules["no-restricted-imports"][1]
const syntax = (...titan) => ["error", ...DS5_SYNTAX, ...titan]

// eslint-config-next 16 ships flat configs, so they are spread in directly.
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // aperia-ds5: import sonner, recharts, TanStack Table and Radix from aperia-ds5, and use DatePicker over a native date input.
  ...aperia,
  // Titan's standard way into parameters: a count that opens their list (DQ Details, or the Parameters popup), where each
  // one's definition is on its help mark. Codes joined into text, such as "P#C2, P#C5", skip both.
  {
    files: ["src/**/*.tsx"],
    rules: { "no-restricted-syntax": syntax(JOINED_PARAMETERS, RAW_HTML, PULLED_DIVIDER, CREATE_RECORD, STATUS_COLOR, WRAPPED_TITLE, DISABLED_SAVE, DOMPURIFY, PANE_HEADER, HAND_ROUTE, REASON_IN_ROW, SHEET_FOOTER_LAYOUT) },
  },
  // badges.tsx is the one place status colors are named, each from its meaning.
  {
    files: ["src/components/titan/badges.tsx"],
    rules: { "no-restricted-syntax": syntax(JOINED_PARAMETERS, RAW_HTML, PULLED_DIVIDER, CREATE_RECORD, WRAPPED_TITLE, DISABLED_SAVE, DOMPURIFY, PANE_HEADER, HAND_ROUTE, REASON_IN_ROW, SHEET_FOOTER_LAYOUT) },
  },
  // RichTextView is the one place HTML is rendered, after DOMPurify cleans it.
  {
    files: ["src/components/titan/rich-text.tsx"],
    rules: { "no-restricted-syntax": syntax(JOINED_PARAMETERS, PULLED_DIVIDER, CREATE_RECORD, STATUS_COLOR, WRAPPED_TITLE, DISABLED_SAVE, DOMPURIFY, PANE_HEADER, HAND_ROUTE, REASON_IN_ROW, SHEET_FOOTER_LAYOUT) },
  },
  // The pane-as-window pilot builds a sheet's frame on Radix Dialog, the same Radix aperia-ds5 builds its sheet on, as
  // aperia-ds5's sheet cannot open inside a pane yet. Only this file may import radix-ui; every other import rule stays.
  {
    files: ["src/components/titan/pane-window.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        { ...DS5_IMPORTS, paths: DS5_IMPORTS.paths.filter((path) => path.name !== "radix-ui") },
      ],
    },
  },
  // DOMPurify stays behind cleanHtml in .ts files too, and addresses come from routes.ts, the one file that builds them.
  {
    files: ["src/**/*.ts"],
    ignores: ["src/lib/rich-text.ts", "src/lib/routes.ts"],
    rules: { "no-restricted-syntax": syntax(DOMPURIFY, HAND_ROUTE) },
  },
  {
    files: ["src/lib/routes.ts"],
    rules: { "no-restricted-syntax": syntax(DOMPURIFY) },
  },
  globalIgnores(["node_modules/**", ".next/**", ".next-build/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
