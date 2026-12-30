# GASP Standard: Decisions

Architecture decision records for the GASP Standard project (the gaspwiki.com site, the koinedata.com commercial site and the
gasp-wiki-mcp server). Append new entries at the top.

---

## [2026-12-30] The standard's names are in British spelling and its identifiers stay

**Context.** The prose has been British since 2026-12-02 while seven metric names and two glossary terms were American: License Utilization, Realization Rate, Billable, Total, Capacity and Infrastructure Utilization, Recognized vs Billed, License and Customer (Account, Organization).

**Decision.** On the owner's word the names, their pages and the text around them are British.
1. **Identifiers do not move.** Formula ids (`license_utilization`), fields (`recognized_revenue`), the `license` dataset and the adapter's `organization` key are held in companies' mappings and policies. `FORMER_SLUGS` in `gasp-wiki-mcp/src/urls.ts` keeps each id where it was, finds the entry in an edition cut before the rename and answers a lookup by the old slug.
2. **The American name stays findable.** Each entry carries an `**Also called:**` line, which the parser now reads for a metric as it did for a term.
3. **Ossie `iri`s keep the name first published.** Old page addresses answer 301.

**Consequences.** No formula and no number changes. Searches in American English are the larger group, so the line in point 2 is what keeps these pages matching them. `test/spelling.test.ts` fails on an American spelling in the standard's prose.

---

## [2026-12-30] The rest of the page review is built: 182 pages become 122

**Context.** `docs/seo/page-review-2026-12-30.md` advised waiting for the January core update. The owner chose to go ahead, which gives up telling the effect of this change from Google's.

**Decision.**
1. **29 rulings and four comparisons are printed on a page about the same subject** and 13 rulings on the metric page whose rule they restate. `RULINGS_PRINTED_ELSEWHERE` in `urls.ts` and `on` in `src/lib/comparisons.ts` are the lists. Each question keeps its answer, its rule and an anchor, so the tools still answer it.
2. **The page keeps its own question as its title.** The review proposed widening it ("What does CAC include?"). A ruling answers in one word, which a "what" question cannot take.
3. **65 pages gain a worked example** (`src/lib/worked-examples.ts`): an invented company, the sum and what it shows. A test recomputes every sum.
4. **No new quotations.** The review also proposed quoting practice where it differs. Each needs checking at its source and none was added.

---

## [2026-12-30] A question about whether two metrics are the same has one page, the comparison

**Context.** 14 pairs had two pages: a ruling ("Is ACV the same as ARR?") and a comparison ("ACV vs ARR"). Both printed the same entries of the standard and gave the same answer in other words. A review of every ruling and comparison page after the search drop of December found them the clearest case of repetition.

**Decision.**
1. **The comparison is the page.** "X vs Y" is how the pair is searched. It prints the ruling's question and answer under its first sentence, the ruling's other phrasings, the sentences of the standard that decide it, the research articles that name it and its pages of the standard.
2. **The ruling stays in the list.** `RULINGS` keeps its question, answer and rule, so the tools and the rulings index still answer it. `RULINGS_ON_COMPARISONS` in `gasp-wiki-mcp/src/urls.ts` names the comparison that prints each one and `rulingPath` gives that address everywhere.
3. **The old addresses answer 301**, both forms in one hop. Packages already installed print them.
4. **A page of the standard links the pair once**, under Comparisons.

**Consequences.** 112 rulings have a page of their own. A ruling with a worked example or practice elsewhere cannot be printed on a comparison as it stands, and a test fails on one.

---

## [2026-12-30] Local installs are counted from the version check, as daily totals

**Context.** npm downloads count bots, mirrors and builds: of 536 downloads in the last week of December, 236 were spread over 35 old releases. No figure said how many copies of the MCP server are in use. Every local server already reads `https://gaspwiki.com/api/standard-version.json` at start.

**Decision.**
1. **The site counts that request.** A Pages Function serves the file and counts behind the response, so a failed or missing database never reaches the reader. Releases already installed are counted with no update.
2. **Daily totals are what is kept:** starts and distinct addresses, by release and by whether the address belongs to a large cloud provider. For the current day an address is held as an HMAC under a random key made that day. The first check of a later day deletes the key and the hashes. The address is never stored in the count.
3. **The local server reports no tool, argument or identifier.** From 1.31.0 its version check names the release, stays silent in automated builds and can be turned off with `GASP_VERSION_CHECK=off`.
4. **The privacy policy describes the count and goes live before it does.** The count starts only when the database is bound.

5. **The hosted server sends daily totals by app and tool, from 1.31.0.** It adds calls up in memory and posts them to gaspwiki.com every hour and at shutdown, only when `USAGE_KEY` is set. The app is the product name in the `User-Agent`. Each report carries an id, so one sent twice is added once.

**Alternatives.**
- *Sign-in.* The only way to count people exactly. Declined: the standard is free to read without an account.
- *An install id kept on the machine.* Would give monthly users. Declined as tracking a person over time.
- *Counting starts alone.* One person starts the server many times a day, so the figure would say little.

**Consequences.** The figure is installs a day and gives no monthly count of distinct users. The hosted figure counts calls: Claude and ChatGPT connect from their own servers, so it cannot count people.

---

## [2026-12-16] Per-customer GRR reads MRR at the period's start and end, through a new `each()`

**Context.** Testing a wrong mapping of the MRR columns (the deployment thread on dev@, 2026-12-16) showed that no readiness check reads `mrr_end` and that its one reader, the `per_customer` variant of Gross Revenue Retention, read 100% on the synthetic data in every period while GRR read 95.7% to 98.9%. The standard defines the variant as the cohort method: "Sum of min(Beginning MRR, Current MRR) per customer / Beginning MRR", over the customers active at the start of the period. The formula read `mrr_start` and `mrr_end` off the subscription rows. On a daily snapshot those hold the MRR of the day before and of the day itself, so the formula compared each day with the one before it and never a period's close with its opening. The grammar had no way to take a lesser value per customer: `min(a, b)` inside an aggregate works per row and an aggregate's value is the whole cohort's.

**Decision.**
1. **`each(expr)` joins the grammar.** Under `over cohort` it reads `expr` for one member at a time, every aggregate in it restricted to that member's rows, and sums the results over the members. It is valid only under a cohort, outside any aggregate, not inside another `each()`, and is not yet compiled under a breakdown. The compiler writes it as a sum over the cohort's members with each aggregate correlated on the member's key.
2. **The variant is `each(min(metric.mrr at period_end, metric.mrr at period_start)) / metric.mrr at period_start over cohort(field.customer_id, period_start)`**: the rule the standard's text already states, so no definition changes. A customer who churned has no active subscription at the close and counts as 0.
3. **The cohort table serves it.** `retained_mrr` holds the `each()` fragment, one value per customer, and the variant is `SUM(retained_mrr) / SUM(opening_mrr)`. The `mrr_start` column is removed.
4. **`mrr_start` and `mrr_end` stay in the ontology for now.** `mrr_start` is still read by the MRR continuity check. Retiring `mrr_end` changes the adapter format and the conformance data, including the example in apache/ossie #773, so it is a separate step.

**Consequences.** The variant's number changes, so it is marked Breaking in `CHANGELOG.md` and reaches a citing document at the next edition. Because both arguments of `min` are sums wrapped in `COALESCE`, the variant no longer depends on how an engine treats NULL in `LEAST`, which apache/ossie #933 changed for 0.3.0.

---

## [2026-12-13] The hosted server is packaged for ChatGPT's directory, described in plain words

**Context.** The hosted server is listed in the Claude connectors directory and in the MCP registries. ChatGPT had no listing. OpenAI lists a remote MCP server as a plugin: a ZIP with `plugin.json` and `mcp.json`, submitted at `platform.openai.com/plugins` by a verified developer, with a domain verification token served from the endpoint's host, public pages for support, privacy and terms, five positive and three negative review cases and a recorded walkthrough. Its guidelines (1.3, 6.1) bar a description that compares, promotes or makes a claim a reviewer cannot verify. The site had a privacy page and neither of the other two.

**Decision.**
1. **The package lives in `gasp-wiki-mcp/openai-plugin/`**, outside the npm tarball, in the portable Agent Plugins layout. Its version is the package's and a test holds it, with the endpoint held to `server.json`.
2. **This listing is written plainly.** Every other description of the server opens on "The definitive standard for SaaS metrics" (owner, 2026-12-02) and stays that way. Here the description says what the standard is and what the tools answer, because the review rejects the other wording. A test fails on "definitive", "authoritative", "official" or "best" in the listing.
3. **The publisher is Gareth O'Shea**, verified as an individual, as the site names the maintainer. Koine Data is named nowhere in the package.
4. **The domain token is served by the endpoint itself.** `http.ts` answers `/.well-known/openai-apps-challenge` with the value of `OPENAI_APPS_CHALLENGE`. The portal accepts the MCP hostname or "an eligible parent domain" and defines no parent, so a file on gaspwiki.com could have failed there. The exact hostname cannot.
5. **`/terms/` and `/support/` open on gaspwiki.com**, indexed and dated as the privacy page is. The terms restate the three licences, set fair use of the hosted server and disclaim warranty. They name no governing law: that choice is the owner's. The privacy page names the endpoint where it named the Claude connector.
6. **The listing is open to every country** (`publication.countries` empty) under the category "Productivity", which the owner can change in the portal.

**Consequences.** Release 1.30.0 carries the route. The identity verification, the recording, the upload and the attestations are the owner's (`openai-plugin/README.md`). A published plugin is found by name or by link. OpenAI chooses which ones its directory pages show. A change to the listing's text needs a new ZIP. The portal rescans the tools on its own.

---

## [2026-12-12] The validator pin moves to apache/ossie `415b400`: the ontology writes `concepts` and `name`; the deployment fixtures take #869's one warning rule

**Context.** Upstream merged its breaking changes ahead of the 0.3.0 spec freeze of 2026-12-13. apache/ossie #850 (merged 2026-12-12) renames the ontology document's `ontology` list to `concepts` and each concept's `concept` key to `name`, so `gasp.ontology.yaml` failed the current upstream validator. #817 renamed an expression's `dialects` to `nonportable_dialects` and #868 made an `OSSIE_SQL_2026` entry there opaque. On #869 Matthew Mullins added the stage 2 warning the owner asked for on 2026-12-02, with one difference from `apply.py`: a derived query that reads a table outside the model gets no warning. He asked on 2026-12-09 whether GASP wanted a second rule for that case.

**Decision.**
1. **The vendored validator and `ost` runner move to `415b400`** (2026-12-12), 101 commits past `7fb92a7`.
2. **The ontology export writes the new keys** and no older form beside them. `OssieConcept.name` and `OssieOntology.concepts` are the types. A role's player and a mapping's target keep `concept`, as upstream does.
3. **The readers take `nonportable_dialects`.** `portableEntries` leaves an `OSSIE_SQL_2026` entry there out and `checkExport` names it (`opaquePortableEntry`), where it used to compare the entry with `sql`.
4. **`migrateDocument` reads the older forms**: an ontology with `ontology` and `concept`. It also reads an expression with `dialects`, whose `OSSIE_SQL_2026` entry moves into `sql` when the expression has none. That is the migration #868 states. Every tool loads a document through `parseDocument`, so a company model written before the renames gives the same report.
5. **One warning rule in `apply.py`**, the owner's answer to Matthew ("yes" on 2026-12-12). It warns when a derived query reads the model's own source for a base dataset that the deployment binds to another relation. `gasp.period_spine` is a calendar table outside the model and the same under every deployment, so it gets none. The gap fixtures carry one to three warnings where they carried two to four.

**Consequences.** Breaking for a reader of `gasp.ontology.yaml`, recorded in `CHANGELOG.md`. The semantic model and the mapping are unchanged and all 15 conformance cases return the same output on the new runner. The Acme metrics fixture and the spike ontology are rewritten in the current forms. The 25 fixture deployments that wrote `{name, level}` parts write plain names since later the same day: #704 allows strings alone since 2026-12-10 and #869 allows both, so the plain form is valid under each. `apply.py` reads both and a test holds them equal. All 29 fixtures give the outcome they expect on the #869 branch's own validator at `67c7dd5` (the stage 3 rejections pass it, as they should).

---

## [2026-12-04] A research article is linked from the pages it is about; a sidebar group's name is a paragraph

**Context.** Two leftovers of the search audit. The research articles were linked from `/research/` and from each other: a ruling, a metric page or a glossary page on the same subject never led a reader to the article that argues it. Every docs page also opened its outline on the sidebar's group names, three `<h2>` ahead of the page's `<h1>`, on 658 built pages.

**Decision.** A page lists the articles about it under `#research`. A ruling page lists each article whose `rulings` frontmatter names it. A metric or glossary page lists each article whose body links it, so the link runs both ways and an article that mentions a metric in passing with no link earns none back. `src/lib/research-links.ts` holds both rules and imports nothing from Astro. The ARR article now links the ARR entry where it quotes the definition. The sidebar's group names are paragraphs (`data-sidebar-group`).

**Alternatives rejected.** A list of pages in each article's frontmatter (a second place to keep what the body's links already say). A heading of a lower rank in the sidebar (it still precedes the `<h1>`).

**Consequences.** `test/research-links.test.ts` holds the two rules and the built sections, `test/page-guards.test.ts` that the first heading of every built page is its `<h1>`. A new article needs nothing beyond its links and its `rulings`.

---

## [2026-12-04] Every page address we write ends in a slash

**Context.** Cloudflare Pages serves a page at the address with a trailing slash and answers the address without it with a 308. The canonicals and the sitemap carried the slash since 2026-12-01, while the links the project wrote did not: internal links on the site, `llms.txt`, the Markdown twins of the research articles, the addresses the MCP tools print, both READMEs and the redirect targets. A crawler that followed a link met a redirect before the page and an agent that read `llms.txt` made two requests for each one.

**Decision.** A page address of gaspwiki.com is written with its slash, before any query or fragment, wherever the project writes one. A file with an extension, `/api/`, `/_astro/`, `/pagefind/`, the hosted endpoint `https://mcp.gaspwiki.com/mcp` and other hosts stay as they are. Two helpers hold the rule: `withPageSlash` in `gasp-wiki-frontend/src/lib/page-address.ts` and `slashed` in `gasp-wiki-mcp/src/urls.ts`. The source of a redirect in `_redirects` stays as people type it and its target carries the slash. Code that compares two paths drops the slash first (`unslash`).

Two things keep the address they were published with:

1. **An Ossie `iri` is a name.** The prefixes `gasp:`, `cel:` and `dataset:` expand to `https://gaspwiki.com/v1/definitions/<slug>`, `https://gaspwiki.com/v1/cel#<class>` and `https://gaspwiki.com/v1/datasets#<id>`, as first published. A model that names a concept by its `iri` compares strings, so moving one character would make each published concept a different concept. The links the tools print for the same pages (`definitionUrl`, `celClassUrl`, `datasetUrl`) carry the slash.
2. **An edition's document is fixed text.** GASP Standard 2026.12 is held to its hash and its links are slashless. Each still answers through the redirect. The trailing-slash test leaves `.edition-document` out.

**Rejected.** Serving both forms with no redirect (a `_redirects` rewrite or `trailingSlash: 'ignore'` on Pages) gives every page two addresses and leaves the choice to the canonical alone. Dropping the slash everywhere fights the host, which adds it back.

**Consequences.** `test/trailing-slash.test.ts` walks the hand-maintained sources, the builders and the built site (every internal `href`, every JSON-LD address, the sitemap, `llms.txt`, `llms-full.txt` and the twins) and fails on a page address without its slash. `gasp-wiki-mcp/test/urls.test.ts` holds the same for every address a tool emits and `ossie-ontology.test.ts` holds the `iri` forms. `package.json` `homepage` and `server.json` `websiteUrl` read `https://gaspwiki.com/v1/tools/` and reach npm and the MCP Registry at the next release. The "Canonical definition" addresses in the Ossie example model gained the slash, so the example files in the repository differ from those in apache/ossie #698 until that branch is next synced.

---

## [2026-12-04] A link in the standard to a metric or a term lands on its page

**Context.** The standard's Markdown links its own files (`metrics/sales.md#win-rate`, `definitions.md#arr`). The site turned each into a link to the department page or the glossary index with the same anchor, so 125 links landed on a long page beside the one written for the thing named. Seventeen links written with `../` or a bare file name reached the site unchanged and were dead. The department pages named each metric in a heading with no link in the served HTML: a script added "View metric page" in the browser, which a crawler that runs no script never saw.

**Decision.** `gasp-wiki-frontend/scripts/standard-links.ts` rewrites every link between the standard's files when the content is generated: a link to a metric goes to the metric's page (a cross-reference stub to the entry it names), a link to a glossary term to the term's page and any other anchor to the page of its file. On a department page each metric heading is a link to the metric's page, written into the HTML at build by `src/plugins/rehype-metric-heading-links.ts` with the heading's id unchanged. The browser script is gone.

**Consequences.** `test/standard-links.test.ts` fails on a relative link in the generated content and on a link to a department anchor that names a metric. The dead-link checks in `site-quality.test.ts` now cover relative hrefs and `.md` hrefs, the two forms the old check passed over. The standard's files are unchanged by this: the rewrite happens on the way to the site.

---

## [2026-12-04] A glossary page prints the whole entry and an abbreviation is a name only beside its expansion

**Context.** The parser read a glossary entry's first line as its definition and the page printed that line alone, so 68 of the 123 glossary pages lost text the standard holds: the lists, tables and notes under the first line. Nine entries open on a list or a table and printed a table header or a list marker as their definition, on the page and in `lookup_definition`. Separately, `extractAliases` took any run of capitals in a metric's heading as its abbreviation, so the CAC Payback Period page read "also known as: CAC". Nine metric pages carried a name that belongs to another metric or to none.

**Decision.**

1. **A definition has `lead` and `body`.** `lead` is the entry's first line when it is a sentence and `null` when the entry opens on a list or a table; `body` is the rest, or the whole entry when there is no lead. `definition` stays one plain statement for every consumer that wants a sentence: the lead, or `plainStatement(body)`, which reads each list item as a sentence and a table as its second column by its first.
2. **The glossary page prints the lead and the body** through the renderer the metric pages use, so every line of every entry is on its page. `lookup_definition` prints a list or table entry whole.
3. **An abbreviation is a metric's name only where the heading sets the two side by side**: "MRR (Monthly Recurring Revenue)" or "Net Revenue Retention (NRR)". An abbreviation inside a longer name ("CAC Payback Period", "Quarterly Business Review (QBR) Completion Rate") and a qualifier in parentheses ("Revenue (GAAP)") give none. "CAC" resolves to Customer Acquisition Cost alone.
4. **A description ends where a sentence does.** The helper keeps the last whole sentence that fits 160 characters, else stops at a clause boundary, else cuts at a word and ends on an ellipsis. Forty-three glossary descriptions had stopped inside a sentence.

**Consequences.** `lead` is a new key in the bundle from the release after 1.27.0 and absent in an older one, so the type is optional. The fix of the four Measurement Period Conventions entries noted in the backlog is this change. `gasp-wiki-mcp/test/parser.test.ts` and the site's `test/glossary-entry.test.ts` hold each point, the second against every entry of the standard.

---

## [2026-12-04] A ruling page prints the standard's entries, marks a quoted mistake and links its comparison

**Context.** The audit found the ruling pages thin beside what they rule on: an answer, one or two quoted sentences and links. Seven rulings quoted a bullet from a metric's "Common mistakes" list as the rule, which reads as the standard saying the mistake. Thirteen questions have both a ruling and a comparison and neither page linked the other. The topic "Names for the number" said little about the questions under it.

**Decision.**

1. **Each ruling page has a section "In the GASP Standard"** after the rule, the worked example and practice elsewhere: one card for each metric or glossary page the ruling names, with the definition, the formula and the Include and Exclude lists, read from the bundle by `sideModel` as a comparison page reads them. A cross-reference stub shows the entry it names, once. The answer stays the first text after the h1.
2. **A sentence quoted from a list of mistakes carries `label`** and prints as "Common mistake: ..." with the caption naming the list. The MCP suite reads the label over each quoted sentence from the standard's files, so a ruling that quotes a mistake unmarked fails.
3. **A comparison declares its ruling** (`ruling` in `COMPARISONS`, 13 pairs). The ruling page links "Compared side by side" and the comparison page links "The ruling on this question". The 17 `alsoAsked` strings the two lists shared stay on the ruling.
4. **Topics follow the questions**: "Names for the number" is "ARR, CARR and run rate" and seven rulings on forecasts, quotes and renewals have their own topic. Every question is 70 characters or fewer, the length a search result prints, which shortened one.
5. **A worked example for a ruling about staying in MRR asks that question**: "Stays in MRR? Yes" where the engine's headline read "Moves MRR? No".

**Rejected.** Writing more prose on each ruling. A ruling restates the standard, so the added text is the standard's own and changes when the standard does.

**Consequences.** A ruling page carries one to five cards. `test/search-wording.test.ts` fails if the template writes any of a card by hand. The six pairs listed in the backlog as having both pages are now 13 declared pairs that link each other.

---

## [2026-12-04] An about page and one node for the maintainer

**Context.** Each research article named its author as a bare string in JSON-LD and on the page, the Organization had no person and the site had no page saying who maintains the standard or how a rule gets into it. A search engine weighing a definition page looks for who stands behind it.

**Decision.** `/about/` says who maintains the GASP Standard, how a rule enters it (agreed industry practice quoted from a checked source, silence where practice splits), how editions and citation work, the licences, the Apache Ossie work and where to send a correction. It restates `mirror/GOVERNANCE.md` and names no company. The page declares one Person under `https://gaspwiki.com/about/#maintainer`; `src/lib/maintainer.ts` holds the id. The research articles' `author` and the Organization's `founder` reference that node. The article bylines and the footer link the page. No outside profile is claimed in `sameAs`.

**Consequences.** The route is in `VALID_ROUTES`, `sourcesForPath()`, `llms.txt` and the commercial site's `_redirects`. `test/search-wording.test.ts` holds that each article byline reads the module. Adding a profile the owner wants linked (ORCID, LinkedIn, GitHub) is one line in the module.

---

## [2026-12-04] Titles: the site's name where it fits, a search title for an article, "Meaning" for a glossary twin

**Context.** Every title ended " | GASP Standard", which pushed many metric titles past the 60 characters a search result prints, so the result cut the words a searcher typed. The research articles' headings are written for a reader ("The definitive guide to churn") and name no query. Thirty-three glossary terms also have a metric page. Both pages were titled as the definition of the same term with descriptions that opened alike.

**Decision.**

1. **`pageTitle` adds the site's name to a title of 55 characters or fewer** that does not already name GASP. A longer title keeps its own words. The site's name still prints above every result from the `WebSite` node.
2. **A research article can carry `seoTitle`**, used for the title tag and `og:title` alone: "How Churn Rate Is Calculated: The Definitive Guide". The h1, the index and the JSON-LD headline keep `title`.
3. **A glossary page whose term has a metric page is titled "<term>: Meaning"** and its description opens "What <term> means in the GASP Standard" and points at the metric page where there is room. The metric page keeps "Formula and Definition". Each glossary page keeps its own canonical.

**Rejected for now.** Pointing the canonical of the 33 glossary twins at their metric pages. It removes the competition outright and takes 33 pages out of the index, which is hard to judge before the monthly query check shows which page a search engine picks. It stays in the backlog as the stronger step.

**Consequences.** `test/search-wording.test.ts` holds the three rules and that descriptions stay 70 to 160 characters with none shared. The nine cross-reference stubs still share a title with the entry they name; they are canonicalised and out of the sitemap.

---

## [2026-12-04] Dead source links in the standard are replaced: the publisher's new address, an archive copy, the nearest page

**Context.** The audit requested every source link in the standard's Markdown. 45 links in ten files (`definitions.md` and nine department files, 34 distinct addresses) answered 404 or redirected to a page that was a different document.

**Decision.** In this order: the publisher's new address where the title and the text match the one cited; an Internet Archive copy where the publisher dropped the document (ten links); the publisher's nearest live page on the subject where neither exists. Five links took the third route: ChartMogul's help article "Understanding MRR movements", SaaS Capital's "The CAC Ratio Revisited", the Corporate Finance Institute's LTV/CAC template, Gainsight's customer health scores post and Mixpanel's 2024 benchmarks report. "SaaS Academy" is credited as Precision, the name the publisher now uses. No definition, formula or benchmark figure changed.

**Consequences.** The text of the standard has moved since GASP Standard 2026.12 (`changedSinceEdition: true`); the edition keeps the old links, as fixed text does. The Mixpanel page renders by script and the 13% DAU/MAU median it is cited for could not be read there, so that figure's source is unverified (`TODO.md`). Six hosts refuse a scripted request and were left unchecked (drivetrain.ai, gartner.com, walnut.io, key.com, mckinsey.com, viewpoint.pwc.com). Records keep the addresses they were written with.

---

## [2026-12-03] A root refresh for browsers that kept the November redirect

**Context.** From 2026-11-09 to 2026-11-14 the standard lived on koinedata.com and `https://gaspwiki.com/` answered with a permanent redirect there. The server has answered 200 since the flip, checked on 2026-12-03, but a browser stores a 301 against the exact address and replays it with no request. On the owner's devices the bare root still opened koinedata.com while any other address on gaspwiki.com loaded. No header and no rule reaches such a browser, since it sends nothing.

**Decision.** Any page of the standard's site other than the root fetches `/` once with `cache: 'reload'`, which goes to the network and stores the answer over the kept redirect. `src/lib/root-refresh.ts` does it and records the key `gasp-root-refreshed` in `localStorage` so a browser asks once; a redirected or failed answer records nothing and the next page tries again. The script sits in `BaseLayout.astro` and waits for the browser to be idle. Reproduced before it was built: headless Chrome was given a 301 for the root from a local server, the server was corrected and Chrome went on replaying the redirect with no request, with and without `max-age` on the 301. One visit to a page carrying the fetch and the root loaded from the server. The same run against the built site gave the same result. Safari and Firefox were not run.

**Rejected.** A query on the site's own links to the root (`/?home`) loads the page, since the cache has never seen that address. The kept redirect stays in place for a typed address or a bookmark. It also puts a second address for the homepage in front of every visitor.

**Consequences.** One extra request for the homepage, once a browser. A visitor who only ever opens the bare root is not reached. The lib, the script and `test/root-refresh.test.ts` come out together after 2027-06-01 (`TODO.md`).

---

## [2026-12-03] The adoption page: a metrics policy template and clauses that adopt an edition by reference

**Context.** The second tier of the search strategy is the reader who needs a document: a finance lead asked for the company's ARR definition in writing, a buyer's adviser writing a request list, a lawyer defining ARR for an earn-out. `docs/seo/adoption-drafts.md` held a template and clauses for them and waited for a text a document could cite. GASP Standard 2026.12 was released the same day (the record below). The owner decided three points on 2026-12-03: the address, the licence and whether the earn-out clause is published.

**Decision.**

1. **The address is `/adopt/`**, a top-level page, indexed and in the sitemap. The draft's working address was `/v1/adopt/`. `/v1/` is the working text and the page is about citing a fixed edition of it.
2. **The template and the clauses are released under CC0 1.0.** A company pastes a clause into a policy or a contract with no credit line. The standard stays CC BY 4.0, so a document that sets out the standard's own text credits it.
3. **All three uses are published**: the board or investor pack, the diligence request with the seller's data-room statement and the definition for an earn-out or a covenant. One line stands over them: "Each clause is a starting point for the parties' own advisers to review and adapt; none is legal advice or drafted for a particular jurisdiction." No lawyer read the agreement clause before it went out.
4. **The page is written around the latest edition and holds none of its details.** The name, the effective date, the address and the DOI come from `editions.json` through `src/lib/editions.ts`. Each metric of the template links its anchor in the edition's document. A cut moves the page with no edit. The suite fails on an edition name or a DOI typed by hand and on a link to an anchor the document lacks.
5. **One list of blocks is the template.** `templateBlocks()` in `src/lib/adoption.ts` is printed as HTML on the page, as Markdown at `/adopt/metrics-policy-template.md` and as a Word file at `/adopt/metrics-policy-template.docx`. The Word file is written at build by `src/lib/docx.ts`: the parts as XML, zipped with Node's own zlib, the same bytes for the same blocks. A committed `.docx` was rejected because it would drift from the page. A library (`docx`, `jszip`) would have added a dependency for a document of headings, lists, two tables and links.
6. **The standard is unchanged by the page.** An election is a point the standard leaves to the company: the form reported where a metric has two, the calendar of period ends, the period of its churn rates, the segment scheme, the reporting currency and exchange rates, when it cancels for non-payment, the usage figures shown beside ARR, where standalone prices are kept, the mapping of ledger accounts to cost functions, a run rate and the matters with no rule. Two entries of the draft's no-rule list are covered by the text and left it: a paused subscription ("A paused, cancelled or expired subscription contributes nothing", `cel.md`) and a churned customer who comes back (Reactivation MRR, the table under MRR in `core.md`). Sales through resellers and marketplaces and free months at the start of a contract remain.
7. **Three quotations from outside the standard, each matched word for word against the fetched source**: SEC Release No. 33-10751, the second amendment to the Overland Financing MS loan agreement and the Delaware Superior Court's opinion in Second Run v. 1WorldSync. They sit in `SOURCES` with their addresses and a test fails on a quotation typed into the page. The draft's other quotations had come through a summarising fetch and are left out.

**Consequences.** `/adopt` is in `VALID_ROUTES`, `sourcesForPath()`, `public/llms.txt` and the commercial site's `_redirects`; the header, the footer, `/editions/` and each metric page's `#cite` section link it. `test/adoption.test.ts` holds the page to the latest edition, the template's metrics to the bundle and the formulas, the two downloads to the template and the writing rules. A new edition needs nothing here unless it drops or renames a metric of the template, which fails `templateMetrics()` at build.

---

## [2026-12-03] Editions: a fixed copy of the standard a document can cite

**Context.** Nothing named a version of the standard. `/v1/` names addresses, the package version names software and the content hash names bytes. `mirror/GOVERNANCE.md` said breaking changes wait for a `/v2/` path, while the changelog marks breaking changes inside `v1` in 1.23.0, 1.24.0 and 1.26.0, ARR's own rule among them, so a link to ARR written on 2026-11-26 now reads a different rule. The mirror had no tag and no release. The adoption page (a metrics policy template and contract clauses, drafted in `docs/seo/adoption-drafts.md`) needs a text that stays put. The owner agreed the scheme and its five choices on 2026-12-03 ("I agree with the above").

**Decision.**

1. **The site is the working text and an edition is a fixed copy of it.** A breaking change lands in the working text when it is decided and is marked in the changelog. A document that cites an edition keeps the definition it cited until it moves to a later one. `/v1/` stays as the address scheme and no `/v2/` is planned.
2. **An edition is named by year and month**: GASP Standard 2026.12. The date is in the name, as a contract cites a standard "as in effect on" a day. A second semver beside the package's would be read as the package's.
3. **The owner cuts an edition, about once a quarter.** A fixed calendar would cut when nothing had changed and one edition for each breaking change would have made four in November.
4. **The first edition is the text of 2026-12-03**, after the corrections in the record below. No edition was cut for an earlier text, since no document cites one.
5. **One document an edition.** `npm run edition -- cut <name>` in `gasp-wiki-mcp` writes `standard/editions/<name>.md`: the 18 Markdown files in order, then the canonical formulas, the datasets and the fields from the JSON files. Every heading, formula, dataset and field has an anchor with a dot in it (`core.mrr-monthly-recurring-revenue`, `formula.nrr`, `section.core`), which the id a Markdown renderer gives a heading never has. Links between the files become links inside the document. `editions.json` records the effective date, the tag, the document's sha256 and a hash of the source files. A cut can be repeated with `--recut` until the tag exists and never after.
6. **The site renders the committed document.** `/editions/` lists the editions and is indexed. `/editions/<name>/` prints the document, carries `noindex` and stays out of the sitemap and the site search, so 320 metric pages keep their place in search. Each metric page has a "Cite" section naming the latest edition and linking the metric's anchor in it. Freezing every page for each edition was rejected: it multiplies the build and puts duplicate pages in front of search.
7. **`standard-version.json` gains `edition`, `effectiveDate`, `editionUrl` and `changedSinceEdition`**, so a client can tell which edition its bundle holds and whether the text has moved since.
8. **A tag and a GitHub release in the public repository for each edition, on the owner's word.** `standard/editions/CITATION.cff` names the latest and the mirror workflow copies it to the repository root, where GitHub shows "Cite this repository". Zenodo archives a release and issues the DOI once the owner has connected it to the organisation. It reads `CITATION.cff` when there is no `.zenodo.json`, so the repository carries the one file, with `type: standard` in `preferred-citation`. `npm run edition -- doi <name> <doi>` records the DOI.
9. **`mirror/GOVERNANCE.md` states the rule** and points at the changelog for breaking changes. Its list of cases, last brought up to date on 2026-11-21, is gone.

**Consequences.**

- An edition is cut from files under `standard/` and `standard/metrics/`. A change to any of them after a cut and before the tag needs `--recut`. `npm run edition -- check` (and `test/edition.test.ts`) fails on a document that no longer matches its hash.
- The list page and the document link the tag, which answers 404 until the tag is pushed. The push, the tag and the release go together. The effective date is the day of the cut, so a release on a later day means a recut first.
- A formula correction no longer waits for a path that was never coming. It still changes a number for an implementer, so it is marked "Breaking" and recorded here.
- The package ships the new version file from its next release.
- The adoption page can name GASP Standard 2026.12. It is the next step and has questions of its own (its address, the licence of the template, a lawyer's read of the earn-out clause).

---

## [2026-12-03] Burn Multiple reads the period's burn and four entries agree with their formulas

**Context.** Five places where the standard disagreed with itself were known before the first edition was cut. The owner agreed to fix them first, by the standing rule: where the industry agrees the standard follows it. A correction that changes a number is a breaking change.

**Decision.**

1. **Burn Multiple (breaking).** The formula divided Burn Rate, which is burn a month whatever the period, by the period's net new ARR, so a quarter read about a third of the ratio. It is now `metric.burn_rate * (period_days / 30.4375) / (metric.net_new_mrr * 12)`: the period's net burn over the period's net new ARR, which is what the entry's definition said. A regression test in `execute.test.ts` holds a month and a quarter to cash burned over net new ARR.
2. **Days Sales Outstanding (DSO).** The definition read "Average days to collect payment after invoicing." The formula is receivables at period end over revenue, times the days in the period, which is the textbook DSO and measures no invoice's time to payment. The definition now reads "The days of revenue held in accounts receivable at period end, an estimate of how long a sale takes to collect." No number changes.
3. **Prepaid Credit Balance.** Three entries called it "the part of the deferred revenue balance that is prepaid consumption". That is true in the accounts and false of the two formulas: Deferred Revenue Balance reads the revenue schedule by subscription and a credit pack bought outside a subscription has no row there. The entries now say both. No number changes. A formula that reads every contract liability is a larger change and was left alone.
4. **Discount Rate.** The entry formula said "Sold price" and the canonical formula reads the quoted price over quotes sent in the period. The entry now says "Quoted price" and states the period. No number changes.
5. **Committed ARR.** The CARR entry gives Committed ARR as another name for CARR, while two entries said consumption companies use it for ARR without usage. The second use is dropped (those entries say Baseline ARR), the ATL table no longer calls ARR's Market form "Contracted ARR" and the Stripe source on Committed ARR sits under CARR.

**Consequences.**

- Burn Multiple on a quarter or a year reads about three or twelve times its old figure. A month moves by its days over 30.4375.
- GASP Standard 2026.12 carries all five.
- The ruling on DSO quotes the new definition and `rulings.test.ts` holds it to the standard.

---

## [2026-12-02] The rulings live in the MCP package and the tools link them

**Context.** The 125 rulings were a list in the site (`gasp-wiki-frontend/src/lib/rulings.ts` and seven files beside it). The MCP package reads nothing in the site, so no tool could name a ruling: an agent asked "Is a 6-month contract ARR?" got the answer from `classify_revenue` and no address for the page that answers it. The owner approved the move on 2026-12-02 ("Yes and yes").

**Decision.**
1. **The list is `gasp-wiki-mcp/src/rulings/`.** The type in `types.ts`, one file a subject and `index.ts` with `RULINGS` and the helpers. The site keeps a thin `src/lib/rulings.ts` that reads the MCP build and narrows `practices` to the keys of its own `PRACTICES`, so the pages, the tests that read the list and the registration by the list are unchanged.
2. **`rulingUrl` in `urls.ts`** writes the address and `test/urls.test.ts` checks each against the site's route.
3. **`lookup_metric` and `lookup_definition` list the rulings that name the page**, each as its question linked to its page with its answer.
4. **`classify_revenue` lists the rulings that ask the question it answered, by exact match.** A ruling with an engine input matches when the kind, the rule, the side of 12 months and the answer text at the place the ruling reads are all the same; a change ruling when the change and that answer text are. A ruling on a 6-month contract stays off a 24-month one and the pay-as-you-go ruling off an account that holds other MRR. A question no ruling asks gets no section.
5. **The tests split by what they hold.** The MCP suite holds each quoted sentence to the standard, each answer word to the engine and the links in the three tools. The site's suite keeps the writing rules, the templates and the built pages.

**Consequences.** A changed ruling needs `npm run build` in `gasp-wiki-mcp` before the site sees it. The npm tarball grows by the list (`build/rulings/`, about 170 kB unpacked). Release 1.27.0 carries it with the free plan row and is the first to list the npm package in `server.json`, so the registry workflow runs a second time after the publish. The rulings on the wider standard have no engine input and reach the tools through the pages they name.

---

## [2026-12-02] The deployment fixtures follow apache/ossie #869: `exact` is the default naming and a derived dataset's table reads are a warning

**Context.** The fixtures of 2026-11-30 followed Matthew Mullins's sketch, which had no key for the naming policy and no rule for a derived dataset whose query reads tables by name. `apply.py` filled both: `naming` as a placeholder (`upper` by default, a quoted name always exact) and a stage 2 rejection for each such table. On 2026-12-02 he opened apache/ossie #869 with the specification (`deployment/deployment.md`), discussion open until 2026-12-11 23:59 UTC. It names the key `naming` with `exact` (the default), `upper` and `lower`, folds a quoted name under a folding policy unless it has an entry, and states the derived-dataset case as a limitation of this version: the query is left as it is and nothing rejects it.

**Decision.**
1. **`apply.py` reads #869 as written.** `exact` is accepted and the default; `upper` and `lower` fold the normalized name, a quoted one included.
2. **A derived dataset that reads a table by name is a stage 2 warning.** The deployment is valid under the proposal, so `apply.py` accepts it and warns once for each table the query names. The proposal has no such diagnostic; the warning is GASP's addition and the README says so.
3. **The staged cases stay as fixtures.** Each of the twelve binds every base dataset to the `WAREHOUSE` copy and is accepted with two to four warnings. They show a valid deployment that moves nothing for the metric: the query still reads `gasp.*`.
4. **The `warehouse` deployments write no `naming`.** A normalized name is upper case, so the default resolves the upper-case copy. `postgres` keeps `naming: lower`.

**Consequences.** `upper` and `exact` resolve every GASP name alike, since no GASP identifier is quoted; the difference is held by a test on a small model in `test/ossie-deploy.test.ts`. The manifest drops `naming_key` and an accepted deployment carries its `warnings` count. If #869 changes before it merges the fixtures follow it. Matthew suggested the fixtures land in `compliance/` upstream as a follow-up pull request once #869 settles.

---

## [2026-12-02] The MCP Registry entry is `io.github.GASP-Standard/gasp-standard-mcp`, published from the mirror

**Context.** The server was never in the official MCP Registry (`registry.modelcontextprotocol.io`), which Glama, the GitHub MCP registry and the smaller directories read. `server.json` named it `dev.gasp/gasp-standard-mcp`, a domain namespace the registry grants on proof of control of gasp.dev, and no document of this project refers to that domain (`docs/seo/listings.md`, research of 2026-12-01). The registry also compares the server name with `mcpName` in the npm tarball, and npm holds 1.26.0 under the old name. The owner's "Go" of 2026-12-02 was to prepare the entry; publishing it is the owner's.

**Decision.**
1. **The name is `io.github.GASP-Standard/gasp-standard-mcp`**, in `server.json` and as `mcpName` in `package.json`. It ties the entry to the public repository.
2. **The entry lists the hosted endpoint alone until an npm release carries the name.** `server.json` at 1.26.0 holds `remotes` (`https://mcp.gaspwiki.com/mcp`, Streamable HTTP) and no `packages`, since the registry checks no package for a remote. The first release after 1.26.0 adds the npm package: `test/registry.test.ts` fails on a later version without it.
3. **It is published by a workflow in the mirror**, `publish-mcp-registry.yml` (kept in `mirror/`, copied by `mirror.yml`), run by hand. The registry grants `io.github.GASP-Standard/*` to a workflow running in a repository of the organisation through GitHub OIDC, so no token is stored. `mcp-publisher` is pinned to v1.8.21 and its Sigstore bundle is verified before it runs, as the registry's guide does.

**Alternatives rejected.** `com.gaspwiki/gasp-standard-mcp`: it needs a TXT record on the apex of gaspwiki.com and a private key kept somewhere. `mcp-publisher login github` on the owner's machine: the device flow cannot read organisation membership (registry issue #1468) and grants a personal namespace alone, and a personal access token is a secret to keep. Waiting for a release so that the first entry carries the npm package: the listing is worth having now and a later version adds it.

**Consequences.** The registry holds one entry a version and refuses a version twice, so each release bumps `server.json` with `package.json` (the test holds them equal) and ends with a run of the workflow, after `npm publish` once the entry lists the package. The file was checked against the registry's own `/v0/validate` endpoint on 2026-12-02: valid, no issues. The name is hard to change once published.

---

## [2026-12-02] A customer who moves from every paid plan to a free plan has churned

**Context.** The standard implied the answer in three places (MRR's Exclude list, Total Customers and the Customer definition) and stated it nowhere, so a reader asking whether a downgrade to a free plan is churn or contraction found no sentence to quote. The research of 2026-12-01 (`docs/seo/rule-research.md`, section 2) found practice agreed on the two points that matter: the customer leaves the customer count, and Net Revenue Retention (NRR) and Gross Revenue Retention (GRR) lose the whole amount. Seven listed companies say so by the way they define a paying customer, the SaaS Metrics Standards Board says so in words and Stripe, Baremetrics and ProfitWell document it. ChartMogul's default setting dissents. The owner's word on 2026-12-02 was "Go" to the recommendation: write it and leave out the clause on a 100% discount.

**Decision.**
1. **A paragraph under MRR**, "A move to a free plan", between late payment and stepped prices in `standard/metrics/core.md`: the MRR the customer held is Churned MRR and they are a churned customer on the day the paid plan ends. A customer who moves one subscription to a free plan and keeps another that is paid has contracted. A return to a paid plan is Reactivation MRR. The Board's sentence on the customer count is quoted and its page is in the entry's sources (read at the source on 2026-12-02).
2. **A row in the table "When a contract starts or ends"**, printed from `MOVEMENT_ROWS` in `gasp-wiki-mcp/src/recurring.ts`, so `core.md`, the churn article and the calculator page carry the same row.
3. **The data says the same.** The Customer entry in `standard/definitions.md` gains a line, and the `customer_status` description in `ontology.json` reads "at least one active paid subscription", with an account that moves from every paid plan to a free plan named as churned.
4. **A ruling page**, `is-a-downgrade-to-a-free-plan-churn`, quoting the paragraph.

**Alternatives rejected.** The clause on a full discount (a customer whose price falls to nothing): Stripe and the Board's test of generating revenue point one way and ChartMogul the other, so the standard stays silent. Calling the lost MRR contraction: the standard's Contraction MRR comes from customers who remain customers, and one who pays nothing is no longer one. A new kind of change in the calculator: a move to a free plan is the paid subscription ending, which `movement(item, "end", otherMrr)` already answers as Churned MRR, or as Contraction MRR when the customer keeps another paid subscription.

**Consequences.** No formula changes. The CEL derivation already writes a `churn` event when a customer ends at 0 (rule 5 in `cel.md`), so Churned MRR, Logo Churn Rate, NRR and GRR return the values they did. A mapping that kept an account on a free plan alone as `active` sees Total Customers fall, which corrects a mapping the Customer definition already ruled out ("Not: Trial users, free tier users"). The Ossie ontology, the reference model and six conformance files are regenerated for the field description. `recurring.test.ts` holds the row, the two sentences, the glossary line and the description, and fails if a full-discount clause enters `core.md`. It ships with the next release of `gasp-standard-mcp`.

---

## [2026-12-02] Text fixes that change no number: NPS Passives, GRR's period, the Rule of 40 forms and British spelling

**Context.** Writing the rulings on 2026-12-01 turned up places where the standard's prose disagreed with itself or with a formula (`TODO.md` backlog). Four could be fixed in words alone. The rulings and comparisons quote the standard word for word, so each fix moves with the quotations that read it.

**Decision.**
1. **NPS.** `core.md` said "Passives are not included in the calculation" while the formula divides by every respondent, as the industry does. It now reads "Each percentage is a share of every respondent, so Passives count in the base and in neither percentage."
2. **GRR's period.** `core.md` said "typically annually" and `definitions.md` "trailing 12 months". `core.md` now says the GASP Standard measures GRR over the trailing 12 months, as it does NRR.
3. **Rule of 40.** The dual-lens note gives Rule of 40-O as growth plus Contribution Margin (GM-O) and the canonical formula adds EBITDA margin to growth in `metric.arr`. The note now says the formula at the head of the entry is Rule of 40-M, the one the standard compiles, and that Rule of 40-O is worked out from ARR-O and GM-O with no compiled formula of its own.
4. **British spelling in prose** across the metric files and `definitions.md` (annualised, normalising, recognised and the rest), with the two ACV strings in `ontology.json`. The ACV quotations in `src/lib/rulings/bookings.ts` and `src/lib/comparisons.ts` follow.

**Alternatives rejected.** Renaming the metrics and terms spelt the American way in the same pass (Utilization Rate, License Utilization, Realization Rate, Recognized vs Billed, the heading "Customer (Account, Organization)", "License"): a name is a slug, an address, a graph label and an alias, so each rename is a redirect and a change to what `lookup_metric` resolves. That is the owner's decision and is listed in `TODO.md`. "Annualized Run Rate" stays as one of the names Run-Rate Revenue answers to, since people search it. Giving Rule of 40-O a compiled form: it would add a formula the entry never had.

**Consequences.** No formula, field value or identifier changes and no compiled number moves. The Rule of 40 sentence is a reading of the entry as it stood and the owner may want it worded another way. The remaining disagreements in the backlog (CSAT's wording, CAC's Include list against `cost_function`, Pipeline Coverage with no close-date filter, the two Activation Rates, ACV on a ramp) are open.

---

## [2026-12-02] Search: rulings on billing and collections, and links to rulings from glossary pages and articles

**Context.** The record of 2026-12-01 left `metrics/revops.md` outside the files a ruling can quote, so the questions on DSO and collections waited. Glossary pages and research articles named no ruling, so the 69 ruling pages took their links from metric pages, the index and the header alone.

**Decision.**
1. **A twelfth topic, "Billing, collections and revenue recognition"**, with 17 rulings in `src/lib/rulings/revops.ts` (DSO and bad debt on revenue or billings, deferred against unbilled revenue, the aging date, the Collections Effectiveness Index, partial payments, forecast and commit accuracy, the discount rate, renewal notices, invoice and quote cycle time). `metrics/revops.md` joins `StandardFile`. With the ruling on a move to a free plan the list holds 87.
2. **A glossary page lists the rulings that name it** under `#rulings` and the comparisons that have it as a side under `#comparisons` (`rulingsForPage`, `comparisonsForPage`).
3. **A research article names its rulings** in an optional `rulings` frontmatter list (12 at most), printed as "Rulings on this subject" after the body and at the foot of the Markdown twin. The churn article names 12.

**Alternatives rejected.** Rulings on three revops questions where the entry's prose and its formula disagree (below): a page would have to pick one. A sentence on the calculator page pointing at the rulings index a second time.

**Consequences.** Three disagreements found while writing the revops rulings wait for the owner in `TODO.md`: DSO is defined as "Average days to collect payment after invoicing" and computed as a ratio of receivables to revenue; the Prepaid Credit Balance is called part of the deferred revenue balance while that balance reads the revenue schedule by subscription; Discount Rate prints "(List price - Sold price) / List price" over a definition and a canonical formula on quotes sent. Questions dropped for want of a deciding sentence: unbilled revenue in DSO, forecast accuracy by category, bad debt as churn.

---

## [2026-12-01] Search: rulings across the whole standard, comparison pages and a benchmarks hub

**Context.** The seventeen rulings built earlier in the day cover one subject, what counts as recurring revenue. The owner's next word was "The goal right now is search visibility. Spawn pages that draw folks in." People search three other shapes the standard already answers: a disputed question about any metric ("does CAC include salaries", "can GRR be over 100%"), a pair ("NRR vs GRR", "bookings vs billings") and a benchmark ("good NRR for SaaS").

**Decision.**
1. **Rulings on the rest of the standard.** 52 more, 69 in all under eleven topics, in four files beside the first list (`src/lib/rulings/retention.ts`, `efficiency.ts`, `bookings.ts`, `operations.ts`). The rule is unchanged: each quotes the standard word for word, opens on Yes, No or In part and a question with no rule gets no page. Nine questions were dropped for that reason (remaining performance obligations, sales tax in ARR, NPS passives, "no decision" in win rate, late closes in quota attainment, business hours in resolution time, ARPU, gross burn, EBITDA against operating margin).
2. **Comparisons.** A page type at `/v1/compare/<a>-vs-<b>/` with an index: 24 pairs under six topics. One sentence a page is written by hand (the difference, also the meta description); the rest is each side's definition, formulas, unit, Include and Exclude lists, inputs and fields read from the bundle, so a page cannot drift from the entries it compares.
3. **Benchmarks hub.** `/v1/benchmarks/`, one page with the benchmarks section of every metric that has one, by department, each under its own anchor and linked to its metric page. The page holds no figure of its own.
4. **Linked both ways.** A metric page lists its rulings, its comparisons and a link to the hub; the header, the docs sidebar and `llms.txt` carry all three.

**Alternatives rejected.** A benchmark page a metric (the metric page already has the section; a second page with the same ranges would compete with it). Comparison pages written as articles (24 handwritten pages restating the standard would drift from it; one sentence each is what a person can keep true). A card that prints the first item of each Include and Exclude list (it read as the whole list, so the lists print whole). Rulings that answer from outside the standard where it is silent (the owner's bar is agreed industry practice or silence).

**Consequences.** Six pairs have both a ruling and a comparison (logo churn and revenue churn, ACV and ARR, MQL and SQL, win rate and close rate, ARR and revenue, billings and revenue): the answers agree and the pages link each other, and a search engine may pick either. The rulings and comparisons quote the standard as it is written, American spellings included. Writing them turned up places where the standard's text and its formulas disagree, one of which changes a number (Burn Multiple on a period longer than a month); they are listed in `TODO.md` for the owner and nothing in `/standard/` was changed. `metrics/revops.md` is outside the files a ruling can quote, so questions on DSO and collections wait.

## [2026-12-01] Search: one page a disputed question, the answer in its first sentence

**Context.** The owner asked for a search strategy: the terms to target, how to get them reflected in Google and how to get the standard's sentences into the summary above the results. A check in Chrome on 2026-12-01 found an AI Overview on six of six dispute queries ("is a 6 month contract ARR", "do paid pilots count as ARR" and four more) and gaspwiki.com cited in none. Head terms ("what is ARR") belong to vendors with a decade of links, and the owner's own reading of the audience was that a person asking what ARR is has no dispute to settle: "folks with disagreements, or m&a, or some such". Google builds a summary from visible text near the top of a page whose meaning is closest to the question. No markup forces a quotation, collapsed text is used less, FAQ rich results are retired and Google ignores `llms.txt`.

**Decision.**
1. **Rulings.** A page type at `/v1/rulings/<slug>/` with an index at `/v1/rulings/`: the h1 is the question as people ask it, the first sentence is the answer word (Yes, No or In part) and the rule, then the standard's own sentences quoted word for word, a worked example computed by `gasp-wiki-mcp/build/recurring.js` with a link that opens the calculator on the same contract, what listed companies report (from `PRACTICES` alone) and related rulings. The list is `gasp-wiki-frontend/src/lib/rulings.ts`. A ruling restates the standard and decides nothing new: a question the standard has no rule for gets no page.
2. **Titles and descriptions from one helper.** `src/lib/seo-meta.ts` writes every metric and glossary title and description: "Name: Formula and Definition" (or "Name: Definition" with no formula), a description of 70 to 160 characters that ends on a full stop and is shared with no other page. Canonicals carry the trailing slash the pages are served with.
3. **Out of the index.** The twelve cross-reference stubs leave the sitemap and stay canonicalised to the entry they name. The `pages.dev` preview host answers `X-Robots-Tag: noindex` through `public/_headers`.
4. **Markup that matches the page.** The homepage's FAQPage block is removed (its questions were in no visible text). Each DefinedTerm on the homepage, the department pages and the glossary index carries its description and its URL from the data.
5. **Head terms are left to others.** No page is written to rank for "what is ARR". The term tiers, the monthly list of 25 queries and the results table are in `docs/seo-strategy.md` (private).

**Alternatives rejected.** FAQ blocks on the metric pages (collapsed, and the rich result is gone). Longer metric pages aimed at head terms (the entry is the standard's text, and padding it for search would change the reference voice). A ruling for each of the four gaps researched the same day (pause, paid to free, a returning customer, currency): the standard states no rule for them yet, so they wait on the owner (`TODO.md`, `docs/seo/rule-research.md`).

**Consequences.** A ruling quotes the standard, so a change to a quoted sentence fails `test/rulings.test.ts` until the ruling is rewritten, and its answer is held equal to the engine's for the same input. Metric pages gain a "Rulings" section (`#rulings`) listing the questions their entry decides. The section title "Practice elsewhere" on a ruling is the agent's wording and the owner's to change. Held back: an adoption page with a policy template and contract clauses, which needs an edition of the standard a document can cite. The standard has none today: `standard-version.json` carries counts, a hash and a build date, the mirror has no tag or release and breaking changes have landed inside `v1`.

---

## [2026-11-28] The calculator answers on arrival: the guessing game is removed

**Context.** The record below shipped that morning with a game: a reader with no question in the address was dealt five contracts and guessed yes or no before each answer showed. The owner reviewed the live page the same day: "this is not right. It should be a calculator to settle disputes, not a quiz game". Two people who disagree about a contract come to the page for the answer and the rule behind it. A game puts a guess between them and that answer and reads as a pastime, which is the wrong register for the page meant to be the authority on the question.

**Decision.**

- **The game is removed.** The deck, the guess buttons, the score, the share of a score and the closed section "Show the answer" are gone from the island and the lib. The page opens on its first example, a six-month contract with no renewal, with the answer showing: the word in the band and the rule under it.
- **The band's one action is the link.** "Copy link to this answer" (on a phone, "Copy link") writes the question into the address and copies it, so one side of a dispute sends the other the same contract with the same answer.
- **The page's one sentence says what it is for.** "Describe a contract and settle whether it counts as recurring revenue."
- **Everything else in the record below stands.** The calculator first, the question as one sentence, the answer as one word in the band, the short address and the first-screen measurement.

**Alternatives considered.**

- *Keep the game behind the "Play" link in the examples column.* It would still be a quiz on the page that settles disputes, with its own state, wording and tests to keep. Removed whole.
- *Take the short address out with the game.* It was live and is the address a person says aloud or types. It stays and Cloudflare keeps the query across it.

**Consequences.**

- On a 375 by 667 phone the page opens with the sentence ending at 431px and the answer at 608px. `scripts/first-screen.mjs` measures four states: as the page opens, a question in the address, a change in the address and a contract with several lines.
- `test/does-it-count.test.ts` fails if a game, a guess, a score or a card returns to the island or the lib. It fails too if the served page puts a closed section between the reader and the rule.
- The "Guess first" paragraph of the record below and its 590px and 660px figures describe a page that was live for part of one day.

---

## [2026-11-28] The calculator opens the page, asks in one sentence and deals five contracts to guess

**Context.** The owner asked for the calculator at `/research/does-it-count` to be more prominent ("On mobile i still need to scroll through text. Lets make this the authoritive source for this -which unfortunately means it should be the most accessible and fun"). On a 375 by 667 phone the page showed the article header, the byline and two paragraphs before the first question, and the form of 2026-11-27 asked in rows of chips (what is sold, the term, two yes or no questions), with the verdict held at the foot of the screen. Four changes were proposed and the owner took all of them ("All of the above homie").

**Decision.**

- **The calculator is the first thing on the page.** `ResearchLayout` takes `compact`: the header is the title and one sentence, and the byline and the two paragraphs of introduction follow the calculator. The tables, the method and the links below are unchanged.
- **The question is one sentence.** "A customer buys product access for 6 months with no renewal, for $30,000 in total." Each underlined phrase is a choice and opens the browser's own list, so a phone shows its native picker and a screen reader reads a named list; an amount is typed in the sentence. The sentence asks in the order of the test and replaces the chip form at every width. Its words are the engine's: `kindNoun` in `recurring.ts` names the kind and a test holds the sentence equal to the title `describeContract` gives the same contract.
- **The answer is one word.** Yes, No or In part for a contract, under "In MRR and ARR?", and Yes or No for a change, under "Moves MRR?", with the headline of 2026-11-27 beside it. The word is a field of the answer: `verdict.counts` for a contract, the count of lines that count for several and the `mrr` place of a change. It sits in one band between the sentence and the answer in full. The band holds under the site header and, while a question taller than the screen is above it, at the foot of the screen.
- **Guess first.** A reader who arrives with no question in the address is dealt five contracts from the examples, one at a time: Yes or No, then the word with "You and the GASP Standard agree." or "You said yes. The GASP Standard says no.", then the next. After five the band shows the score with a button to share it. The answer to each card is the assessment the calculator already shows, hidden until the guess, and the served page holds it in a closed section named "Show the answer". Opening that section ends the card with no point. Changing any phrase of the sentence, choosing an example or arriving with a question in the address leaves the game.
- **A short address.** `/does-it-count` answers 301 to `/research/does-it-count`. A shared score carries it. The canonical address and the one `classify_revenue` prints stay `/research/does-it-count`.
- **The first screen is measured.** `npm run first-screen` opens the built page in headless Chrome as a 375 by 667 phone and fails when the question or the answer ends below the first screen. The suite runs it where Chrome is installed.

**Alternatives considered.**

- *Keep the chips and shorten them.* The four questions of the test as buttons are a row or more each on a phone. A sentence takes 144px at 375px wide and reads as the question it asks.
- *Custom lists in place of native ones.* A custom list needs its own keyboard and screen reader handling and gives a phone a worse picker than its own. The native `<select>` laid over the words is the accessible one at no cost.
- *A game on its own page.* The same engine and the same answer would sit at two addresses, and a reader who finishes the game would be a step from asking their own question. In the calculator the fifth card ends on the form.
- *A leaderboard or a stored score.* It needs storage and an identity for a page with neither. The score lives in the page until the reader leaves and in the text they share.
- *Move the page to `/does-it-count`.* The article index, the tool and three places on the site link the research address, and the page is an article with its tables and sources. A redirect gives the short address without a second canonical.

**Consequences.**

- On a 375 by 667 phone the sentence ends at 431px and the band at 590px before a guess, 660px after one and 588px for a question in the address. A change ends at 603px and a contract with several lines holds its band at the foot of the screen. At 320 by 568 the sentence fits and the two guess buttons end below the first screen.
- The answer in full for the first card is closed until the reader guesses, so a visitor sees the question before the rule. The served page still holds every row.
- `recurring.ts` gains one export, `kindNoun`, for the next release of `gasp-standard-mcp`. No rule, address key or tool output changed.
- Cloudflare carries a query across the redirect (checked on the live site after the deploy: `/does-it-count?kind=subscription&term=1&renews=1&monthly=500` answers 301 to the page with the same query). The site prints the short address with no question after it.
- `test/does-it-count.test.ts` holds the sentence against the engine's titles, the word for every kind and change, the game's state, the redirect, the order of the page and the built page; `scripts/first-screen.mjs` holds the measurement.

---

## [2026-11-27] A metric page prints its whole entry, each block with the section it follows

**Context.** The metric page template printed what the parser extracts from an entry: the definition, the formula block, the benchmarks, what it tells you, the common mistakes and the sources. An entry in `standard/metrics/*.md` says more than those fields hold. Measured against the built site, 941 of the 2,517 lines of the entries were absent from 215 of the 320 metric pages: the note under ARR on the two readings of the abbreviation, the year-or-renewal test and its two tables under MRR, include and exclude lists, targets, examples and most of the text of the dual-lens forms. The department page printed all of it, so the rule a reader needed sat one level up from the page a search lands on. The owner's answer to the note was "Fix it".

**Decision.**

- The page keeps its fixed order of sections and its anchors. Links from other pages, the tools and the research articles point at them, and a reader finds the formula in the same place on every metric.
- `splitEntry` in `gasp-wiki-frontend/src/lib/metric-entry.ts` cuts the entry into those sections and every line lands in one of them. Six labels open a section (Definition, Formula, Benchmarks, What it tells you, Common mistakes, Sources). A block under any other label stays with the section it follows, in the order the entry gives, so the standard decides where a note reads and a new label needs no code.
- Each section prints its authored markdown through `markdownFragmentToHtml`. The template formats nothing by hand: the earlier code that split sources and benchmarks into fields is removed.
- The derived blocks (the computable definition, the data requirements, the access classification) stay after the formula. They come from `formulas.json` and the ontology and the entry's text never restates them.
- The `####` parts of an entry are the dual-lens section: one card a form under the entry's own heading, the bridge outlined with a dashed line and the dual-lens note as a callout.
- A cross-reference prints its own lines in the notice and the entry it names below. An entry with no labelled section prints where the opening line goes.
- A `**Sources:**` line written on one line prints as a list, split at the commas outside brackets.

**Alternatives.** Printing the entry as one block of markdown under the header, as the department page does: every line arrives, the anchors and the derived blocks lose their place and each page reads differently. Teaching the parser a field for each label: the labels are open (the entries use more than a hundred) and each new one would need code in the parser, the types and the template. Moving the notes in the standard under the six labels: the standard's text would bend to the site.

**Consequences.** A line added to an entry reaches its page with no change to the site. `test/metric-entry.test.ts` fails when the splitter drops a line of any entry or a link has no address, and the built-page group in `site-quality.test.ts` fails when a line is absent from its page, a markdown marker prints as text or a link lands on a missing page or anchor. The same scan found 21 pages widening a 320px phone, where the breadcrumb and the rows of the Related Metrics panel held one line: both now wrap and a test holds it. The MCP tools print the parsed fields, so `lookup_metric` still lacks these notes. Carrying them there changes tool output and belongs to a release the owner decides.

---

## [2026-11-27] ARR is Annual Recurring Revenue; an annualised run rate is Run-Rate Revenue, a glossary term with no formula

**Context.** The owner asked: "Do we do enough to handle arr as annual recurring revenue vs arr as annualised run rate?" The answer was not quite, on three counts. The note in the ARR entry of `standard/metrics/core.md` read "ARR is used to mean two things in the industry: Annualised Run Rate = MRR × 12 ... Annual Recurring Revenue = Sum of annualised contract values ... Both are valid", which gave the name of a different measure to one of two ways of computing ARR. The ARR entry called ARR a run rate in three places and the MRR entry in one. And a lookup for "annualised run rate", "annualized run rate", "revenue run rate" or "run-rate revenue" resolved to nothing, so a company that reports a run rate as ARR had no term to be mapped to. Three changes were put to the owner, who answered "Sounds good and lets commit. Yes I want it added for 1.26.0".

**Decision.**
1. **ARR in the GASP Standard is Annual Recurring Revenue.** The note names the two readings of the abbreviation: Annual Recurring Revenue, which is ARR, and an annualised run rate, the revenue of a recent period multiplied up to a year whatever its kind, which is Run-Rate Revenue and a measure of its own. It then states that ARR itself is computed two ways (MRR × 12 or the sum of annualised contract values) and that the standard uses MRR × 12, the SaaS Metrics Standards Board's formula. A company that reports a run rate names it Run-Rate Revenue and states the period it annualised.
2. **Run-Rate Revenue is a glossary definition** in Revenue Terms (`standard/definitions.md`, slug `run-rate-revenue`), with the names it goes by on an `Also called` line: Annualised Run Rate, Annualized Run Rate, Annual Run Rate, Revenue Run Rate and Annual Run-Rate Revenue. It points to ARR, to ARR Including Usage Run-Rate (the figure for usage beside recurring revenue) and says what it holds that ARR leaves out: usage no commitment covers, fixed-term revenue, credits bought once and services. The glossary's ARR entry and the ARR Including Usage Run-Rate entry in `finance.md` each point back to it.
3. **The entries stop calling ARR a run rate.** ARR "states the recurring revenue in place on one day as a yearly figure" and is "a measure at a point in time", the Board's phrase. The common mistake "Mixing definitions without declaring which one you're using" becomes reporting run-rate revenue under the name ARR.
4. **A glossary term answers to the names on its `Also called` line.** `parseDefinitions` reads the line into `Definition.aliases` and `findDefinition`, `resolveMetric`, `search` and the "Did you mean" list match them, exactly and ignoring case like every other lookup. The line was already on 21 entity terms (Campaign, Ticket, Plan and the rest) and nothing read it, so those 33 names resolve from this change too: "Support Case" finds Ticket and "Tier" finds Plan. A metric name still wins, since `resolveMetric` tries metrics first, and a test fails on an alias that two terms claim or that is a term's or a metric's own name.

**Sources.** Each quotation was read on the page.
- Stripe, "What is annualised run rate (ARR)?" (https://stripe.com/gb/resources/more/what-is-annualized-run-rate-arr-how-to-calculate-arr-and-use-it-strategically, the address that serves this spelling, last updated 18 March 2026): "Annualised run rate deals with all kinds of revenue, while annual recurring revenue looks only at recurring revenue from established contracts and subscriptions." The same page: the two "share the same abbreviation, but they serve different purposes" and the calculation is "Multiply the revenue of a recent period by the number of those periods in a year."
- SaaS Metrics Standards Board, Annual Recurring Revenue (https://www.saasmetricsboard.com/annual-recurring-revenue): "ARR should not include one-time fees or professional services even if they are recurring", "ARR = (MRR x 12)" and ARR as "a measure at a point in time".
- DigitalOcean, Form 10-K for 2024 (https://www.sec.gov/Archives/edgar/data/1582961/000158296125000035/docn-20241231.htm): the company reports Annual Run-Rate Revenue under the abbreviation ARR and, from the fourth quarter of 2024, multiplies the revenue of the most recent quarter by four where it had multiplied the last month by 12. The standard paraphrases this and quotes none of it: sec.gov refuses a scripted request without a declared contact, so the filing was read through the fetch agent, and the figure's name and the change of method were checked against the company's third quarter 2025 results release, read directly.

**Alternatives.**
- **A metric with a formula.** Declined. Practice splits on the period: a month by 12 or a quarter by four, and DigitalOcean moved from one to the other. Where practice splits the standard stays silent, so the term is defined and the period is the company's to state. A company that wants the figure has Revenue (GAAP) for the period and one multiplication.
- **Leave the note as "both are valid".** Declined: it called MRR × 12 an annualised run rate, which is the conflation the question was about.
- **"ARR" or "Run Rate" as other names of the term.** Declined. ARR resolves to the metric, and a bare "run rate" could as well be Usage Run-Rate: it stays a near miss whose suggestions list both.

**Consequences.** No formula changes and no number moves. The glossary holds 123 definitions (110 SaaS domain and 13 framework). The Ossie reference model and the Core example change in the ARR descriptions only. `Definition` gains the optional `aliases`; a bundle written before 1.26.0 has none and resolves as before. `test/tools.test.ts` holds the lookups, the collision rule and the wording of the ARR entry ("the glossary's other names"). The next release is 1.26.0, with the usage change below.

---

## [2026-11-27] Usage above a commitment is Consumption Revenue: outside MRR, ARR and every MRR movement, inside Usage Run-Rate

**Context.** The owner read the calculator's answer for usage above a commitment and asked: "One thing, is usage above a commitment counted in mrr and arr? The calculator says yes but this feels wrong." The row of the table under MRR read "Yes, for the period billed" (2026-11-26) and the Exclude lists of MRR and CARR had been reworded that day to agree with it. The numbers already said no. MRR is `sum(field.mrr where field.subscription_status = 'active') at period_end`, read from the subscription snapshot, which never held the overage, so no MRR, ARR or CARR value carried it. The overage reached the revenue ledger another way, through the derivation of 2026-11-04: an `expansion` on the last day of the usage period and a `contraction` the day after, both tagged `usage_realisation`. Expansion MRR, Net New MRR and NRR-O counted the first and Contraction MRR the second, and since 2026-11-26 GRR and Revenue Churn Rate carried a term that took the second out again. Usage Run-Rate left overage out on the ground that MRR held it, so ARR Including Usage Run-Rate carried it nowhere.

Three changes were put to the owner, who answered "Yes all 3".

**Decision.**
1. **MRR, ARR and CARR say no.** The row reads "Usage above the commitment | No. Consumption Revenue | No". The Exclude list of MRR reads "Usage no commitment covers: usage billed above a commitment and usage billed on demand", the paragraph under it quotes the SaaS Metrics Standards Board and the CARR Exclude list says the same. `recurring.ts` answers no for the kind with the line Consumption Revenue: the `"period"` verdict is gone, so every verdict is yes or no. The amount asked for is the amount charged and the answer names Billings, Consumption Revenue on the basis `overage` and Usage Run-Rate. No MRR, ARR or CARR value changes.
2. **Usage Run-Rate reads `overage` beside `on_demand` and `top_up`.** It is the annualised usage no commitment covers, so ARR Including Usage Run-Rate counts every dollar of usage once: the commitment in ARR and everything above or outside it in the run-rate.
3. **Usage above a commitment has no Revenue_Event.** The derivation "Deriving Usage Realisation" and its credit-ledger form leave `cel.md` and `cel.ts`. `expansion_classification` loses the value `usage_realisation` and keeps five. NRR-O counts expansion tagged `same_product`. GRR is `(metric.mrr at period_start - metric.contraction_mrr - metric.churned_mrr) / metric.mrr at period_start` over the opening cohort and Revenue Churn Rate `(metric.churned_mrr + metric.contraction_mrr) / metric.mrr at period_start`: the carve-out of 2026-11-26 is gone because nothing is left to carve out. The Adjusted forms and CARR net of known churn drop the clause that set the tag aside. The cohort table `gasp_account_cohorts` loses its `usage_reversal` column. `derive_cel` loses `usage` and `usage_source` and keeps `source` and `target`; `target: credit_event` still writes the overage of the usage records as `Credit_Event` rows. The retention of usage is read by Consumption Net Revenue Retention, on its own basis and under its own name.

**Sources, each found word for word in the page.**
- SaaS Metrics Standards Board, "Annual Recurring Revenue" (https://www.saasmetricsboard.com/annual-recurring-revenue): "The revenue associated with usage based pricing that exceeds committed minimums (overages) should not be part of ARR - regardless of the overage being invoiced." and "Invoiced amounts over the subscription agreement should not be considered as ARR."
- Dynatrace, Form 10-K for the fiscal year ended 31 March 2026: "We exclude from our calculation of ARR any revenues derived from month-to-month agreements and/or product usage overage billings."
- Stripe, subscription analytics (https://docs.stripe.com/billing/subscriptions/analytics): "MRR calculations exclude any taxes applied to the subscription, any subscribers on free plans, and any metered (usage based) products."
- SaaS Metrics Standards Board, "Net Revenue Retention", Nuance #6 (https://www.saasmetricsboard.com/net-revenue-retention): "There is debate on the inclusion of usage-based pricing revenue greater than the committment level (overages) in the NRR calculation." It adds that variable revenue, where a company includes it, "should be clearly highlighted and consistently applied in all revenue based retention metrics". Its GRR page recommends "excluding variable revenue from usage-based pricing in the GRR calculation" (quoted in the record of 2026-11-26).

On ARR the Board, a listed filer and a billing vendor agree, so the rule is written (the owner's rule of 2026-11-26). On NRR the Board records a debate and asks for one treatment across the revenue retention metrics. GASP already kept overage out of GRR, so keeping it out of NRR is the consistent reading and Consumption Net Revenue Retention is where a company that wants usage in a retention figure reports it.

**Alternatives considered.**
- *Change the row and the calculator and leave the ledger as it was.* MRR would say no while Expansion MRR and NRR said yes for a month, and the movements would no longer describe the MRR they are meant to explain. The GRR term of 2026-11-26 was already a patch over that.
- *Leave Usage Run-Rate on `on_demand` and `top_up`.* Once overage is in no MRR metric, no annualised figure would carry it and ARR Including Usage Run-Rate would understate a company with a commitment and regular overage.
- *Keep `usage_realisation` as a declared value with no formula reading it.* A value no rule writes and no metric reads invites a ledger that still holds the pairs, which GRR would then count as revenue lost.

**Consequences.**
- **Governed breaking changes.** For a company with overage, Usage Run-Rate and ARR Including Usage Run-Rate rise by four times the overage of the trailing three months (the synthetic data at June 2026: 18,640 where the formula gave 11,640). Expansion MRR and Net New MRR lose the overage in the month it was billed, Contraction MRR loses its reversal in the month after and NRR over a period that held one without the other moves by it. GRR and Revenue Churn Rate return the values of the 2026-11-26 formulas, since the term they dropped removed rows that no longer exist. A company with no overage sees every value as it was.
- A ledger that still holds the pairs has to drop them. The tag is no longer a declared value, so the expansion tag check fails on a row that carries it.
- This supersedes the realised usage half of the 2026-11-04 record (the invoice derivation stands), the second half of the 2026-11-26 credit pack record (the GRR term; the pack rule, `top_up` and `pay_as_you_go` stand) and the row "for the period billed" with the Exclude wording of the 2026-11-26 year-or-renewal records.
- `standard/metrics/core.md`, `finance.md`, `definitions.md`, `overview.md`, `atl.md`, `cel.md`, `formulas.json` and `ontology.json` carry the rule; the exports, the Ossie files, the example and three conformance models are regenerated and no conformance expected value moves. The anchor `cel.md#deriving-usage-realisation` no longer exists.
- The Stripe worked example derives twelve events where it derived sixteen: the metered item's usage adds none.
- The calculator's headline for the kind reads "Consumption Revenue" over "Outside MRR and ARR", the first tile says No and the amount field asks for the amount charged. The churn article's table, formula block and usage paragraph follow, with the Board's sentence quoted.
- Tests: `cel.test.ts` ("usage above a commitment": no Revenue_Event from either source, no event on a day usage ran over, the credit ledger's overage rows), `execute.test.ts` (no MRR metric reads the credit ledger or the usage records, a further month of overage moves none of them, Usage Run-Rate with its regression value, GRR equal to one minus Revenue Churn Rate), `ossie-model.test.ts` (no cohort column for usage), `formulas-data.test.ts`, `recurring.test.ts`, `tools.test.ts`, `vendor-fixtures.test.ts` and, on the site, `does-it-count.test.ts` with the regression for the old headline.
- The enum, the tool parameters, the cohort column and four metric values change, so the next release is 1.26.0 with each listed as breaking in `CHANGELOG.md`. The Ossie examples pull request carries the files from before and its branch needs regenerating (`docs/ossie-example-pr.md`).

---

## [2026-11-27] The calculator leads with the verdict and keeps it in view

**Context.** The calculator at `/research/does-it-count` grew in three steps over two days: one contract, then every metric it reaches with several lines and changes, then the customer choice and the unpaid contract. Each step added to the page and none rearranged it. The owner asked for a review ("Is the calculator as clean and user friendly as it could be, feels a little jank. Lets take a step back and review what we have, plan a design around that"). The review found the answer below the fold on a phone, 17 examples ahead of the first question, a term set by a slider with a number beside it, renewal and an earlier term as checkboxes under the slider and a list of up to 18 metrics in which the ones a contract stays out of outnumbered the ones it reaches. The owner approved the plan and chose to collapse those ("Ya you're on the right track. Lets collapse also and go for it on prod").

**Decision.**
- **One headline states the verdict and stays in view.** It says where the money is reported and how much: "Counts in MRR and ARR" with the MRR and ARR, or the line it is reported on with the amount and "Outside MRR and ARR" beneath. A contract with several lines says how many count and a change names its movement. From `lg` the headline holds under the site header at the top of the answer; on a phone it holds at the foot of the screen and updates with each tap. On a screen under 500px tall, which is what a high zoom makes of a tall one, it scrolls with the page.
- **The form asks in the order of the test.** What is sold (six families, then the kind), how long it runs (one chip each for 1, 3, 6, 12, 24 and 36 months, no end date, or another term typed), whether it renews and whether it follows an earlier term as two yes or no questions, then the amount. The customer, further lines and the bundle price sit under "More about this contract", closed for a new customer with one line and opened by an example or an address that uses them.
- **Five examples show and the rest are one step away.** The first four are the ones the homepage prints. A reader who arrives on a later example finds the full list open with that one chosen.
- **The answer has three layers.** The verdict with its three tiles, the rule and the timeline; the first day, the last day and the customer; then sections that open and close. The metrics a contract reaches are open and the ones it stays out of are closed, as are the quotations from other standards and the tool arguments for an agent.
- **A contract with several lines is one list.** Each line is a row with its own headline and amount, and a row opens to that line's full answer. The totals and the bundle allocation follow.
- **The island still decides nothing.** The three headline functions in `src/lib/does-it-count.ts` read fields of the answers from `recurring.ts`. No rule, address key or tool output changed.

**Alternatives considered.**
- *A mockup first.* Offered and declined: the page has little traffic and a live page is the faster way to judge the layout.
- *Leave the metrics a contract stays out of open.* They are most of the list for most contracts and push the quotations and the agent's arguments far down. Closed, they are one line with a count and still in the served page.
- *A wizard, one question to a screen.* The test has four inputs and the reader learns from watching the verdict move as one changes. A form with the verdict in view keeps that.
- *Sections that render when opened.* A crawler and a reader without JavaScript would lose the closed ones. `<details>` keeps every row in the page as served.

**Consequences.**
- The page as served holds the same text as before under different headings; the closed sections are in the HTML.
- A phone gives about 125px at the foot of the screen to the headline while the reader is in the form. Controls that take focus stop clear of it.
- The slider is gone, so a term other than the six offered is typed (1 to 120 months, as the address already allowed).
- `test/does-it-count.test.ts` holds the headline for every kind, the order of the form, the examples, the sections and the built page.

---

## [2026-11-27] An unpaid contract leaves MRR on the day it ends and the standard names no earlier day

**Context.** The late payment rule of 2026-11-26 said a subscription cancelled for non-payment is Churned MRR "on the day it is cancelled". The owner read the calculator and pointed at the case the wording hides: a customer on a contract with a committed term who stops paying, or asks to leave, is invoiced to the end of the term whatever the day of the request, so the day the revenue stops is the day the contract ends. "The day it is cancelled" could be read as the day of the missed payment, the day of the request or the day the contract ends. A source check on 2026-11-27 (about 450 listed filers, the SaaS Metrics Standards Board, ChartMogul, Chargebee, Stripe, Maxio and Dave Kellogg; `docs/year-or-renewal-open-cases.md`, section C) found no source that treats a committed contract differently from a card plan and no agreed day on which an unpaid account leaves MRR before its contract ends.

**Decision.**
- The day is the day the subscription ends. The row of the movement table reads "Churned MRR and a churned customer, on the day the cancellation takes effect and the subscription ends" and the paragraph under MRR in `core.md` adds that the day can fall after the day the payment was missed.
- A contract with a committed term, one the customer has agreed to pay for to its last day, is read by the same rule and gets its own row: while the company holds the customer to the term the contract is invoiced and keeps its MRR, whatever has been paid and whenever the customer asked to leave. It is Churned MRR and a churned customer on the day the contract ends, whether the company ends it early or the term runs out with no renewal.
- An invoice left unpaid stays in Billings under its payment status and enters Bad Debt Rate when it is written off. Both metrics already say so; the paragraph links them.
- `recurring.ts` gains the row and a twelfth change kind, `unpaid_in_term`, with its label, rule, preset and address. It moves nothing in MRR, names Billings and says the customer churns on the day the contract ends. `late_payment` names Billings too. The calculator and `classify_revenue` print both from the same functions.
- "Committed term" is the phrase, since "fixed-term" in the standard means product access under 12 months with no renewal.
- The standard states no number of days past due and no test of collectability. A company that closes a subscription under its collections policy has ended it and that day is the churn date.
- Closed by the owner after the release ("I think we count mrr until it ends in this case. Separate reporting can handle 'expected churn'."): a contract the company doubts it will be paid for counts in MRR until it ends, as the rule above reads. Churn a company expects is reporting of its own, apart from MRR. The standard already carries two such figures, CARR net of known churn and CARR net of forecast churn, and no metric is added. The answer for `unpaid_in_term` states the rule and takes the monthly value; it computes no figure for the invoices still to come.

**Sources, each found word for word in the page on 2026-11-27.**
- SaaS Metrics Standards Board, "Annual Recurring Revenue": "ARR should be reduced by churned ARR in the month the down-sell or churn contractually occurs." and "Churned ARR should not be deducted from ARR upon learning about known churn in the future."
- ChartMogul Help Center, "Handling past-due subscriptions": "Delinquent subscriptions will remain Past Due (and contribute to MRR) until they are explicitly cancelled (default)".
- Chargebee, "Monthly Recurring Revenue": "Subscriptions in dunning are considered Active until the dunning period ends."
- Dave Kellogg, Kellblog, 27 December 2016, on the other side: "we need to remove Foxtrot from the ARR base at some defined number of days past due (e.g., 90) or when we lose hope of collection (e.g., bankruptcy)".
- EnerNOC, Form 10-K for fiscal 2015, also on the other side: churn is ARR lost "for any reason including, but not limited to non-renewal, early termination, or ongoing non-payment".

**Alternatives considered.**
- *A rule that takes an unpaid account out after a stated number of days, or when collection is judged unlikely.* Kellogg and one former filer support it, the vendors offer it as a setting beside a default that waits for the cancellation and the Board's text is contractual. Practice splits, so the standard stays silent (the owner's rule of 2026-11-26).
- *Widen the `late_payment` answer and add no kind.* The reader with this case would have to find it under a label about a late payment on an open subscription, and the answer could not name the day the contract ends.
- *A `past_due` value for `subscription_status`.* The field keeps its four values (2026-11-26): a past-due subscription is `active`.

**Consequences.**
- No formula, field, dataset or number changes. The rule of 2026-11-26 stands and is stated more exactly.
- `change` in `classify_revenue` accepts a twelfth value, an addition to the tool's input, so the next release is a minor one.
- The churn article reprints the table and says who chooses the day, with the ChartMogul and Kellogg quotations and both pages in its sources.
- `recurring.test.ts` holds the row, the kind, the sentences in `core.md` and the absence of a day count; `tools.test.ts` and `does-it-count.test.ts` hold the tool's text and the calculator's preset.
- The same day the calculator gained a "Three-year contract" preset (the preset "One fixed year" is now "One year, no renewal") and asks who the customer is as one choice of four with "A new customer" first, in place of three boxes. The address keys `other`, `returning` and `trial` are unchanged.

---

## [2026-11-27] NRR-M counts every expansion and reactivation and reads no tag

**Context.** The Market form of Net Revenue Retention (NRR-M) summed the expansion and reactivation events of cohort customers whose `expansion_classification` was one of six listed values. The enum has six values, so on tagged data the filter left out nothing. An event with no tag failed it, since a null is in no list. `derive_cel` writes the ledger with an empty tag (`cel.md`, step 6): a subscription ledger shows that MRR moved, not what was bought. A company on a derived ledger therefore reported an NRR-M with no expansion in it until every event was tagged. With an opening cohort of $100,000, $10,000 of expansion, $3,000 of contraction and $2,000 of churn the main formula gives 105% and NRR-M gave 95%. The record of 2026-11-26 below left the question open and called the filter the way the M form leaves out expansion a market reader would not count. That reading was wrong: the form's own note says it counts every classification and the Operating form is the one that selects. The owner's rule of agreed practice or silence does not reach the point, because the tag is the Attribution Taxonomy Layer's own and no filer or vendor publishes a rule for an event that lacks one. Shown the choice, the owner took the recommendation: "Yes, your recommendation".

**Decision.**
- `nrr.forms.M` in `standard/formulas.json` sums `field.mrr_change where field.event_type in ('expansion', 'reactivation')` with no condition on `expansion_classification`. The cohort, Contraction MRR and Churned MRR are as they were.
- The column `expansion_mrr_m` of the cohort table in `gasp-wiki-mcp/src/ossie/cohorts.ts` carries the same sum, so the Ossie export serves NRR-M from that column as before.
- ATL Rule 2 stands. Every expansion, contraction and reactivation event carries one tag and the readiness check `expansion_tag:revenue_event` fails on an event without one. NRR-O and ARR-O read the tag, so the check still names NRR and ARR.
- `core.md`, `atl.md`, `cel.md` and the description of the field say that NRR-M reads no tag.

**Alternatives considered.**
- *Have `derive_cel` write a default tag.* A default states something the ledger does not know. `same_product` would put every price rise and cross-sell into NRR-O and keep them in ARR-O, the two forms that exist to take them out.
- *Admit a null beside the six values.* The same number as no filter from a longer formula. A seventh value added to the enum would fall outside the form again.
- *Leave the formula and rely on the readiness check.* The check tells a company its tags are missing. A form that counts everything has no use for them.

**Consequences.**
- A governed breaking change to one formula, released in 1.24.0. Where every expansion and reactivation event carries a tag NRR-M is the number it was: the fixture gives the same value under both formulas and no expected value in the conformance set moved. Where events are untagged NRR-M rises by their sum over the opening MRR.
- On untagged data the Expansion Integrity Gap (NRR-M less NRR-O) is the whole of expansion and reactivation, which is what the data supports: none of it is shown to be organic.
- NRR-M's data requirement loses `expansion_classification`. The field's `metricCount` stays at 7, since NRR reads it through the Operating form.
- Regenerated: the Ossie ontology and model, the example with its README and demo SQL and three conformance models that carry the cohort table.
- `gasp-wiki-mcp/test/formula-fixes.test.ts` plants an untagged expansion and an untagged reactivation on two cohort customers: the form counts both, the formula it replaced drops both and the Operating form leaves both out.

---

## [2026-11-26] The open cases of the year-or-renewal test are decided by industry practice: licences and hardware, notice, late payment and stepped prices

**Context.** The comprehensive calculator (record below) left a list for the owner in `docs/year-or-renewal-open-cases.md`: six situations sorted into three tiers by how far listed companies, the SaaS Metrics Standards Board (SMSB) and the billing vendors agree, eleven smaller gaps and two places where the standard's text disagreed with itself. Asked which rules to write and which side to take on each, the owner gave one rule for all of them: "The industry standard is my answer always." Where an agreed practice exists the standard adopts it. Where practice splits or the record is thin the standard stays silent and the calculator says nothing.

**Decision.**
- **Licences and hardware.** A term licence counts by the year-or-renewal test wherever the software runs. A perpetual licence fee and hardware sold outright are charged once and stay out of MRR and ARR. Hardware a subscription's price includes with no separate charge is part of that subscription. Maintenance on a perpetual licence is a subscription and takes the test on its own term. Guidewire ([Form 10-K, fiscal 2026](https://www.sec.gov/Archives/edgar/data/1528396/000152839626000046/gwre-20260731.htm)): "ARR includes the annualized recurring value of term licenses, subscription agreements, support contracts, and hosting agreements" and "All components of the licensing and other arrangements that are not expected to recur (primarily perpetual licenses and professional services) are excluded". Nutanix ([Form 10-K, fiscal 2026](https://www.sec.gov/Archives/edgar/data/1618732/000119312526394793/ntnx-20260731.htm)): "ARR excludes the value of professional services, non-portable software and support contracts and hardware sales."
- **A right to cancel and notice.** The stated term and the renewal provision decide the test. A clause that lets the customer cancel for convenience changes neither, and notice of a future ending moves nothing in MRR or ARR until the day the ending takes effect. CARR net of known churn takes a cancellation off from the day notice is given, as it already did. SMSB ([Annual Recurring Revenue](https://www.saasmetricsboard.com/annual-recurring-revenue)): "Churned ARR should not be deducted from ARR upon learning about known churn in the future." Kaltura ([Form 10-K, 2025](https://www.sec.gov/Archives/edgar/data/1432133/000162828026018182/kltr-20251231.htm)): "ARR is not adjusted for the impact of any known or projected future customer cancellations, upgrades or downgrades, or price increases or decreases." MariaDB ([Form 10-K, fiscal 2023](https://www.sec.gov/Archives/edgar/data/1929589/000192958923000010/mrdb-20230930.htm)): "Our calculation of ARR is not adjusted for the impact of any known or projected events that may cause any such contract not to be renewed on its existing terms."
- **Late payment.** A subscription with a payment overdue keeps its MRR and its customer stays an active customer while the invoice is collected. When the subscription is cancelled for non-payment it is Churned MRR and a churned customer on the day it is cancelled, and a customer who pays and comes back after that day returns as Reactivation MRR. Stripe ([Analytics](https://docs.stripe.com/billing/subscriptions/analytics)): "MRR is the sum of the monthly-normalized value of all your `active` and `past_due` subscriptions." and "When a subscriber's subscription is canceled or marked as `unpaid`, then the subscription is considered churn and no longer counts towards MRR." The glossary's Active Customer criteria and the description of `subscription_status` now say so. The field keeps its four values: a subscription with a payment overdue is `active`.
- **Ramps and stepped prices.** MRR holds the current step and ARR is 12 times it, never the average over the term and never a later year's price. Each step up is Expansion MRR on its day under the tags the Attribution Taxonomy Layer already has (`same_product` for more seats or volume, `pricing_adjustment` for a higher price). CARR reads an uplift when it takes effect, as its note already said. Guidewire ([Form 10-K, fiscal 2019](https://www.sec.gov/Archives/edgar/data/1528396/000152839619000032/gwre-7312019x10k.htm)): "If a customer contract contains invoicing amounts that increase over the contract term, then ARR reflects the annualized invoicing amount outlined in the contract for the current reporting period."
- **The two Exclude lists say what the table says.** The MRR list read "Variable/usage-based fees (unless contractually guaranteed)" and the CARR list left out "usage above a commitment, as in ARR", while the table under MRR counts usage above a commitment for the period billed. The table stands and both lines now agree with it.
- **In code.** `recurring.ts` gains three kinds (`term_licence`, `perpetual_licence`, `hardware`: 15), five rows in the table of what is sold (22), four in the table of what happens (12: notice, a late payment, a cancellation for non-payment, a contracted step), two changes for `assessChange` (`notice` and `late_payment`: 11) and the events `notice`, `late_payment` and `step_up` on `movement`. The calculator and `classify_revenue` answer each, and the churn article defends each new row with the quotations above.
- **What stays open.** A paused subscription and sales through resellers or marketplaces (three vendor answers for the first, one filer for the second). Free months at the start of a contract, the reversal of a churn when a cancelled customer pays and a tag for involuntary churn. Whether maintenance on a perpetual licence is disclosed apart from subscription ARR, which filers split on and the standard leaves to the reporter. The eleven smaller gaps: a second research pass on five of them (trial conversion into usage, TCV with no end date, ACV for a monthly plan, Bookings on a change, the Bookings type of a returning customer) found no agreed practice.
- **Not decided here: NRR-M and an untagged expansion.** The M form filters on `expansion_classification`, so an event with no tag falls outside it. The filter is how the M form leaves out expansion a market reader would not count, and admitting a null changes a published number. That is a governed breaking change and the industry rule does not settle it. (Decided 2026-11-27, record above, which also corrects this reading of the filter.)

**Alternatives considered.**
- *Churn after a declared number of days past due.* The number differs from one company to the next, so none is a standard. The day the subscription is cancelled is the trigger the vendors' reports share.
- *Take known churn off ARR on the day of notice.* The SMSB says the opposite in terms and keeps the deduction for CARR net of known churn, which the standard already defines.
- *ARR as the average of a ramp or its final year.* Guidewire and the SMSB both read the current period's contracted amount, and CARR exists for what is signed and not yet live.
- *A reporting line for maintenance on perpetual licences.* SolarWinds, Informatica and Rubrik disclose it apart and Guidewire and Varonis count it with the rest. Both count it as recurring, which is all the test decides.
- *Rules for the pause, reseller and free-month cases by the nearest analogy.* A calculator that prints an answer reads as the standard's position, and the owner's rule is agreed practice or silence.

**Consequences.**
- No formula, dataset or expected value changed. One field description changed (`subscription_status`), so the Ossie ontology and model exports, the example and four conformance models were regenerated.
- A company that held a past-due subscription out of MRR, booked ARR at the average of a ramp or counted a perpetual licence fee as recurring reports a different figure under the standard. The change is in its mapping, as with the test itself.
- The revenue table grows to 22 rows and the movement table to 12, in `core.md` and the churn article. The article gains two paragraphs and four sources.
- `docs/year-or-renewal-open-cases.md` opens with what was decided and keeps the rest as the open list.

---

## [2026-11-26] The calculator and classify_revenue answer for every metric a contract reaches, for several lines and for a change

**Context.** The calculator at `/research/does-it-count` and the `classify_revenue` tool shipped earlier the same day answering one contract: whether it counts in MRR and ARR, the line it is reported on and whether its end is churn (record below). The owner then asked whether that covered every way a contract might count ("Does the calcutor include all the ways it might count - lets make this comprehensive"). A review sorted what was missing into three groups: metrics the standard already decides that the answer left out, situations the standard already decides that the form could not state and situations the standard has no rule for. The owner gave the word for the first two, with the third to come back as a sourced shortlist.

**Decision.**
- **Every answer lists every metric the contract reaches.** `places` on an answer draws on 18 metrics in five groups and carries the ones the question touches: recurring revenue (MRR, ARR, CARR), signed and invoiced (Bookings, Billings, ACV), retention (NRR, GRR with Revenue Churn Rate, the adjusted forms), customers (Total Customers, New Customers, Churned Customers with Logo Churn Rate, Trial-to-Paid Conversion Rate) and the lines beside MRR (Fixed-Term Revenue, Services Revenue, Consumption Revenue, Usage Run-Rate, Prepaid Credit Balance). Each says yes, in part or no, with a sentence in the standard's words and the amount when the question gives one.
- **The customer's circumstances are part of the question.** Beside "holds another subscription", a customer can be coming back after churning (the start is Reactivation MRR, outside New MRR and New Customers) or converting from a free trial (New MRR on the day it converts and a conversion in Trial-to-Paid Conversion Rate). A circumstance that cannot apply is dropped: a returning customer has no other MRR and a trial converts for a new customer alone.
- **A contract can carry up to six lines.** `assessDeal` answers each line by its own kind and term, as the test already says ("applied to each subscription by its own term"). For a customer with no MRR every line that counts starts as New MRR; a line that ends while another runs on is Contraction MRR and the last to end is Churned MRR, by the derivation rules in `cel.md`. Totals are given per metric. A bundle price, for the whole contract or per month, is shared across the lines by relative standalone price, the allocation `core.md` states, and is left unallocated with the reason when a line has no standalone price on that basis.
- **A change to a running subscription is a third question.** `assessChange` answers nine changes: more of the same product, a new module, a price increase, less of the product, a price cut, a discount with an end date, a move to annual billing at a lower price or at the same yearly price, and a one-off credit or refund. The answer names the movement (Expansion MRR, Contraction MRR or none), the `expansion_classification` and `change_nature` the standard gives it and the metrics it moves, with the O and M forms of NRR apart.
- **One tool, three questions.** `classify_revenue` takes `kind`, `lines` or `change` and refuses a call that passes none or more than one. The server keeps 24 tools.
- **The movement table has 8 rows.** The row for a customer who churned and comes back on a contract that counts restates what Reactivation MRR already says. `core.md` and the churn article carry it.
- **Nothing is answered that the standard does not say.** Where a question meets no rule (the tag on a plain downgrade, the Bookings type of a reactivated customer's contract) the answer carries null or leaves the point out. The cases are listed for the owner in `docs/year-or-renewal-open-cases.md`.
- **The address holds each question.** A contract of one line keeps the address it had. Further lines take one `line` key each, a bundle price `bundle` or `bundle_monthly`, and a change `change`, `monthly` and `by`. The tool's answer links to the page for the same question.

**Alternatives considered.**
- *A tool for each question* (`classify_deal`, `classify_change`). Three tools would share one rule and one page, and the count published to the directory would move twice more for one idea. One tool with three shapes of question keeps the listing as it is.
- *Lines as separate calls.* What a line's start and end are reported as depends on the lines beside it (the last to end is churn, the others contraction) and a bundle price needs them all at once.
- *Answer the open cases by the nearest rule.* A calculator that prints an answer reads as the standard's position. The owner decides those rules from sources, as with the test itself.
- *A second page for changes.* The reader's question is the same one, "does it count", and the churn article's draw points at one address.

**Consequences.**
- No rule, formula, field or expected value changed. The standard's text gains one table row.
- The answer for one contract is longer: the places follow the verdict, grouped. An answer holds the places the question touches, so a subscription's answer says nothing of Prepaid Credit Balance. For a contract with several lines the tool prints, under each line, the metrics that line reaches.
- `recurring.ts` grows from one answer function to three and stays free of imports, so the island still bundles it.
- The open cases wait on the owner: six situations in three tiers, the smaller gaps found while building and two places where the standard's text disagrees with itself.

---

## [2026-11-26] The year-or-renewal test: a contract under 12 months with no renewal is fixed-term revenue, outside MRR and ARR

**Context.** The record of 2026-11-21 counted every paid term in MRR until its contract ended, however short, and left `change_nature` as the filter. Writing the churn article showed what that costs. A six-month project at $2,000 a month sat in ARR at $24,000 against $12,000 of contract value and its scheduled end was reported as churn. The article carried the alternative as a proposal from 2026-11-25. On 2026-11-26 the owner asked for the open points to be settled by current industry practice and defended with named, established sources, then gave the word to build. The quotations below were each read in the filing or page named, on 2026-11-26.

**Decision.**
- **The test.** A subscription counts in MRR, and so in ARR, when its contract runs 12 months or more or when a shorter plan renews. A contract renews when it carries a renewal provision (it continues unless cancelled, or the customer holds an option to renew) or when it follows an earlier term with no break in access. Product access sold for under 12 months with neither is fixed-term revenue. It is reported on a line of its own, stays out of MRR, ARR, CARR, NRR and GRR and its end is neither churn nor contraction. The test is applied to each subscription by its own term, so one customer can hold both kinds.
- **A contract of 12 months or more with no renewal counts** until the day it ends, when it is Churned MRR, or Contraction MRR if the customer keeps another subscription. Exactly 12 months is in: 365 days of access or more.
- **The second consecutive short contract is a renewal.** It counts from its own start date as New MRR and the first term stays fixed-term revenue. Nothing is restated.
- **A customer whose only contract is fixed-term is outside the customer counts.** `customer_status` gains `fixed_term` beside `pay_as_you_go`, and the customer dataset's active rule leaves both out of Total Customers, Logo Churn Rate, NRR and GRR. An account that also buys usage is `pay_as_you_go`. On signing a contract that counts, the customer becomes `active` with a `new` event and New MRR.
- **Services divide by how they are sold.** Support, maintenance and managed services on subscription terms are subscriptions and take the same test. Delivered work (implementation, consulting, training, a build) is Services Revenue at any length, repeated or not.
- **The rule lives in the data definition.** The `mrr` and `arr` formulas are unchanged. Fixed-term product access has no row in the `subscription` dataset and no Revenue_Event; it is recognised revenue under `revenue_type` `fixed_term`. A new boolean field, `renewable`, sits on `subscription` and `contract_event`: the contract carries a renewal provision or is itself the renewal of an earlier term. A fixed-term contract's `new_contract` event carries its total value, so it counts in Bookings, and a null `acv`, so it stays out of CARR and the ACV average.
- **Two readiness checks** hold a mapping to it. `fixed_term:subscription` fails on a subscription row with `renewable` false and its two dates under 364 days apart, and `fixed_term:contract_event` on a `new_contract` event of that shape that carries ACV. A year counts whether `contract_end` holds its last day or the day after. A mapping without `renewable` leaves both unable to run and blocks nothing, as with MRR continuity.
- **`change_nature` narrows.** `temporary` marks a contract or add-on of 12 months or more with no renewal, a discount with an end date and the usage realisation pair. A short add-on with no renewal has no event, since it never enters MRR.
- **Adjusted NRR and Adjusted GRR open on the MRR that is meant to last**: `metric.mrr at period_start` less the temporary increases still running on the first day net of their scheduled reversals, realised usage apart. Before, the base kept the temporary revenue and the numerator left its reversal out, so a fixed year with no renewal lifted the adjusted rate above the standard one for the whole of its term. A customer who leaves with a temporary increase running books two `churn` events that day, the reversal tagged `scheduled_reversal` and the rest `permanent`.
- **The classifier is code.** `gasp-wiki-mcp/src/recurring.ts` holds the test, the 17 rows of "what is sold" and the 7 rows of "what happens" (8 since the record above). The two tables printed in `standard/metrics/core.md` are its output, pasted in, and a test holds them equal cell for cell; the churn article reprints them and the site's suite holds those equal to the standard's.

**Who counts it this way.** No listed company writes "under 12 months with no renewal" as a rule, so the standard's line is assembled from four positions that each have a named source.
- *The 12-month line.* Nick Franklin's account of the original definition for ChartMogul: "Any contract less than 12 months in length should be excluded from this definition of ARR." Maxio: "If you end up including contracts with term lengths of less than a year, we suggest using MRR as your normalized recurring revenue performance metric." Progress Software annualises its short contracts and tells investors what follows (10-K, fiscal 2025): "Annualizing contracts with terms less than one-year results in amounts being included in our ARR that are in excess of the total contract value for those contracts at the end of the reporting period."
- *Renewal as the test for anything shorter.* Commvault (10-K, fiscal 2026) describes ARR as "a normalized view of recurring revenue by excluding the variability associated with contract term lengths and omitting contracts that are not expected to renew". Monthly plans are in at Zoom ("including revenue from monthly subscribers who have not provided any indication that they intend to cancel their subscriptions"), Atlassian ("For monthly subscriptions, ARR is calculated by multiplying monthly recurring revenue by 12.") and JFrog ("The ARR includes monthly subscription customers so long as we generate revenue from these customers."). Dynatrace takes the other side: "We exclude from our calculation of ARR any revenues derived from month-to-month agreements and/or product usage overage billings." Progress defends its short contracts by their renewal: "Historically, such contracts with a term of less than one year renew at rates equal to or better than annual or multi-year contracts." That sentence and Dave Kellogg's Thursday regular are the grounds for counting the second consecutive term.
- *A contract in force counts until it ends.* The SaaS Metrics Standards Board: "Churned ARR should be deducted in the same month the contract expires and/or agreement is not renewed." and "Churned ARR should not be deducted from ARR upon learning about known churn in the future." Samsara: "ARR is not a forecast, and the active contracts at the date used in calculating ARR may or may not be renewed." CrowdStrike, Braze, Netskope and Zscaler state ARR on the assumption that a contract expiring in the next 12 months renews on its terms. SailPoint keeps a contract in ARR "until the customer notifies us that it is not renewing its contract".
- *Services.* The Board: "ARR should not include one-time fees or professional services even if they are recurring." Commvault: "ARR includes recurring subscription offerings, customer support associated with perpetual and term licenses, premium support offerings for subscription-based customers, and managed service offerings. ARR excludes non-recurring elements, such as perpetual licenses and professional services, which are typically delivered at a point in time." Progress counts "maintenance, software upgrade rights, public cloud, and on-premises subscription-based transactions and managed services", Braze "certain premium professional services that are subject to contractual subscription terms", UiPath and Varonis maintenance. UiPath, Confluent and Nutanix leave professional services out.
- *The customer count.* Procore's customer counts "exclude customers acquired from business combinations that do not have standard Procore annual contracts". The standard's own precedent is `pay_as_you_go` (record below).

**Alternatives considered.**
- *A filter in the MRR formula on a new field.* Every metric that reads the subscription dataset, the cohort table and the revenue ledger would need the same filter, and one missed place would count the revenue again. Keeping the rows out of the dataset states the rule once. The readiness checks cover the mapping that lets them in.
- *Leave fixed-term revenue as a glossary entry and a value of `revenue_type`, with no metric.* The first draft of this record did. The owner asked for the metric the same day: a line the standard tells a company to report beside MRR needs a name, a formula and a page. Fixed-Term Revenue is a Finance metric, `sum(field.revenue where field.revenue_type = 'fixed_term')`.
- *Keep the rule of 2026-11-21 and rely on Adjusted NRR and GRR.* ARR would still state a short contract above its value, which is the point Progress discloses and the Securities and Exchange Commission staff raised with Alteryx in 2023.
- *Leave every contract with no renewal out, at any length.* The owner asked on 2026-11-26. A contract of a year bills what ARR states, filed definitions assume renewal and contract data carries the term and the provision but no intent.
- *Count a run of short contracts only when the next one is signed in advance.* The data would then need the signing date of a contract that may not exist yet. "Follows an earlier term with no break in access" reads from two contracts on file.
- *Keep recurring services out.* The listed companies that sell support and managed services on subscription terms count them, and the Board's exclusion names professional services.

**Consequences.**
- **A governed breaking change** to MRR, ARR and every metric that reads them, for a company whose subscription data held contracts under 12 months with no renewal: MRR and ARR fall by those contracts, Churned MRR and Contraction MRR lose their endings, Total Customers and Logo Churn Rate lose the customers who held nothing else. Adjusted NRR and Adjusted GRR change for any company with temporary revenue running on the first day of a period. A company with neither sees the same values, and no expected value of the 15 conformance cases moved.
- 295 fields (294), 122 definitions (121, with Fixed-Term Revenue), six values of `customer_status`, five of `revenue_type`. The Ossie cohort table gains `temporary_opening`. The Stripe example reports 39 checks where it reported 37; its mapping has no renewal flag, so the two new ones cannot run there.
- The record of 2026-11-21 below ("A fixed-term project stays in MRR and ARR") is superseded for contracts under 12 months with no renewal. Its rule stands for a contract of 12 months or more. The CARR records are unchanged: `net_of_known_churn` still takes off the temporary MRR still running, which is now the fixed years alone.
- The churn article states the rule as the standard's, with the two tables and the filings, and the copy of the conformance scripts in apache/ossie #773 is one refresh behind (the models and `subscription.sql` carry `renewable`).
- **Fixed-Term Revenue is a metric** (Finance, formula id `fixed_term_revenue`): 320 metrics, 308 formula entries, 298 of them computable.
- **A calculator and a tool give the test's answer for one contract**, decided by the owner on 2026-11-26 after the design was put to them. `assessContract` in `recurring.ts` answers one contract in full: whether it counts, where the revenue is reported, what its first and last day are reported as, what happens to the customer, the amounts when a value is given and a month-by-month timeline. The `classify_revenue` tool (the 24th, free on the hosted endpoint since it reads the standard alone) prints it and the page `/research/does-it-count` renders it in a browser island that imports the same built module, so the two cannot disagree. The page is a research article built as a page, with the two tables printed on the server. The question lives in the address, the tool's answer links to the page for the same contract, and the churn article, the navigation and the homepage link to it. Where a contract touches a line listed companies draw differently, the calculator shows what they say: quotations the churn article already carries, checked against their sources, which a test holds to the article word for word. It gives no verdict on how a named company would count the contract.

---

## [2026-11-26] Each conformance case is an ost script and the upstream runner writes its expected output

**Context.** apache/ossie #769 (merged 2026-11-21) made each upstream query compliance case one `.ost` script: SQL and commands with the expected output under each, run on DuckDB by `ost`, the test runner in the Apache Ossie repository. GASP's conformance set has its own layout: a manifest, shared table files and a model, `expected.sql` and `readings.sql` per case. The spike of 2026-11-23 (`docs/ossie-ost-spike.md`) ran the 15 cases through the upstream view expander with a harness of its own. #812 (`7fb92a7`, 2026-11-25) then removed the one defect in the way, a query as a dataset `source`. A reader with an Apache Ossie checkout still had to write the script for a case themselves.

**Decision.**
- Each case gains `cases/<case>/case.ost` beside its model. The script creates the tables the case reads, loads the model with `modelFile` and asks for the metric with one `executeExpand` over the case's period. The manifest, `expected.sql` and `readings.sql` stay: the script is a second way to run the same case.
- The generator writes the commands and `ost` writes the output. `npm run conformance` runs the vendored runner in a temporary directory and stores what it printed, the expanded SQL and the result table. A script therefore matches the runner character for character and shows what the expander makes of GASP's model. Every result table is then held to the values computed on PGlite, within the rounding. Under `conformance:check` or on a machine without `uv` the generator keeps the output on disk and fails when a command changed.
- The runner is vendored at the validator's pin (`gasp-wiki-mcp/ossie-validator/ost/`, with the `apache-ossie` package under `python/` that it installs). The pin moved from `4a315fa` to `7fb92a7` for it. A test that runs when `uv` is on PATH puts all 15 scripts through the runner and compares the result byte for byte.
- The tables are inline. `ost` has no command that runs a SQL file, so each script copies the statements of the `data/` files its case reads.
- A double prints with six digits after the point. At `7fb92a7` the runner prints a zero as `0E-7` from seven digits up. The generator's comparison allows for the rounding.
- A direct snapshot case also asks for each reading a filter can state, under a comment that carries its grade, so the script shows the wrong value an engine would return. A reading that changes the SQL of the model, four of the ten, is named in a comment and stays in `readings.sql`.

**Alternatives considered.**
- *Write the expected output in TypeScript.* The spike's harness shows the format can be reproduced. That copy would follow the runner's formatting rules by hand and would say nothing about the expanded SQL. A run of the runner is the definition of its own format.
- *Keep the tables in `data/` for the reader to load first.* A script that fails when `ost` runs it alone is not a case in upstream's shape.
- *Replace `expected.sql` and `readings.sql` with the scripts.* Those two run on any engine with no Ossie tooling and `readings.sql` carries the four readings a script cannot ask.
- *Nine digits, the precision `expected.sql` compares at.* The zero formatting rules it out today. Worth another look once the runner prints a zero in plain notation.

**Consequences.**
- The set grows from 63 files and 1,057 KB to 78 files and 3,701 KB. The largest script is about 420 KB (User Retention Day N) and the smallest about 4 KB (Uptime).
- A move of the pin reruns the scripts, so a change in the expander shows as a diff in a `case.ost`.
- Regenerating after a command changes needs `uv`. The Tests workflow has it.
- The zero formatting was reported on 2026-11-26 as apache/ossie #826. The scripts and their models went into apache/ossie #773 the same day under `examples/gasp_saas_conformance/`, with a step in upstream's `ost-ci.yml` that runs them (`docs/ossie-example-pr.md`). A refresh of that pull request recopies them, so the expected output must match the runner at the branch's head as well as the vendored pin.

---

## [2026-11-26] A credit pack is usage paid for in advance and GRR leaves out the reversal of realised usage

**Context.** The owner asked on 2026-11-26 whether a company that sells token packs for an AI tool counts them in MRR, ARR, GRR or NRR, and asked for an opinion in the standard. The standard had three consumption bases (`committed`, `overage`, `on_demand`) and said nothing about credits bought once. The sources below were read on 2026-11-26 and each quotation was checked against the saved page.

- **SaaS Metrics Standards Board.** On ARR: "If there is no contracted recurring revenue minimum commitment (subscription agreement) for Usage-Based pricing utilization models, no ARR is present". On GRR, Nuance #6: "We recommend excluding variable revenue from usage-based pricing in the GRR calculation."
- **Anthropic.** The prospectus filed on 2026-10-26 defines Run-Rate Revenue as consumption-based fees for the trailing 28 days multiplied by 13, plus aggregate monthly subscription fees multiplied by 12. Its support page says "Most organizations pay with prepaid usage credits." and "Credits expire one year from the purchase date, and the expiration date can't be extended."
- **OpenAI.** "Auto recharge adds credits when your balance falls below the threshold you set." and "Purchased credits expire after one year."
- **Twilio** (10-K for 2025). An active customer account is one "for which we have recognized at least $5 of revenue in the last month of the period" and most usage customers start with "an upfront prepayment via credit card that is drawn down as they use our products."
- **Snowflake** (10-K for fiscal 2026). In its net revenue retention rate a customer "that did not use our platform in the second year remains in the calculation and contributes zero product revenue in the second year."
- **Jamin Ball** (Clouded Judgement, 2024-03-22). "Let's look at consumption revenue - this is also not technically recurring! It's probably better described as re-occurring vs recurring."

Testing the pack rule against the ledger found a second problem. Usage above a commitment enters the revenue ledger as an `expansion` on the period's last day and a `contraction` the next day, both tagged `usage_realisation` (`cel.md`). GRR and Revenue Churn Rate read Contraction MRR whole, so they counted every reversal as revenue lost. On the synthetic data, three months of $200 above a commitment for one customer of the opening cohort moved the half-year GRR from 0.8013 to 0.7616 while NRR stayed at 0.9868.

**Decision.** The owner took each point as presented on 2026-11-26, the two edge cases (4 and 5) included.

1. **A pack bought once is usage paid for in advance.** Its purchase is a `purchase` credit event and stays out of MRR, ARR, CARR, NRR and GRR. Each dollar drawn is Consumption Revenue with `consumption_basis` `top_up`, a fourth value of the field.
2. **Usage Run-Rate reads `on_demand` and `top_up` consumption**: the usage no commitment covers, over three months, times four. ARR Including Usage Run-Rate carries it beside ARR. These are the two parts of Anthropic's Run-Rate Revenue; the window stays the standard's three months.
3. **Prepaid Credit Balance counts packs.** It subtracts consumption on the `committed` and `top_up` bases, both of which draw a balance. Pack credits that pass their use-by date are an `expiry` event and reach Credit Breakage like any other.
4. **An automatic top-up is a purchase and never a renewal.** It fires when the balance falls, so it has no date and no term and its frequency follows usage.
5. **A use-by date is an expiry date and never a term.** It limits when the credits can be spent and commits the customer to nothing.
6. **Credits billed on a schedule until the customer cancels are a subscription.** They count in MRR by their contract and their consumption is on the `committed` basis.
7. **A customer who buys only packs has no MRR and holds a status of their own.** `customer_status` gains `pay_as_you_go`: an open account with no active subscription that buys usage, on demand or as credits bought once. Total Customers, Logo Churn Rate, NRR and GRR read `active`, which means at least one active subscription, so they leave the account out. Consumption Net Revenue Retention takes both statuses into its cohort (`over cohort(field.customer_id, period_start where field.customer_status in ('active', 'pay_as_you_go'))`) and keeps an account that stopped at zero, which is Snowflake's rule. Before this the snapshot had no value for such an account. Marked `active` it entered the Logo Churn Rate denominator with no churn event that could ever take it out and failed the readiness check that every active customer has a revenue event. Left unmarked it sat outside the one retention rate written for it.
8. **GRR and Revenue Churn Rate leave out the reversal of realised usage.** Each adds `sum(field.mrr_change where field.event_type = 'contraction' and field.expansion_classification = 'usage_realisation')`, a negative amount, to Contraction MRR. This follows the Board's Nuance #6 and is a governed breaking change to both values for a company with realised usage.

**Alternatives considered.**

- *Count a pack in MRR, at its price or spread over its use-by year.* No source read does. The Board's rule for usage with no contracted minimum is that no ARR is present.
- *Read an automatic top-up as a renewal.* A renewal has a date and a term. A top-up has neither: a customer in a busy month is charged four times and in a quiet month not at all.
- *Fold packs into `on_demand`.* The two differ in the ledger: a top-up draws a balance, which the balance identity check and Prepaid Credit Balance read, and on-demand usage is billed in arrears with no balance. A company also wants the prepaid share of its uncommitted usage in view.
- *A metric of its own for pack revenue.* Consumption Revenue by basis gives the figure, so a new metric would repeat it.
- *Take the reversal out of Contraction MRR itself.* Net New MRR would then keep every month of realised usage and stop reconciling with the change in MRR, and NRR would count usage that had ended. The reversal is a real movement of MRR; it is only the two gross rates that should not read it as a loss.
- *Twilio's threshold for consumption retention*, an account active above $5 in the last month. It drops the customer who stopped from the base. Snowflake keeps them at zero and the standard's Consumption NRR already did.

**Consequences.**

- `consumption_basis` has four values and `customer_status` five. The counts stand: 319 metrics, 307 formula entries, 294 fields, 56 datasets, 105 nodes and 213 edges.
- GRR and Revenue Churn Rate still sum to 1 over the same period and cohort. The `adjusted` variant of GRR already left the reversal out through `change_nature`. A ledger with no realised usage gives the values it gave before, so no fixture value, drift baseline or conformance expectation moved; the example demo's `metrics.sql` was regenerated.
- The cohort table `gasp_account_cohorts` gains a `usage_reversal` column, a negative amount or zero per customer per period, and both rates stay plain sums over the table. A compiled company model that selects either rate carries the column.
- Carry MRR keeps its formula, since the waterfall reads Contraction MRR whole. Its entry now says it equals GRR's numerator where no usage was realised.
- A reporting period that opens on the last day of a usage period has that day's realised usage in its opening MRR, as any event dated the first day of a period is. GRR for that period keeps the usage in its numerator. Calendar months and quarters open the day after.
- The copy of the example model in apache/ossie #773 differed from the published one until its refresh on 2026-11-26 (`51b5d90`).
- The churn article gains a section on packs and its table of what is sold gains a "Can churn?" column and two entries. The change ships in 1.24.0.

---

## [2026-11-24] What gets a formula: six email rates, four formulas over data the standard can name and a partner type field

**Context.** Fifteen entries in `formulas.json` carried a `notComputable` reason. The owner asked which of them should have a formula and took the recommendation as presented on 2026-11-24. The test for each entry was the bar for new metrics: the industry computes it one way and the standard can name the data it reads. Sources were read on 2026-11-24 through a summarising reader, so each is described here and none is quoted.

- **Email.** Mailchimp, HubSpot, Campaign Monitor and Klaviyo divide opens and clicks by emails delivered. Campaign Monitor and Klaviyo divide unsubscribes by delivered and Klaviyo does the same for spam complaints; a Twilio SendGrid guide divides both by emails sent, so the sources split on those two. Bounce rate is over emails sent in Campaign Monitor and the SendGrid guide and over recipients in Klaviyo. Click-to-open is unique clicks over unique opens in Campaign Monitor and SendGrid. HubSpot and Klaviyo give the name "click-through rate" to clicks over opens; Campaign Monitor and Mailchimp give it to clicks over delivered.
- **Brand awareness.** Ipsos defines spontaneous (unaided) and prompted (aided) awareness as percentages of survey respondents and Qualtrics describes the same two questions. Neither names one headline figure. Share of search (the IPA's work with Les Binet) is a proxy: searches for the brand over searches for every brand in the category.
- **Sales activity.** Gong and Outreach count calls, emails, meetings booked and meetings held. Outreach counts a meeting as booked once the invitation is sent and keeps a cancelled one in the count; Gong drops cancelled meetings. Neither defines a demo metric or a rate per rep per day.
- **Onboarding scores.** Gainsight and Vitally compute a health or onboarding score as a weighted average of measures, with weights the customer success team sets. No vendor publishes a fixed formula for an onboarding engagement score. None read defines an implementation quality score.
- **Partner types.** No single taxonomy exists: a Forrester summary says the names are used inconsistently. Reseller, referral, technology partner, system integrator and managed service provider recur across Crossbeam and PartnerStack. Affiliate appears in PartnerStack, HubSpot's programme list and one Crossbeam list; OEM in Crossbeam.

**Decision.**

1. **Email Metrics becomes six metrics**, each with a page. Email Open Rate, Email Click Rate, Email Unsubscribe Rate and Email Spam Complaint Rate are over emails delivered, Email Click-to-Open Rate is unique clicks over unique opens and Email Bounce Rate is over emails sent. Opens and clicks are counted once per recipient. A rate over several campaigns pools them: total opens over total delivered. They read a new fact dataset, `email_campaign` (one row per campaign and period), with seven count fields. The standard has 319 metrics where it had 314.
2. **The name is Email Click Rate.** "Click-through rate" means clicks over delivered in some tools and clicks over opens in others, so the standard uses the two names that each mean one thing and the entry notes the other usage.
3. **Brand Awareness is a survey rate**: prospects aware of the brand, aided or unaided, over prospects asked, read from `survey_response` rows of type `prospect` through a new enum field `brand_awareness` (`unaided`, `aided`, `unaware`). The `unaided` variant counts the unprompted answers over the same denominator. Share of search stays in the entry as a proxy outside the formula, since it needs competitors' search volumes.
4. **Activity Metrics (Diagnostic) is one count with two breakdowns.** A new event dataset `sales_activity` holds one row per call, email, meeting booked and demo delivered. The metric counts the rows; `by_activity_type` gives the four counts the entry lists and `by_rep` the count per rep. A meeting counts on the day it is booked and a cancelled one stays counted, which is Outreach's rule; the entry says tools differ. A demo delivered is a type the company marks on the activity, since no tool read defines one. A per-day rate is the count over the working days of the period, which the standard has no calendar for, so it stays arithmetic for the reader.
5. **Onboarding Engagement Score and Implementation Quality Score average an upstream score**, as Customer Health Score does. The customer success platform computes each onboarding's score; the standard fixes the population and the day. Engagement averages the onboardings in progress at period end. Quality averages the onboardings completed in the period.
6. **Partner type is a field and five partner metrics break down by it.** `partner_type` (`reseller`, `referral`, `technology`, `system_integrator`, `managed_service_provider`, `other`) sits on the partner snapshot and on the opportunity. Total Active Partners, Partner-Sourced Revenue, Partner-Influenced Revenue, Average Partner Revenue and Partner Churn Rate gain `by_partner_type`. The five partner type entries stay descriptive: each is a value of the field. Revenue per reseller is the reseller row of Average Partner Revenue.
7. **Five entries stay not computable**: Content Performance, Marketplace Listings Performance and Partner Portal Engagement are lists of figures with no single formula; Bundle Pricing and MRR Allocation is an allocation method; Onboarding Cohort Churn is a cohort table.

**Alternatives considered.**

- *One Email Metrics entry with five variants.* Each rate has its own benchmark, its own page in every email tool and its own name in a board pack. A variant has no page, no benchmark and no node of its own.
- *Every email rate over emails sent.* The SendGrid guide does this for unsubscribes and spam complaints. Campaign Monitor and Klaviyo use delivered for them and every source read uses delivered for opens and clicks, so one base for the five keeps them comparable.
- *Affiliate and OEM as partner types.* The five partner type entries the standard already had name neither, so the field took their five and `other`. Affiliate is in most of the lists read and is the first candidate for a value of its own; adding one is a governed change to the enum.
- *Formulas for the four other partner type key metrics* (referrals per partner, customers using an integration, implementations delivered, seats under management). Each needs a dataset the standard does not have and none appeared in the sources as a standard measure.
- *A weighted formula for the two onboarding scores.* The weights are each company's own in every tool read, so a formula in the standard would be one company's choice presented as a rule.

**Consequences.**

- `formulas.json` has 307 entries: 297 with a formula and 10 with a reason. The ontology has 294 fields and 56 datasets. The formula id `email_metrics` is gone; `/v1/metrics/marketing/email-metrics` redirects to the Email Open Rate page.
- `partner_type` on the opportunity repeats the type of the deal's partner, because a breakdown through a foreign key returns one row per key and a revenue breakdown needs one row per type. A mapping fills it by joining the partner.
- Brand Awareness reads only surveys that ask the awareness question. A prospect survey without it leaves `brand_awareness` empty and sits outside both counts.
- The Core example in `standard/exports/ossie/example/` gains the `brand_awareness` field on `survey_response`, so the copy in apache/ossie #773 is one field behind until its next refresh.
- The synthetic dataset gains the two tables and sets the four new fields on existing tables from stories, so every value pinned before this change is unchanged.

---

## [2026-11-24] Five rates follow the population of the first day of the period and a cohort condition can state the membership

**Context.** The Revenue Churn Rate record of 2026-11-21 left five rates as they were: Partner Churn Rate, Cross-sell Rate, Upsell Rate, the `entered_at_risk` variant of At-Risk Rate and Resurrection Rate. Each divided every event of the period by a count taken on its first day. A partner recruited in May who left in June was in the numerator and absent from the denominator. So was a customer who signed in May and upgraded in June. A user who went dormant and came back inside one quarter made Resurrection Rate read 200% against one dormant user. The owner's rule from that record applies: where the standard has a choice of this kind it takes current industry practice. On 2026-11-24 the owner asked for no incorrect metrics to be left standing.

How the industry counts, from pages read on 2026-11-24 through a summarising reader, so each is described here and none is quoted:
- Partner Churn Rate. Every formula found divides by the partners at the start of the period. Impartner's partner retention formula subtracts the partners acquired in the period from the closing count (https://impartner.com/glossary/what-is-partner-retention). Forrester, Canalys and the partner management vendors publish no churn formula.
- Cross-sell Rate. Wall Street Prep's worked example takes the customers existing at the start of the month (https://www.wallstreetprep.com/knowledge/cross-sell-rate). CIENCE divides by the customers eligible for the second product. Other pages say total customers and give no day.
- Upsell Rate. Monetizely's upgrade rate divides the customers who upgraded by the customers at the start of the period (https://www.getmonetizely.com/articles/understanding-and-tracking-saas-subscription-movement-a-guide-to-upgrade-and-downgrade-rates). ProfitWell shows an upgrade rate and publishes no denominator.
- At-Risk Rate, `entered_at_risk`. No published definition of the flow form was found. The share of accounts in the red band on a day is the form practitioners describe, which is the metric's main formula and stays as it is.
- Resurrection Rate. Duolingo's growth model defines the rate as a transition: the users resurrected on a day are the rate times the users dormant the day before (https://blog.duolingo.com/growth-model-duolingo/, 17 February 2023). Amplitude's Lifecycle chart and the growth accounting framework define a resurrected user by no activity in the interval before.

The evidence is thin for four of the five and settled for Resurrection Rate. No source was found that publishes the open form, every event of the period over the opening count, as a deliberate definition. The standard's own prose already described the opening population for each ("at start of period" in every formula block), so the formulas were narrower than the words.

**Decision.** All five become cohort formulas within `v1`, each a governed change that can move a published number.
- Partner Churn Rate: `... at period_start over cohort(field.partner_id, period_start)`. A partner who left counts when they were active on the first day. `by_partner_tier` puts each partner in the tier held on that day.
- Cross-sell Rate and the `entered_at_risk` variant: `... over cohort(field.customer_id, period_start)`. A customer counts when they were active on the first day.
- Upsell Rate: `... over cohort(field.customer_id, period_start where field.upgrade_eligible = true)`. A customer counts when they were active and eligible for an upgrade on the first day, so the numerator is a subset of the denominator.
- Resurrection Rate: `... over cohort(field.user_id, period_start where field.user_status = 'dormant')`. A returning user counts when they were dormant on the first day.

Resurrection Rate needed a rule the compiler lacked. A cohort is the keys its dataset counts as active on the cohort's day (`activeWhen`) and a `where` narrows it, so the dormant users compiled to `user_status = 'active' AND user_status = 'dormant'`, nobody. **A cohort condition that reads the field of the active rule states the membership itself and replaces the rule.** A condition on any other field still narrows the active keys (Commit Accuracy, Upsell Rate).

**Alternatives considered.**
- Leave the five and document the open form: no source publishes it and the 200% reading of Resurrection Rate is a defect on any reading.
- Add the period's joiners to the denominator: no source found does this for any of the five and the opening count is the one element every formula shares.
- Leave the `entered_at_risk` variant alone for lack of a published definition: it would stay the one rate in the standard whose numerator can hold a customer its denominator lacks. It takes the rule of its neighbours and the record says the source is the standard's own consistency.
- A new dataset attribute for "dormant on the day" in place of the compiler rule: the status field already holds the fact and a second rule per dataset would be read by one metric.

**Consequences.**
- A published number changes for a company where a partner, customer or user joins and acts inside one reporting period. Upsell Rate also changes where a customer upgrades without the eligible flag or is flagged and inactive on the first day. On the synthetic dataset four of the five read the same before and after (second quarter: Partner Churn Rate 0.125, Cross-sell Rate 0.0667, `entered_at_risk` 0, Resurrection Rate 1). Upsell Rate reads 0.1111 for the second quarter where it read 0.2222 and 0.1667 for the first half where it read 0.5714: two customers upgrade without the flag and were in the old numerator.
- Each rate stays between 0 and 1.
- Partner Lifetime Value divides by Partner Churn Rate, so it follows.
- Upsell Rate now reads `customer_status` from the customer snapshot, which the adapter template lists.
- The entries keep their per-period staged datasets: the reference export has the same 173 staged entries and `coverage.json` moves seven from at period_start (20 to 13) to cohort (26 to 33), the five, `by_partner_tier` and Partner Lifetime Value. No Core example value or conformance case changes.
- Temporal semantics: "Partner Churn" and "Resurrection" are new with the aggregation `cohort`. "Expansion Revenue" is renamed "Upsell and Cross-sell" with the same aggregation.
- Each rate's entry in its department file gains a "Who is counted" paragraph, which the department page and `llms-full.txt` carry. Its formula block names the opening population in the numerator. The metric's own page states the rule in the notes of its computable definition.
- `test/formula-fixes.test.ts` plants a partner who joins and leaves inside the second quarter, a partner who changes tier before leaving, a customer who joins and then buys a second product, upgrades and turns at risk. It also plants a user who goes dormant and returns. It checks each compiled rate against plain SQL under the new formula and the one it replaced. `test/formula.test.ts` checks the three shapes of a cohort's membership.

---

## [2026-11-24] Every entity and concept has a glossary page and every entity type in the Ossie ontology has an address

**Context.** The record below gave an `iri` to the 16 concepts of `gasp.ontology.yaml` whose page existed and left 45 entity types without one. That count was a list of gaps in the standard: 24 of the 28 entities and one of the 7 concepts (TCV) had no glossary entry. The 20 datasets that are neither an entity nor a CEL class had no page of any kind. The site had no page listing the 54 datasets. On 2026-11-24 the owner asked for the gaps to be closed.

**Decision.**
- **The glossary defines every entity and concept.** `standard/definitions.md` gains a section, Operational Entities, with 21 entries (Campaign, Contact, Ticket, Knowledge Article, Employee, Requisition, Invoice, Quote, Order, Partner, Deal Registration, Project, Project Milestone, Deliverable, Plan, Product, Feature, Release, Deployment, Issue, Vulnerability) and an entry for TCV (Total Contract Value). Lead, Opportunity and User already had entries; Lead is reworded and loses the alias Contact, which is an entity of its own. Each of the 35 entity and concept nodes of the graph carries its `definition` slug.
- **A dataset has an address.** `/v1/datasets` on gaspwiki.com lists the 54 datasets with kind, date and key fields, entities, CEL class and fields, each under an anchor of its id. `datasetUrl` in `urls.ts` writes the address.
- **Every entity type in the ontology carries an `iri`**, 61 of 61, against three root prefixes: `gasp:<slug>` for the 35 with a glossary page, `cel:<anchor>` for the six CEL event classes and `dataset:<id>` (`https://gaspwiki.com/v1/datasets#`) for the 20 datasets that are neither. The rule of the record below holds: an `iri` is the address of a page that exists.

**Alternatives considered.** A glossary entry for each of the 20 remaining datasets was rejected: a snapshot of financials or a survey response is a table, the business term behind it is already defined where one exists and 20 entries written to fill a slot would thin the glossary. Leaving those 20 without an `iri` kept a gap for no reason once the datasets page existed.

**Consequences.** The standard has 121 definitions (99 before). Value types and relationships still carry no `iri`, since fields and edges have no page. The Core example's ontology gains the third prefix and an `iri` on its last two entity types (`survey_response`, `financials`), so the copy in apache/ossie #773 at `c182d39` is one step behind; its branch is refreshed after the datasets page is live, so the address resolves when a reviewer follows it. A dataset renamed in `ontology.json` changes its anchor and its `iri`.

---

## [2026-11-24] The Ossie ontology carries addresses and annotations and a snapshot dataset states its own reading rule

**Context.** The extension audit of 2026-11-23 (`docs/ossie-interop-spec.md`) named three core slots GASP held data for and left empty and one place where core prose repeated the extension. The ontology schema gives a concept an `iri` that root `prefixes` abbreviate. It gives the root, a concept, a relationship and a role an open `annotations` object ("Use `annotations` only for data that the spec cannot express"). `gasp.ontology.yaml` used neither. A semantic model dataset takes `ai_context`, yet the rule for reading a snapshot ("select one snapshot date") sat on each of the 68 metrics of the reference model that read one. Each dataset description ended "Kind: snapshot." and, for the six ledgers, "CEL class: Revenue_Event.", which the GASP extension on the same dataset holds as `kind` and `cel`. The audit also said every entity, concept and field has a gaspwiki.com page. The graph says otherwise: 4 of the 28 entities and 6 of the 7 concepts have a glossary page and fields have none.

**Decision.**
- **An `iri` is the address of a page that exists.** The 10 concepts with a glossary page take it as `gasp:<slug>` against the prefix `https://gaspwiki.com/v1/definitions/`. The six CEL event datasets take the heading of their class on the CEL page as `cel:<anchor>` against `https://gaspwiki.com/v1/cel#`. Both addresses come from `urls.ts` (`definitionUrl`, the new `celClassUrl`), so the route tests cover them. The other 24 entities, TCV, the value types and the relationships carry no `iri`. The root declares the prefixes its concepts use.
- **`annotations` hold what core has no field for, under `gasp_` keys.** `gasp_ontology_version` on the root is the `version` of `ontology.json`, since the document's own `version` is the specification's. `gasp_level` sits on each of the 28 entity concepts and `gasp_edge_class` on each of the 30 relationships written from an `entityRelationships` edge.
- **A dataset's description is its label.** The kind and the CEL class stay in the extension, where a tool reads them.
- **A snapshot dataset states its rule once.** Each of the 25 snapshot datasets carries `ai_context.instructions` naming its grain and the rule ("Snapshot, one row per subscription_id per snapshot_date: select one snapshot_date (the period end), since summing rows across dates double counts."). The metrics of the reference model, the Core example and the conformance cases no longer repeat it. A model `compile_model` writes over a company's datasets keeps the rule on each metric that reads a snapshot, since the tool leaves those datasets as the company wrote them.
- **The checker refuses what upstream refuses.** `checkOntology` reports an `iri` whose prefix is undeclared and a prefix that abbreviates no absolute IRI, the two `prefixes` rules of the upstream validator.

**Alternatives.** A minted namespace (`https://gaspwiki.com/ns/<Concept>`) would give all 61 entity types an `iri` today. It was rejected because an `iri` says two documents mean the same thing and invites a reader to look it up; one that resolves to nothing is a claim the site does not keep. An entity gets its `iri` when it gets its page. Field source categories in `annotations` were left out: 66 of the 280 fields are dates, which have no value type concept to carry them, so the file would hold lineage for some fields and stay silent on the rest. Writing `ai_context` onto a company's datasets in `compile_model` was rejected for the reason the tool already keeps their fields and sources untouched.

**Consequences.** No metric name, expression, extension payload or expected value changes; the 15 conformance cases return the same rows. A consumer reading one metric in isolation finds the snapshot rule on the dataset the metric is declared under or names. A glossary heading that is renamed changes its slug and so the `iri`; the site already answers the old slug with a 301 and the rename now shows in the ontology file's diff. `gasp_level` and `gasp_edge_class` are GASP's names in an open slot, so they carry no meaning to another tool until upstream gives the same facts a field.

---

## [2026-11-23] A metric that reads one dataset is declared under that dataset in every Ossie file GASP writes

**Context.** The Ossie specification gives a metric two scopes. A dataset-scoped metric sits in `datasets[].metrics` and names its dataset's fields directly (`SUM(mrr)`). A model-scoped metric sits in the model-root `metrics`, names each field as `dataset.field` and is defined as the form for "aggregations that span datasets across the model". GASP wrote all of its metrics at the root, which is valid. The run of the 15 conformance cases through the upstream ost view expander (`docs/ossie-ost-spike.md`, 2026-11-23) showed what that costs. The Relational Query Interface exposes dataset-scoped metrics only: "Ossie's model-scoped metrics (the model-root `metrics`) have no declared home relation and are not exposed as measure columns by this interface" (`core-spec/relational_semantics.md`, Section 10). A tool built on it could query none of the 366 metrics in the reference model, though 331 of them read one dataset. The same check found GASP's own readers knew the root list alone, so a company model written the upstream way had metrics that the checker, `compile_model`, `score_drift`, the readiness report and the compile targets passed over.

**Decision.** A metric is declared where the specification's scope rule puts it, by `placeMetrics` in `gasp-wiki-mcp/src/ossie/scope.ts`. A metric whose expression reads exactly one dataset of its model goes under that dataset with single-part field names. A metric that reads several datasets or none stays at the model root with `dataset.field` names. So does a metric whose name is already a field or a metric of the dataset, since upstream gives a dataset's fields and metrics one namespace. The rule holds for every Ossie file GASP writes: the reference model, the Core example, the 15 conformance case models and the model `compile_model` writes over a company's own datasets, where a recompile replaces the earlier `gasp_` metrics in both scopes and leaves the company's own metrics where they were written.

Every reader takes a model's metrics through `modelMetrics`, which returns them from both scopes in the `dataset.field` form. The code that compiles, runs and compares expressions keeps working on one form and reads a company's metric alike from either place. The compile targets list metrics in the standard's order, so a target's output stays the same whichever scope a metric is declared in. The checker reports three mistakes the dataset scope makes possible: a dataset-scoped metric that names a field through a dataset, a metric named like a field of its dataset and a metric name declared twice in one dataset.

**Consequences.** The reference model has 35 metrics at the root where it had 366, with 331 declared under 198 of its 215 datasets. The Core example has 10 at the root and 29 under datasets. No conformance case model has a root `metrics` list. Names, extension payloads, staged sources and every expected value are unchanged; an expression under a dataset differs from its earlier text by the dropped qualifier alone. A consumer that reads the root `metrics` list alone now finds 35 metrics, so the release note names this as a change of shape.

The three direct conformance cases (c12, c13, c14) run through the upstream ost expander as published. The 12 staged cases need one change to a copy, the staged query read as a view, which is the upstream defect drafted in `docs/ossie-ost-query-source-issue.md`. The 35 root metrics were checked against the wide table rule for model-scoped metrics (`core-spec/wide_table_semantics.md` 5.2, 97 aggregates) and none is rejected.

Upstream converters are split on scope (`apache/ossie-converters` at `d44f2b4`): Cube, Omni and Snowflake carry dataset-scoped metrics, the dbt converter drops them without a warning (issue #108) and Databricks leaves the model-scoped ones out (#231). GASP's own compile targets read both scopes. The example in apache/ossie #773 carries the older shape until its branch is pushed; the regenerated files are on the local branch `examples-gasp-saas` at `6b35f2c`.

## [2026-11-22] The shipped log and the MCP server map are files of their own, read on demand

**Context.** A session opened with `/orient` filled its context window before its first task was finished. Three files were read whole at the start: `TODO.md` at 163 KB, of which 128 KB was the Shipped log, `DECISIONS.md` at 214 KB and `CLAUDE.md` at 81 KB, of which 39 KB described `gasp-wiki-mcp/src/` file by file. `CLAUDE.md` is also loaded into every session and every subagent whatever the task.

**Decision.** The Shipped log is `SHIPPED.md` at the repository root and `TODO.md` keeps the three open sections (Next steps, Backlog, Parked). The file-by-file account of the MCP server and its test suite is `docs/mcp-server-map.md`; `CLAUDE.md` keeps one line per module, the rules that hold everywhere (exact-only lookups, URLs from `urls.ts`, the parser quirk, the Workspace switch) and the instruction to read the map before changing an area. The owner's `/orient` skill reads the open sections of `TODO.md`, the newest five decision records with the headings of the rest and leaves `CLAUDE.md` alone when it is already loaded.

**Consequences.** A session start reads about a fifth of what it did. A change to a module now means two edits, the line in `CLAUDE.md` when the summary moves and the bullet in the map, so the map can fall behind; `site-quality.test.ts` holds its tool count to the server's as it does for `CLAUDE.md`. Finished work goes to `SHIPPED.md` with the date, searched by date or subject. `DECISIONS.md` itself stays one file.

## [2026-11-21] The Ossie readers take vendor and dialect names in any case and a table source as an object, ahead of upstream

**Context.** Two upstream pull requests change how an Ossie document may be written and both are open: apache/ossie #712 makes `vendor_name` and `dialect` case-insensitive in ASCII, and #704 lets a dataset `source` be a table object, `{kind: table, identifier: [...]}`, beside the string. The earlier plan waited for each to merge and for the validator pin to move. The owner put the readers on the open-foundation list instead (item 0, 2026-11-19): a document written in either form by another tool should load today. The vendored validator at `1b1ebb6` accepts neither form, so nothing GASP writes may use them.

**Decision.** Read both, write neither.

- Names compare through `sameName` in `ossie/types.ts`, which upper-cases `a` to `z` and leaves every other character, the comparison #712 specifies. Every reader of a vendor or dialect name uses it.
- `migrateDocument`, which every tool runs on a document it loads, respells the names GASP reads by name: a `vendor_name` that is GASP's becomes `GASP` and a `dialect` that is `OSSIE_SQL_2026` or the registered name of a compiler dialect becomes its uppercase form. Another vendor's name and an unknown dialect keep their spelling, because under the specification as merged today they are distinct names and GASP has no business changing them.
- The same pass rewrites a table object to its parts joined by a dot, which #704 defines as the same table in shorthand. The level labels are dropped: the string form cannot carry them.
- A source GASP cannot name is refused in `parseDocument`, with the dataset named: any other `kind`, and a table part that is not a plain identifier (a dot, a space, a leading digit). The SQL writers place table names unquoted, and #704 forbids a consumer to flatten such a part or read a source as another kind.
- #712 also rejects two entries in one list whose names differ only by case. GASP does not enforce that: it is a breaking change of its own that upstream has yet to approve.

**Consequences.** A document in either form gives the same `validate_mapping` report and the same compiled model as the current form, and the document a tool hands back passes the pinned validator. When #712 and #704 merge and the pin moves, the readers need no change; the open question then is whether the writers keep a table object as authored, with its levels, which wants per-dialect quoting in the SQL writers first. A string source with a hyphenated part, such as a BigQuery project id, is still wrapped as a query by `compile_model`, as before this change.

## [2026-11-21] The accuracy benchmark is a research article at /research/benchmark

**Context.** The benchmark sat at `/v1/benchmark` in the docs shell, between AI Tools and Adapter in the sidebar. It is a signed, dated piece of evidence, the kind of page `/research` was opened for the same day, and the owner asked for it beside the churn article with a redirect for the old link.

**Decision.** The benchmark is served at `/research/benchmark` in the research article layout (eyebrow, display headline, byline, reading column, Article JSON-LD), dated 2026-11-07, the day it was first published. It stays an Astro page: every figure is read from the run's JSON, which a Markdown file in the collection cannot do. The article chrome moved out of `[slug].astro` into `ResearchLayout.astro` so both kinds share it, and `src/lib/research-pages.ts` registers a page article for the index. A page article has no Markdown twin; the run's own Markdown and JSON stay under `/downloads/benchmark/`. `/v1/benchmark` is a 301 in `gasp-wiki-frontend/public/_redirects`, and `koinedata-site/public/_redirects` sends its old `/v1/benchmark` straight to the new address ahead of the `/v1/*` splat. The docs sidebar loses the entry, since a sidebar link that leaves the docs shell reads as a broken section.

**Consequences.** Links printed elsewhere (the Claude directory listing, the Ossie posts, the commercial site's cached pages) keep working through the redirect. `site-quality.test.ts` fails if the old page returns, a source links to the old address or the rule goes; `consistency.test.ts` fails on a page article missing from the registry, `VALID_ROUTES` or `llms.txt`; the commercial site's suite checks its rule. The article's prose is unchanged.

## [2026-11-21] Contraction MRR is worded as every reduction in committed recurring revenue, with or without a change in service
**Decision:** The owner's call on 2026-11-21. Contraction MRR was defined as "MRR reduction from existing customers who downgraded but didn't churn" and its list named plan downgrades, removed seats and dropped add-ons. The definition now reads "The reduction in MRR from existing customers who remain customers. Every decrease in committed recurring revenue counts, whether or not the service changed." The list adds a subscription cancelled by a customer who keeps another, price reductions, discounts applied to a running subscription and contract changes that lower the monthly value. The worked case is a customer on $1,000 a month who moves to annual billing at a 10% discount: $10,800 a year, $900 of MRR, $100 of Contraction MRR with the entitlements unchanged.

**Context:** The wording was narrower than the standard's own mechanics. The formula sums every `contraction` event, the derivation rules in `cel.md` type any decrease that leaves the customer above zero as `contraction` and `atl.md` already tagged a price cut or a restructured contract as a contraction (`pricing_adjustment`, `recontracting`). A reader of the definition alone could take a discount for something else. No formula, field or published value changes.

**What the standard now says:** The reason sits on the event: `recontracting` for a restructured contract, `pricing_adjustment` for a price cut or a discount, and `change_nature` `temporary` for a discount with an end date. A one-off credit or refund leaves MRR where it was and sits outside Contraction MRR, as does a move to annual billing at the same yearly price. Expansion MRR names price increases in its list, the mirror case. ChartMogul's help centre classifies a discount the same way (https://help.chartmogul.com/hc/en-us/articles/4416682609426).

**Consequences:** The churn article quotes the new definition and gains the annual billing example. The glossary entry, the Churned Customers exclusion, the relationship pages and the TWIN Modifier label follow the wording.

## [2026-11-21] CARR gains two variants that take churn off early: net of known churn and net of forecast churn
**Decision:** The owner's call on 2026-11-21, the second step of the CARR record below. CARR itself is unchanged. Two variants sit under it in `standard/formulas.json`:

- `net_of_known_churn`: CARR less twelve times the temporary MRR still running, less the ACV of each cancellation made on or before period end for a contract that ends after it. Every input is a contract fact on the ledgers.
- `net_of_forecast_churn`: CARR less the renewal forecast shortfall, which is twelve times MRR less `forecast_renewal_amount`, floored at zero, for each active subscription that carries a forecast and whose term ends after period end. This is Bessemer's wording in full, "netting out forecasted churn or downsell" (https://www.bvp.com/atlas/scaling-to-100-million).

**Context:** The plan offered the contract facts alone as the reading of "known". The owner asked for forecasts as well. One figure holding both would count an ending twice: a subscription under notice is also forecast at zero and the grammar puts each aggregate on one dataset with no join between them. So the readings are two variants and the standard says they are alternatives. A renewal forecast is expected to carry the known endings too.

**Rules this adds to the standard:**
- A `cancellation` on the contract ledger carries the day the contract ends in `contract_end` and the annual recurring value that ends in `acv`. An immediate ending carries the event date. A contract cancelled before it starts carries its start date, so the contract and its cancellation leave the variant together. A withdrawn notice is a second cancellation with the ACV negated.
- A `scheduled_reversal` is dated the day the temporary change ends, early or on time. A temporary change the customer keeps is corrected by an event of the same type and tag with the opposite sign and booked again as `permanent` the same day. MRR, NRR and GRR stay where they were and Adjusted NRR gains the expansion that day.
- `forecast_renewal_amount` is the forecast annual recurring value after the current term, zero when the subscription is expected to end.

**Alternatives considered:**
- One variant holding both deductions: it double counts, as above.
- Summing every `temporary` and `scheduled_reversal` event: a temporary discount would be added back before it reverses, which is an uplift and CARR adds no uplift before it takes effect. The variant reads temporary increases (`new`, `expansion`, `reactivation`) and their reversals (`contraction`, `churn`).
- Reading notice from the subscription snapshot: it has no notice field and a new one would be a field only this variant reads. The contract ledger already holds the cancellation.

**Consequences:**
- No published value changes. On the synthetic dataset both variants equal CARR in every month: nothing is tagged temporary, every cancellation ends its contract the day it is made and no forecast falls short.
- The synthetic dataset's three cancellation rows now carry the day of the cancellation as `contract_end` and the annual value that ends as `acv` (they carried the original contract end and zero). No other formula reads either value on a cancellation.
- The descriptions of `acv`, `forecast_renewal_amount` and `change_nature` in `ontology.json` state the new readings. The CARR section in `finance.md` drops the sentence that a cancellation carries no annual value.
- Usage realisation pairs carry the same two tags and are left out by their classification, since ARR never held them.
- Limits, stated on the metric page: a partial downgrade signed for a later date stays in until it takes effect, since an amendment carries no direction. A subscription without a forecast takes nothing off the forecast variant.
- In the Ossie export the two variants are staged entries (reason `to_date`), so the staged count goes from 171 to 173. Finance sits outside the Core example and apache/ossie #773.
- `test/execute.test.ts` plants each case in its own database: a three-month add-on, a six-month project, an add-on ended early, an add-on made permanent, a usage realisation pair, notice of a September ending, a temporary discount and three forecasts.

---

## [2026-11-21] Contracted ARR (CARR) is a metric of its own beside ARR, by the SaaS Metrics Standards Board's definition
**Decision:** The owner's call on 2026-11-21. ARR stays exactly as it is. CARR (Contracted Annual Recurring Revenue), also called Committed ARR, is added as a Finance metric and a graph node, `carr`: ARR plus the Annual Contract Value (ACV) of each new contract signed on or before period end whose start date is later. The formula is `metric.arr + sum(field.acv where field.contract_event_type = 'new_contract' and field.contract_start > period_end) to_date`. Churn and downgrades come off on the day they take effect, through ARR. This is the first of two steps. The second is a variant that also nets out churn known ahead of time, which is how Bessemer reads the same name.

**Context:** The fixed-term record below left an adjusted ARR open and offered two shapes. The owner asked why a variant was recommended when the industry reports a metric of its own, then chose the metric, added beside ARR and replacing nothing. The published definitions were read by page on 2026-11-21 and they differ on one point.

The SaaS Metrics Standards Board (https://www.saasmetricsboard.com/contracted-annual-recurring-revenue): "Contracted Annual Recurring Revenue (CARR) is defined as contracted annual recurring revenue, whether in production or not yet in production." Its formula is "CARR = (MRR¹ x 12) + Contracted but not yet recognized ARR²". On churn: "CARR should be reduced by churned ARR in the accounting period the down-sell or churn contractually occurs. Churned ARR should not be deducted from CARR upon learning about known churn in the future." It adds that "Committed ARR is a term that is used synonymously with Contracted ARR (CARR)."

Bessemer (https://www.bvp.com/atlas/scaling-to-100-million): "CARR (Committed ARR) builds on the ARR concept by adding committed but not yet live contract values to total ARR and netting out forecasted churn or downsell." Its 2012 definition of CMRR (https://www.bvp.com/atlas/cloud-computing-metrics) takes off churn from customers who "are anticipated to" turn the service off.

So the standards body and the investor agree on the addition and split on the subtraction. The owner chose both readings in order: the Board's as the metric, since it is the published standard and the rule ARR already follows for a fixed term, and Bessemer's as a named variant to follow.

**Alternatives considered:**
- An `adjusted` variant on MRR and ARR that filters on `change_nature`: convenient, since the tag exists, and the first recommendation. The industry reports no such figure under that name, so it fails the owner's rule that the standard takes current industry practice.
- Bessemer's reading as the metric: it needs a rule for what counts as known churn before the number means one thing, and the standards body says in terms that known future churn stays in.
- Renaming or replacing ARR: never on the table. The Board says the two "should not be used interchangeably".

**Consequences:**
- 314 metrics, 302 formula entries, 105 graph nodes (70 metrics) and 213 edges. The new edges are derived: `component` from ARR and `measures` to the customer and subscription entities. No existing formula or value changes.
- The line under ARR in `standard/metrics/core.md` listed CARR and CMRR as other names for ARR. That came from the consumption decision of 2026-11-08, where "committed" meant commitments without uncommitted usage. The line now keeps Committed ARR and Baseline ARR in that sense and points CARR to its own metric. The same sentence under ARR Including Usage Run-Rate in `finance.md` is corrected. Lookups of "CARR" now resolve to the new metric through its heading.
- What the formula reads: `acv`, `contract_event_type`, `contract_start` and `event_date` on `contract_event`, beside the MRR snapshot ARR reads. ACV is recurring only and one year, which is the Board's rule for services, overage and multi-year agreements.
- Two limits, stated on the metric page. Only new contracts are added: the contract ledger carries the annual value of a whole contract, so an upgrade or a renewal uplift signed for a later date enters with ARR when it takes effect (the Board's page is silent on these). A contract cancelled before its start date stays in until that date, since a cancellation event carries no annual value to net against.
- In the Ossie export CARR is staged (reason `to_date`). It sits in Finance, so the Core example and apache/ossie #773 are untouched.
- A mapping that covers ARR and has no contract table scores CARR as partly covered, so `generate_checks` now lists the contract table's freshness check among those it cannot run. The Stripe example goes from 36 checks to 37 with the same 18 runnable.
- `test/execute.test.ts` plants contracts in its own database: one signed in May for a June start adds its ACV to May alone, at the end of June only the contract starting in July is added, and an early renewal, a contract signed after the period and notice of a September ending change nothing.
- Open: the variant net of known churn (`TODO.md`, next steps item 0).

---

## [2026-11-21] A fixed-term project stays in MRR and ARR until its contract ends and `change_nature` is the filter
**Superseded in part 2026-11-26** (the year-or-renewal record): a contract under 12 months with no renewal is fixed-term revenue, outside MRR and ARR. The rule below stands for a contract of 12 months or more with no renewal.

**Decision:** The owner's call on 2026-11-21. A subscription or an add-on with a set end date (a three, six or nine month project, a seasonal add-on) counts in MRR, and so in ARR as MRR multiplied by twelve, until the day its contract ends. Its ending is Contraction MRR when the customer stays and Churned MRR with a churned customer when they leave, in the period it happens, in every standard figure: Revenue Churn Rate, Logo Churn Rate, Net Revenue Retention (NRR) and Gross Revenue Retention (GRR). No formula changes and no published number moves. The filter is the tag the ledger already carries, `change_nature`: `temporary` on the movement that brings the revenue in and `scheduled_reversal` on the one that ends it. `standard/cel.md` now says in words that a whole subscription sold for a fixed term takes the same pair as an add-on (its `new` event and the `churn` event that ends the term), which the Adjusted NRR definition already implied by naming churn events that are not permanent. `standard/metrics/core.md` states the rule under MRR and ARR.

**Context:** The owner asked whether a project known to end counts in MRR and not in ARR. The research article "Nothing changed and churn improved" was being extended to cover downgrades and planned endings and needed the standard's answer.

How the industry counts, read through a research pass's page extracts on 2026-11-21 and unquoted here because the pages were not checked by hand: on MRR the sources agree that a paid recurring term counts until it ends, however short. On ARR they split. The SaaS Metrics Standards Board defines ARR as MRR multiplied by twelve and takes nothing off for churn that is known but has yet to happen. The annual reports of Smartsheet and Progress Software annualise contracts shorter than a year. ChartMogul's strict definition, Zuora and Maxio leave contracts under twelve months out and Dynatrace leaves out month-to-month agreements. No source found exempts a scheduled expiry from churn or contraction on the day the term ends. The standard's ARR already matched the standards body and the filers that annualise, so the owner kept it and asked for the flag.

**Alternatives considered:**
- Leave fixed terms under twelve months out of ARR, as the stricter vendor definitions do: MRR and ARR would then count different subscriptions, ARR would stop being MRR multiplied by twelve and a published number would change for every company with a short contract.
- Keep a planned ending out of the churn figures: no source does, and the standard figures would then depend on a judgement about which endings were expected.

**Consequences:**
- Nothing in `formulas.json` changes. The rule is now written where a reader of MRR, ARR or the ledger looks for it.
- Adjusted NRR and Adjusted GRR are the two figures that leave tagged movements out today. ARR has no adjusted figure yet: a company can total the tagged movements still in force from its ledger, and the standard does not define that sum. Building it is the open step (`TODO.md`, next steps item 0). It needs a rule for a temporary movement that ends early or is made permanent, and it has to leave usage realisation pairs alone, since those are tagged `temporary` on the ledger and sit outside snapshot MRR.
- The ARR section lists Committed ARR (CARR) and CMRR as industry equivalents because each counts contractual commitments without uncommitted usage. Where CARR is defined as ARR less known churn it differs from the standard's ARR on exactly this point. That line is checked against the published definitions in the same step.
- The article's section "The ending everyone saw coming" states the rule and the `QUOTED` list carries the sentence it takes from `cel.md`.

---

## [2026-11-21] Revenue Churn Rate and Expansion Rate follow the customers of the first day of the period
**Decision:** Both become cohort formulas within `v1`. The owner set the rule on 2026-11-21: where the standard has a choice of this kind it takes current industry practice, as successful businesses and the accounting standards define it. Revenue Churn Rate is `(metric.churned_mrr + metric.contraction_mrr) / metric.mrr at period_start over cohort(field.customer_id, period_start)` and Expansion Rate is `metric.expansion_mrr / metric.mrr at period_start over cohort(field.customer_id, period_start)`. A movement counts when the customer was active on the first day of the period and Beginning MRR is the MRR those customers held on it. Their `by_segment` breakdowns take the rule recorded below for NRR and GRR: each customer counts in the segment the customer snapshot gives on that day.

**Context:** The Logo Churn Rate record below left the two metrics as a call for the owner. Each divided the movements of every customer in the period by the MRR of the first day. A customer who joined inside the period and then contracted, churned or expanded was in the numerator and absent from the denominator, so Revenue Churn Rate could differ from 100% less Gross Revenue Retention (GRR) over the same period. By segment each movement read the segment on its own row.

How the industry counts, from pages read on 2026-11-21:
- Paddle (ProfitWell Metrics), "Metrics FAQs for Paddle users": "Metrics excludes users who sign up and churn within the same month from MRR and churn numbers."
- Chargebee, Cancellation MRR Rate: churned MRR over "MRR at the beginning of that period", with the note "Cancellations within the same month of Activation are not included."
- ChartMogul, "The Last SaaS Churn Guide You'll Ever Need to Read" (Ilia Markov, 2021): with customers at the beginning of the period below the line, "including new customers who joined and left during the same month would throw your numbers off". Its Customer Churn Rate report subtracts the customers who joined and churned in the period from the numerator.
- SaaS Metrics Standards Board, Gross Revenue Retention: "The cohort method is the most accurate way to measure GRR and is the preferred approach in most situations."

Read through a summary and unquoted here: the annual reports of Snowflake, Datadog and HubSpot define net retention over the customers of a prior period. The definitions of expansion found (ChartMogul, David Skok, KeyBanc) say existing customers. Two sources add the period's joiners to the denominator instead: Netflix's annual report for 2004 and Stripe's subscriber churn. No source was found that divides every customer's losses by opening MRR alone, the reading the standard held. The accounting standards define revenue and leave churn to the company (ASC 606, IFRS 15). The SEC's 2020 guidance on key performance indicators (Release 33-10751) asks for a clear definition of a metric and how it is calculated, which the cohort clause in the formula states.

**Alternatives considered:**
- Add the MRR of the period's new customers to the denominator, as Netflix did with subscribers in 2004: every loss is then in both parts, the rate falls for any company that is growing and it stops equalling 100% less GRR.
- Keep the formulas: no published definition was found for that reading and the owner's rule excludes it.
- Change Revenue Churn Rate alone: Expansion Rate has the same shape and every definition found counts expansion from existing customers.

**Consequences:**
- A published number changes for a company with a customer who joins inside a reporting period and loses or gains MRR in it. It also changes where a customer changes segment in the period. With neither every value is the same, which the regression test shows on the unplanted fixture. On the example demo over the first half of 2026 Revenue Churn Rate reads 0.19868 where it read 0.21854: a customer who joined in February contracts by 300 in June.
- Revenue Churn Rate equals 1 less GRR over the same period and stays between 0 and 1. Churned MRR, Contraction MRR and Expansion MRR still count every event of the period, so the MRR of customers who joined inside it is in those figures.
- LTV and the LTV:CAC ratio read Revenue Churn Rate, so their values follow. On the demo LTV reads 6375.21 (was 5795.64), LTV-O 5850.31 (was 5318.46), LTV:CAC 1.4913 (was 1.3557) and its O form 1.1955 (was 1.0868). The six entries keep their per-period staged datasets with the reason `cohort`.
- Both metrics now read `customer_id` and `customer_status` from the customer snapshot, so a mapping needs the `customer` dataset to cover them.
- The two entries and their `by_segment` breakdowns are plain sums over `gasp_account_cohorts`, which serves 13 entries (was nine). The reference export has 158 staged datasets (was 162) for the same 170 staged entries and the Core example 12 (was 13). `coverage.json` moves ten entries from at period_start (30 to 20) to cohort (16 to 26) with the totals unchanged at 193 direct, 170 staged and 15 not computable.
- The Acme example maps `segment` on `customer` only, so it now compiles the two breakdowns: 53 metrics (17 direct, 36 staged through 24 datasets), where it compiled 51.
- The temporal semantics "Logo Churn" and "Revenue Churn" carry the aggregation `cohort` (the Logo Churn Rate change had left the first as `aggregate`) and Expansion Rate has its own semantic, "Expansion Revenue Rate".
- The research article named this as its open question. Its formula block and the paragraph under "Gross or net" are rewritten in the same change, with the Paddle, Chargebee, ChartMogul and SaaS Metrics Standards Board quotations.
- The example demo's expected values change again, so the update to apache/ossie #773 carries them when its review moves.
- Five rates still divide a count taken over the period by a count taken at its start, with no cohort: Partner Churn Rate, Cross-sell Rate, Upsell Rate, the `entered_at_risk` variant of At-Risk Rate and Resurrection Rate. They count partners, customers and users and the industry's practice for each had not been checked, so they were left unchanged here. They took the cohort form on 2026-11-24 (the record of that date).
- `test/formula-fixes.test.ts` plants a customer who joins and contracts, one who joins and churns and one who joins and expands inside the second quarter, moves two customers between segments and checks each compiled metric and its breakdown against plain SQL under both readings, with Revenue Churn Rate equal to 1 less GRR for the company and per segment.
- The first push of `/research` left the commercial site's test job red: its suite requires a redirect to the standard for every top-level route of the standard's site. `koinedata-site/public/_redirects` gains the two `/research` rules.

---

## [2026-11-21] Research articles on gaspwiki.com under /research
**Decision:** The standard's site gains a `/research` section for long-form articles, opened on the owner's word with "A churn rate is six decisions" (`/research/how-churn-is-calculated`). The article was rewritten the same day as a narrative essay under the title "Nothing changed and churn improved", at the same address: the owner read the first version as machine-written, heavy on who published what and when, and asked for a single argument told through its stories. The summary list of findings went and the Netflix securities case of 2004 (N.D. Cal. No. C04-2978, both dismissal orders read on govinfo.gov) came in. An article is one Markdown file in `gasp-wiki-frontend/src/content/research/` (the `research` content collection), rendered by `src/pages/research/[slug].astro` and served again as plain Markdown at `/research/<slug>.md` by `[slug].md.ts`. The layout follows the article on the owner's other site that was named as the template: a header band with a kicker, a title and section headings with one phrase in the accent colour, a byline with the date, sourced quotations with the attribution beneath, pull quotes, and closing sections for the standard's answers, the findings, the sources and a glossary.

**Context:** The site had reference pages and no place for an argument. The reasons behind a formula lived in `DECISIONS.md`, which few readers of a metric page open. The Logo Churn Rate change of the same day needed an account a finance reader could follow, with the published definitions it was measured against (Steven Noble's 2011 post for Shopify, Netflix's 2004 annual report, Peloton's annual reports for fiscal 2023 and 2026, David Skok on negative churn).

**Alternatives considered:**
- A page under `/v1`: that tree is the standard itself, carries TechArticle markup and the docs sidebar, and an article with a byline and a date is a different kind of page.
- An `.astro` page per article: the Markdown twin would then be a second copy kept by hand.
- Publishing on the commercial site: the article states the standard's positions in the standard's voice and names no product.

**Consequences:**
- An article restates the standard in prose, the drift surface `CLAUDE.md` warns about. `consistency.test.ts` ("Research articles") holds each article to the source: every formula block equals `standard/formulas.json`, every sentence quoted from the standard is in the named file, every internal link is a route and the prose follows the writing style. A formula or a quoted sentence that changes fails the article until it is rewritten.
- The article is signed and dated, the one place on the site with a byline. The reference pages keep their neutral voice.
- The article names one question as open: whether Revenue Churn Rate takes the day-one rule. When the owner decides it, the paragraph under "Gross or net" is rewritten in the same change. Decided the same day (the record above).
- `/research` is in the Resources menu, the footer, the sitemap and `llms.txt`. Article pages carry Article and BreadcrumbList JSON-LD, `article:published_time` and a `text/markdown` alternate link.

---

## [2026-11-21] Logo Churn Rate follows the customers of the first day of the period
**Decision:** Logo Churn Rate becomes a cohort formula within `v1`, on the owner's word (2026-11-21): `metric.churned_customers / metric.total_customers at period_start over cohort(field.customer_id, period_start)`. A churned customer counts when they were a customer on the first day of the period. Logo Retention Rate reads `1 - metric.logo_churn_rate` and follows the same customers. Their `by_segment` breakdowns take the rule recorded below for NRR and GRR: each customer counts in the segment the customer snapshot gives on that day.

**Context:** The numerator counted every customer with a churn event in the period and the denominator counted the customers of the first day. A customer who joined and churned inside the period was in the first count and absent from the second, so the rate could pass 100% in a small segment. By segment the numerator read the segment on the churn event and the denominator the opening snapshot's, so a customer who changed segment and then churned counted against a segment whose opening count never held them. The record below left this open for the owner. On the fixture over the second quarter, with one customer planted to join in May and churn in June and one moved from Mid-Market to Enterprise before it churns, the company rate read 3 of 15 where 2 of the 15 opening customers churned. Enterprise read 2 of 4 with none of its four opening customers lost and Mid-Market read 1 of 5 with two lost.

**Alternatives considered:**
- Keep the formula and fix the breakdown alone, reading the churned customer's opening segment: the segment rates would reconcile while the company rate still counted customers its denominator never held.
- Add the period's new customers to the denominator: every churned customer is then in both counts and the rate falls for any company that is growing, a different metric from the one the benchmarks quote.
- Leave it: rejected by the owner.

**Consequences:**
- A published number changes for a company with a customer who joins and churns inside one reporting period or who changes segment and then churns in it. The company rate drops by one customer for each of the first kind. With neither kind every value is the same, which the regression test shows on the unplanted fixture.
- The rate stays between 0 and 1. Churned Customers still counts every churn event in the period, so the difference between the two is the customers who joined and left inside it.
- The `customer_counts` variant of Logo Retention Rate keeps its own reading (the closing count less the new customers, over the opening count) and is lower by one for each such customer. Its formula is unchanged.
- The two entries and their `by_segment` breakdowns are staged for two reasons, the cohort and the opening of the period. Coverage names the first, so `coverage.json` moves four entries from at period_start (34 to 30) to cohort (12 to 16) with the totals unchanged at 193 direct, 170 staged and 15 not computable. Their aggregates count distinct customers, which the cohort table does not carry, so each keeps its per-period staged dataset.
- The breakdowns read `segment` from the customer snapshot alone, where the numerator needed it on `revenue_event`. The Acme example maps it on `customer` only, so it now compiles both: 51 metrics (17 direct, 34 staged through 26 datasets), where it compiled 49.
- The conformance cases `c03_at_period_start_logo_churn_rate` and `c15_at_period_start_logo_churn_rate_four_weeks` keep their names, expected values and reading values, the posted 1/14 and 1/13 among them. Their models, reference queries and reading queries gain the cohort's membership filter. The generator accepts a case whose entry is staged for the case's reason among others (`stagedReasonsOf` in `ossie/model.ts`) and the `closing_value` reading of c03 swaps the denominator alone.
- Revenue Churn Rate and Expansion Rate have the same shape (movements in the period over MRR at period start, by the segment on each row) and are unchanged. A call for the owner, made the same day (the record at the top of this date).
- `test/formula-fixes.test.ts` plants the two customers and checks the compiled metric and its breakdown against plain SQL under both readings.

---

## [2026-11-21] NRR and GRR by segment group the cohort by the segment held at period start
**Decision:** The `by_segment` breakdowns of Net Revenue Retention (NRR) and Gross Revenue Retention (GRR) change within `v1`, on the owner's word (2026-11-21). Each customer active on the first day of the period counts in the segment the customer snapshot gives them on that day. Every snapshot and event of theirs in the period counts there with them. The rule is general and lives in the compiler: under `over cohort`, a breakdown by a field the cohort key's dataset carries groups the members and leaves the rows they own ungrouped. NRR and GRR are the two entries it reaches today. With the rule in place both breakdowns are served by the cohort table `gasp_account_cohorts`, which gains a `segment` column beside the customer key.

**Context:** Until now each aggregate was grouped by the segment on the rows it read: the opening MRR by the subscription snapshot's segment at period start and each movement by the segment on the event. A customer who changed segment during the period had opening MRR in one segment and movements in another. On the fixture with two planted movers over the second quarter (c07 from SMB to Enterprise before a 1,000 expansion; c14 from Mid-Market to Enterprise before a 300 contraction), Enterprise NRR read 1.1563 where its own opening customers retained 0.9375, SMB read 1.1359 against 1.2330 and Mid-Market 0.7143 against 0.6531. A retention rate follows a fixed set of customers, so a segment's rate should follow the customers who opened the period in it. A table keyed by customer gives the same reading. The 2026-11-20 record left the two breakdowns on per-period staging until the owner made the call.

**Alternatives considered:**
- Keep the reading by row and stage the two breakdowns per period: no published number moves and the segment rates keep mixing two populations for any customer who changes segment. Rejected by the owner.
- The segment held at period end: it credits a customer's whole period to a segment they may have joined on its last day. A customer who churned has no closing segment to read.
- Attribute each movement to the segment on its date and the opening MRR to the opening segment (the old reading) with a reclassification line between segments: a fuller account of movement between segments and a new metric shape. Outside this change.
- Write the rule into the two formulas, with a grammar term for the member's field: one more construct to learn for something the cohort already implies. A breakdown of a cohort metric by an attribute of the cohort's key has one sensible reading, so the compiler applies it.

**Consequences:**
- A published number changes for a company with a customer who moved segment inside a reporting period: the customer's movements count in the segment they opened in. With no such customer every value is the same, which the regression test shows on the unplanted fixture. The company-wide NRR and GRR are unchanged in every case.
- The two breakdowns now read `segment` from the customer snapshot alone. A mapping needs `segment` on `customer`, where before it needed it on `subscription` and `revenue_event`. The Acme example maps it on `customer` only, so it now compiles both breakdowns: 49 metrics (17 direct, 32 staged through 24 datasets), where it compiled 47.
- A segment with no customer active at period start has no opening MRR and its rate is NULL, as a ratio over zero is. The rows come from the customer snapshot's distinct segments.
- The reference export serves nine entries from the cohort table and goes from 164 staged datasets to 162 for the same 170 staged entries. `gasp_nrr_by_segment` and `gasp_grr_by_segment` carry the expression of `gasp_nrr` and `gasp_grr` with `gasp_breakdown: segment`. A consumer groups by `gasp_account_cohorts.segment`. The extension schema is unchanged, so `gasp-ossie-validator` 0.1.1 passes the new files.
- The compile targets carry the column by its role: a dimension in the Snowflake view, a string dimension in the Cube cube and a categorical dimension in the dbt semantic model.
- Churn and the MRR movement metrics keep grouping by the segment on the event, as `cel.md` describes. Logo Churn Rate by segment is not over a cohort in the grammar: its numerator reads the event's segment and its denominator the customer snapshot at period start, so a customer who changes segment and then churns in the same period counts against the new segment's opening count. Left as it is and noted for the owner, who changed it the same day (the record above).
- `test/formula-fixes.test.ts` plants the two movers and checks the compiled breakdowns against plain SQL under both readings; `test/ossie-model.test.ts` plants the same two and checks the table grouped by segment against the per-period source in every period.

---

## [2026-11-20] NRR and GRR read one cohort table, a row per customer per period
**Decision:** The Ossie export gains one staged dataset at a finer grain than a period: `gasp_account_cohorts`, with one row per customer per reporting period over the customers active on the period's first day. `ACCOUNT_COHORTS` in `gasp-wiki-mcp/src/ossie/cohorts.ts` declares each amount column as a formula in the GASP grammar (opening MRR, the expansion, contraction and churn movements, the permanent ones for the adjusted forms) and `compileCohortTable` compiles it per customer. An entry is served by the table when every aggregate of its formula under the same cohort is one of those columns, matched as a parsed fragment and never by name. Seven entries qualify: NRR with its O, M and adjusted entries and GRR with its per-customer and adjusted entries. Each is written as plain sums over the table's columns, so `SUM(gasp_account_cohorts.opening_mrr)` and its siblings replace seven per-period datasets. Coverage keeps them `staged` with reason `cohort` and adds `cohortTable: true`. `compile_model` and the three compile targets write the same table over a company's own names. This reverses the 2026-10-13 choice to keep every staged dataset at one row per period, which that record left open "once a consumer asks".

**Context:** A per-period staged dataset holds one number, so a consumer can read NRR and do nothing else with it: no slice by plan, region or owner and no list of the customers behind a fall. The interop spec has sketched `gasp_account_cohorts` since its first draft, the upstream example pull request (apache/ossie #773) shows NRR as a query a reviewer cannot read as a model and the semi-additive thread on dev@ is asking what a dataset can say about its own grain. A table keyed by period and customer answers all three with constructs every Ossie engine runs today. The values are checked: each of the seven entries equals its per-period staging over ten periods on PGlite, in the reference model, through the fixture adapter's own names, as Cube measures and as dbt measures.

**Alternatives considered:**
- Keep per-period staging for every entry: nothing to build and nothing a consumer can slice. Rejected for the reasons above.
- Build `gasp_mrr_movements` as well, as the backlog item named it: the six movement metrics (New, Expansion, Contraction, Churned and Reactivation MRR and Net New MRR) are direct expressions over `revenue_event` in the export already, so a staged table would restate a dataset the model has. Closed as met.
- Serve the `by_segment` breakdowns of NRR and GRR from the table too (decided the next day, the 2026-11-21 record above): today each groups its aggregates by the segment on the rows it reads, the snapshot's at period start and the event's on the day. A table keyed by customer gives one segment per customer for the period, which moves revenue between segments for a customer who changed segment in the period. That changes a published number, so it is the owner's call and the two entries stay on per-period staging until it is made.
- A separate table per metric at customer grain: seven tables repeating the same opening MRR. One table with the columns in use is smaller and lets a consumer compare the forms row by row.
- Match served entries by formula id: a list to maintain. A formula edit could also leave an entry reading columns that no longer state it. Matching parsed fragments means an edited formula falls back to per-period staging by itself.

**Consequences:**
- 164 staged datasets serve 170 staged entries (163 per-period ones and the cohort table). `coverage.json` counts are unchanged: 193 direct, 170 staged, 15 not computable.
- The extension schema `gasp-ossie-extension-v1.json` changes: a dataset's `for` is a metric name or a list of them and a staged dataset may carry `cohort` with its key and point. The model's `compiled.staged` counts staged datasets. `gasp-ossie-validator` 0.1.0 on PyPI holds the earlier schema, so `validate.py --vendor GASP` with the installed package fails the new reference model with two findings on `gasp_account_cohorts` (`cohort` is an additional property and `for` must be a string; run on 2026-11-20). The repository's own tests install the package from its directory and pass. 0.1.1 carries the new schema, released on the owner's word of 2026-11-21.
- The table holds only the columns the selected metrics sum, so a model compiled for MRR and NRR alone has no GRR columns.
- A period with no cohort has no rows and a sum over no rows is NULL, as the per-period dataset gave.
- The rows are keyed by `period_start` and customer, so the period spine must hold one period per start date for the sums to be right. The reference queries filter one period, as every staged query does.
- The source correlates scalar subqueries on the period and the customer. It runs on PGlite and DuckDB. The Snowflake, BigQuery and Databricks sources are generated by the dialect table and have not been run on a live warehouse.
- The example under `standard/exports/ossie/example/` drops from 16 staged datasets to 13 and is ahead of the files in apache/ossie #773. The pull request is updated when its review moves, in one push.
- The conformance case `c01_cohort_nrr` keeps its expected value and readings. Its model and reference query now read the cohort table.

---

## [2026-11-20] The grammar test generates upstream's parser on each run
**Decision:** GASP's expressions are parsed with the upstream ANTLR grammar the way upstream's own tests do it. `OssieExpression.g4` and its two fixture files are vendored unchanged beside the validator. `test/ossie-grammar.py` generates the Python parser with the ANTLR 4.13.2 tool under Java, with the jar fetched from Maven Central on first use and checked against the SHA-256 upstream pins. It runs under `uv` with the matching runtime. Nothing generated is committed. The test skips without `uv` or Java and both test workflows install Java.

**Context:** The validator parses expressions with sqlglot, which accepts far more than the expression language states. The grammar is the stricter reading and the one a second implementation is likely to build on, so an expression it rejects is a portability risk the validator cannot show. The owner chose between this and a committed JavaScript parser on 2026-11-20.

**Alternatives considered:**
- A generated JavaScript parser committed with an `antlr4` dev dependency: runs with no Java, but it is about 4,900 lines of generated code to review at each re-pin and a parser that can fall behind the grammar it claims to be. Generating on each run cannot drift.
- Parsing only the metric expressions: the acceptance asked for the direct metrics, yet the same grammar reads field expressions and mapping references in under four seconds for all of them, and the one finding came from the mapping.
- Quoting the reference into the `order` dataset (`"ORDER".order_id` passes the validator and the grammar): it changes the published mapping for a word upstream is already making usable as a name in #719. The specification's own example writes `order.sales` bare.

**Consequences:**
- The suite needs Java 11 or later for this one file. A machine without it skips five tests; CI does not.
- The first run on a machine downloads a 2 MB jar. The hash check fails the test on a jar that differs.
- `order` references are a pinned exception. The test fails when the grammar starts to accept them, so the exception cannot outlive #719.
- A re-pin copies eight files and checks whether upstream moved its ANTLR version.

---

## [2026-11-19] The portability profile reads the full ladder; a key that repeats a field is repaired on load
**Decision:** Two rules that came with moving the vendored Ossie validator from `5eb0523` to upstream `344259a`.
- **Rungs.** Each direct entry is tagged with the highest rung of upstream's ladder, M0 to M8, whose construct it uses: a window is M7 with an `ORDER BY` and M8 without one, a date scalar M6, arithmetic over aggregates M5, fields of two datasets M4, a filtered aggregate M3. The `constructs` list stays as it was and names everything the expression uses, lower rungs included.
- **Keys.** `adapterToOssie` takes each key from `primaryKey` in `model.ts`, the function the reference export uses. `migrateDocument` drops a field a `primary_key` names twice, keeping the first.

**Context:** Upstream published M4 to M6 in #631 and M7 and M8 after it, so the profile's "held rungs" were no longer held. Upstream #705 added `uniqueItems` to `primary_key`. The synthesised model for a v1 adapter wrote `[date, date]` for the three datasets keyed by their own date (`financials`, `forecast`, `balance_sheet`), which the old schema accepted and the new one refuses. Two suites failed at the new pin on exactly that.

**Alternatives considered:**
- M5 only where two aggregates meet, with a scaled single aggregate such as ARR left on M3: upstream describes M5 as a metric built from others and carried with their expressions inlined. ARR is `metric.mrr * 12` in the formula and reaches the export inlined, which is that form. One rule for all arithmetic over aggregates is also the one the `constructs` list already counted.
- A rung per construct, with no order: a converter is graded rung by rung and the question an adopter asks is how much of GASP survives a converter that passes up to a given rung. The highest rung answers it and `constructs` keeps the detail for a converter that passes M5 and fails M4.
- New constructs for the two window rungs: no direct entry uses one, so the summary would gain two keys that are always 0. The rungs M7 and M8 carry the zero already.
- Refusing a saved model with the repeated key: the model came from a GASP tool, the repair is exact and the tools already migrate older shapes on load.

**Consequences:**
- `coverage.json` changes for 130 entries (113 now on M5, 17 on M6) and gains five keys under `portability.rungs`. No other exported file changes and the construct counts are the same.
- M4 holds no entry and cannot: each GASP aggregate reads one dataset, so an expression across two datasets combines an aggregate from each. The 35 cross-dataset entries are counted under `constructs`. A test pins M4, M7 and M8 at 0.
- The M3 note about the `CASE WHEN` fixture is gone from the page and the summary, since M3 now carries the `FILTER` form too.
- A company model saved before the fix loads and validates; `compile_model` hands it back with each key field once.

---

## [2026-11-19] The conformance set grades snapshot readings; the vendor validator goes to PyPI by trusted publishing
**Decision:** Two additions on the owner's word (2026-11-19), both following the semi-additive thread on dev@ossie.apache.org and apache/ossie #765.
- **Snapshot cases.** The conformance set gains a second group beside the eleven construct cases: three direct snapshot metrics read on the last snapshot date of the period (June MRR, second-quarter MRR, Total Customers for June) and one staged opening case (Logo Churn Rate over the four weeks from 2026-02-09). A case may list `readings`: the value a named mistake returns, or the value another reading in use returns. The generator computes every one on the fixture. A result is graded right (the expected rows), alternative (a listed reading other tools take and GASP does not), wrong (anything else, with the mistake named when the value is a listed one) or failed (no value).
- **PyPI.** `gasp-ossie-validator` is released from the public mirror by a workflow run by hand, `publish-ossie-validator.yml`, through PyPI trusted publishing. This settles the point the 2026-11-13 record left with the owner.

**Context:** The thread (2026-11-19) gave six figures from the fixture and offered cases with the wrong values listed by the mistake that produces them, graded as right, wrong or failed. Jean-Baptiste Onofré's reply asked for them as fixtures and said both opening readings are in use: the snapshot dated on the first day of the period and the close of the period before. With `GASP` in the vendor catalog since #765, `validate.py --vendor GASP` is a documented run that needed the GASP repository on disk.

**Alternatives considered:**
- A third grade only for failure, with the prior close counted as wrong: JB's reply names it as a reading tools take, so a harness that returns it has not made a mistake. It is reported by name and kept apart from both right and wrong.
- The prior close as a reading on the existing opening case (c03): on a calendar month of the fixture the customers active on the last day before the period and on its first day are the same twelve, so the two readings return one value and the case separates nothing. The new case starts on the day a customer starts, 13 against 14.
- Typed wrong values: a number in a file goes stale when the fixture moves. The runner computes each reading, then refuses one that equals the expected value or another reading of the same case.
- A PyPI API token in a repository secret: a long-lived credential to store and rotate. With a trusted publisher PyPI takes the upload because it comes from that workflow in that repository, and no token exists.
- Publishing on every push or on a tag: the mirror receives pushes from a bot and tags nothing. A run by hand after a version bump is the whole release process and PyPI refuses a version it already holds.

**Consequences:**
- The set is 15 cases in 63 files (about 1 MB; it was 45 files). The `customer` and `subscription` slices carry every date of June, which the summing readings need, and the bounds of the four-week period. `data/period_spine.sql` has a row per period.
- `manifest.json` gains `grading` and, per case, `kind`, `group`, `period` and `readings`; a case with readings has a `readings.sql` that returns them. `test/ossie-conformance.test.ts` pins the posted figures and reruns every reference query and reading from the published files alone.
- The dev@ post gave 525 as "the same count" over June's rows. The published expression counts distinct customers, which gives 19 over those rows; 525 is the active rows counted without `DISTINCT`. The case lists both, each under its own name.
- The example demo is unchanged, so apache/ossie #773 needs no refresh.
- The package gains its own `LICENSE`, `.gitignore`, author and classifiers, and its README names the install from the index. `test/ossie-vendor.test.ts` builds it and checks what the wheel and the sdist carry. The mirror's token must be allowed to write workflow files, which it has done since the test workflow first went over.
- The first release took two steps of the owner's, the pending publisher on pypi.org and one run of the workflow, and 0.1.0 went up on 2026-11-19. Later releases are a version bump and a run.

---

## [2026-11-19] Commit Accuracy follows the opening commit; 90-Day Turnover counts a hire at day 90
**Decision:** Two formulas change within `v1`, on the owner's word (2026-11-19). They are the two the 2026-11-10 record left open.
- **Commit Accuracy** follows the deals in the `commit` forecast category on the first day of the period, read from that day's opportunity snapshot, and counts those won with a close date in the period. The grammar gains what this needs, a condition on a cohort: `over cohort(field.opportunity_id, period_start where field.forecast_category = 'commit')`.
- **90-Day Turnover** counts each hire once, in the period their 90th day falls in (hire date plus 90 days between period start and period end). The grammar is unchanged.

**Context:** The old Commit Accuracy read both sides from the period-end snapshot. Its numerator needed a won deal still in `commit`, and a closed deal carries `closed`; its denominator was the deals in commit at period end, which is the commit for the period after. On the fixture's April it returned 0 where two deals opened the month in commit and one of them was won. The 90-Day Turnover of 2026-11-10 counted a hire in the month they were hired, from a period-end snapshot that cannot see a later departure, and no later period held that hire: someone hired on 20 March who left on 19 April was never reported.

How the industry models each shape was checked first. Salesforce keeps the forecast category on each `OpportunityHistory` row, a snapshot model, and has no column for the opening commit; sales glossaries define commit accuracy as the committed deals won over the deals committed at the start of the period. PwC Saratoga defines 90-day turnover as new employees who left within three months of hire over new hires and leaves open which period reports a hire.

**Alternatives considered:**
- A new field holding the forecast category at period start (the backlog's earlier recommendation, withdrawn): no CRM stores it, and one column cannot hold both a month's opening and a quarter's.
- Commit Accuracy as `notComputable`: the daily opportunity snapshot already holds everything the definition needs.
- 90-Day Turnover on the hire-month cohort, read 90 days after the period closes: the rate for a period would be reported a quarter late or restated as departures arrive, and it needs a snapshot from after the period, which no formula reads.

**Consequences:**
- Each number moves for a company that computed the old form. Ids, slugs and URLs are unchanged; `GOVERNANCE.md` lists the case and `CHANGELOG.md` has the old and new formulas.
- A cohort condition is read from the dataset the cohort key identifies, on the cohort's day. It holds no aggregate and every field in it must sit on that dataset; `validateFormula` and the compiler refuse anything else and `get_formula` lists its enum filters.
- Commit Accuracy needs the opportunity snapshot of the period's first day. A warehouse that keeps month-end snapshots only has an empty cohort and gets no value. Its staged reason in the Ossie export moves from period bound in filter to cohort (12 cohort entries, 93 period bound in filter; direct and staged totals unchanged) and its temporal semantic is the new `Commit Accuracy`, a deal cohort at period start.
- 90-Day Turnover stays a direct expression and is final when first reported. A period's rate describes the hires of about three months earlier: June covers the people hired from 3 March to 1 April.
- `test/formula-fixes.test.ts` runs both on the fixture beside the formulas they replace: Commit Accuracy for April gives 0.5 against the old 0, and a planted hire who leaves on day 30 gives June a rate of 0.5 where the old formula never counted them. `test/formula.test.ts` covers the cohort condition.

---

## [2026-11-15] The koinedata.com homepage is written for an executive
**Decision:** The commercial homepage opens with the problem and the benchmark figure ("AI agents that get your numbers right"), shows the comparison directly under the hero, then states three outcomes (one set of numbers, a named owner for each, it runs where your data lives), certification in one paragraph and the design partner places. It runs to about 400 words, the chart's labels included, where the first version ran to about 1,050. It names no MCP tool and no pipeline term (readiness level, semantic model, drift, dialect). The four-step "How it works" section, the six benefit tiles and the paragraph on which tools are free came off the page; one line, "For your data team: how it works, tool by tool", links to the tools page on gaspwiki.com and one closing line says the standard stays free. The call to action is "Talk to us" throughout. Prices stay off the page.

**The chart:** `shared/benchmark/BenchmarkComparison.astro` takes `plain`, which labels the columns "Without a definition" and "With the GASP definition" and counts "answers correct". The standard's pages keep the original labels. The hero's figures are computed from the same run, as a range across the models.

**Guards:** `koinedata-site/test/site.test.ts` fails when the homepage source carries a tool name or one of the pipeline terms and when the built page reaches 450 words.

**Context:** The owner asked for the page to be simplified for executives. The first version was the Workspace page moved from the standard's site, written for the data and AI platform lead who would install it. The person who decides to buy reads the hero and one screen more. The strongest argument, that the same models went from 60% and 70% right to 100% with a definition, sat in the fourth section under twelve boxes of detail. A CEO or CFO is assumed to read first and pass the page to a data lead, who has the link to the detail.

---

## [2026-11-14] The standard returns to gaspwiki.com; koinedata.com becomes the commercial site
**Decision:** The GASP Standard lives on gaspwiki.com again: the site, every canonical URL the MCP tools emit, the remote data and version fetch, the package `homepage`, the registry `websiteUrl` and the free hosted endpoint the docs name (`https://mcp.gaspwiki.com/mcp`). koinedata.com is a separate site for the commercial services from Koine Data: GASP Workspace, GASP certification and the design partner programme. This supersedes the 2026-11-09 record below, which moved everything to koinedata.com.

**Two voices:** gaspwiki.com is a reference, written in a neutral voice and maintained by Gareth O'Shea, with no company named as owner or publisher (footer, JSON-LD Organization, privacy and accessibility pages). koinedata.com is a company's site, written as "we" and "your", with Koine Data as the named owner. The products keep their names, GASP Workspace and GASP certification, written "by Koine Data" on first reference.

**The commercial site:** `koinedata-site/`, a second Astro project in the private monorepo (Astro 4 and Tailwind, static, light theme, no React), starting from the GASP design tokens with its own wordmark. The Workspace page moved there as its homepage, beside a privacy page and a 404. It deploys as its own Cloudflare Pages project (root directory `koinedata-site`) and is never mirrored, since `mirror.yml` lists the public directories by name. The benchmark comparison component and its figures live in `shared/benchmark/` and both sites import them, so both state the same run. They began inside `gasp-wiki-frontend/src`, which failed on the first clean build: Vite reads the nearest `tsconfig.json` for each TypeScript file, that project's extends a package from its own install and the commercial build installs only its own. A file under `shared/` imports relative paths only and has no `tsconfig.json` above it (`shared/README.md`). The same clean build found the lockfile npm 10 refused, fixed by pinning `vitest` to a release on Vite 7.

**Cross-references:** the standard's site names the offer in three places, each a link to `https://koinedata.com`: one labelled block on the homepage, one external link in the navigation and one footer line. The "Domain split" tests in `site-quality.test.ts` fail when Koine Data or koinedata.com appears in any other source file of the standard's site, when a link goes deeper than the root or when the publisher credit returns. The commercial site links to the standard through `standard()` in `koinedata-site/src/lib/site.ts`; `koinedata-site/test/site.test.ts` checks the links, the redirects and the copy.

**Redirects:** gaspwiki.com `/workspace` answers 301 to `https://koinedata.com/`. koinedata.com answers 301 for every path the standard held (`/v1/*`, `/downloads/*`, `/schemas/*`, `/api/*`, `/commands/*`, the quiz, the accessibility page and the llms files) to the same path on gaspwiki.com with `?ref=koinedata` appended. The query string is deliberate. Browsers that visited gaspwiki.com between 2026-11-09 and 2026-11-14 hold a cached permanent redirect from `gaspwiki.com/x` to `koinedata.com/x`; sent back to the bare path they would bounce between the two domains, while `gaspwiki.com/x?ref=koinedata` is an address no cache has seen. Canonical tags carry no query, so a search engine sees one URL per page. The redirect rule on the gaspwiki.com zone that sent everything to koinedata.com was turned off on the day of the flip, 2026-11-14 (kept, disabled). It had also been the only thing answering on `www.gaspwiki.com`, which was never a custom domain of the Pages project, so a zone rule "www to apex" now sends `www.gaspwiki.com` to the same path and query on `gaspwiki.com` with a 301: one host for the standard.

**Workspace addresses stay on koinedata.com:** the tools' sign-in message and the protected-resource metadata's `resource_documentation` name `https://koinedata.com/workspace`, which answers 302 to the homepage until the report pages of Workspace step 3 live under it. The `WORKSPACE_RESOURCE` default is `https://mcp.koinedata.com/mcp`. npm 1.20.0 was published before the 2026-11-09 move, so against the published package no URL of the standard changes; only these Workspace addresses do. The Workspace is off by default.

**Open for Workspace go-live:** the hosted app answers on both `mcp.koinedata.com` and `mcp.gaspwiki.com`, the address in the Claude directory listing. With sign-in on, a protected tool called through `mcp.gaspwiki.com` gets a 401 whose metadata names the resource `https://mcp.koinedata.com/mcp`. A client that checks the resource against the URL it connected to (RFC 9728) refuses it. To settle before the variables are set (`docs/workspace-next-steps.md`, step 4): serve the metadata per request host, or have the free endpoint tell the caller to connect to `mcp.koinedata.com` for the Workspace tools.

**Identifiers stay:** as in the 2026-11-09 record. The two schema `$id`s and `GASP_ONTOLOGY_IRI` never left gaspwiki.com. `hello@gaspwiki.com` stays the standard's contact. The commercial site uses it until a koinedata.com mailbox exists (`CONTACT_EMAIL` in `koinedata-site/src/lib/site.ts`, the one place it is written).

**Context:** The owner reversed the direction of the 2026-11-09 move on 2026-11-13 and approved the plan on 2026-11-14. A standard that asks other vendors and Apache Ossie to adopt it reads as neutral when no company's offer shares its domain and its footer. The commercial offer needs a company's voice and a named owner. One site could not hold both. A second repository was weighed and set aside: the commercial pages share the design tokens and the benchmark figures with the standard's site and the private monorepo already keeps them out of the mirror. A path on gaspwiki.com was set aside because it keeps both voices on one domain.

---

## [2026-11-13] GASP's Ossie vendor validator is a Python package beside the vendored validator, reading a derived copy of the extension schema
**Decision:** The checker for the upstream vendor hook (apache/ossie #697, `validate.py --vendor GASP`) lives in `gasp-wiki-mcp/gasp-ossie-validator/`: a Python package that registers `gasp_ossie_validator:check` under the entry point group `ossie.vendor_validators` as `GASP`. It validates each payload against `ModelExtension`, `DatasetExtension`, `MetricExtension` or `MappingExtension` by the kind of site the upstream validator names. The schema it reads is a copy of `standard/gasp-ossie-extension-v1.json` inside the package, written by `npm run derive` and held current by `derive:check`. A GASP payload on a field or a relationship is a finding in both the Python checker and `checkExport`. The package is unpublished and outside the npm tarball. The vendored validator moved to upstream `5eb0523` the same day, the first pin that carries the hook.

**Context:** #697 merged on 2026-11-12. The upstream validator checks that an extension's `data` is an object and hands the contents to whichever checker is installed for the vendor name; the hook loads Python entry points, so the checker has to be Python. GASP already validates the same payloads in TypeScript (`check.ts`, with ajv) for `validate_mapping` and `compile_model`, against the same schema. The upstream release pull requests for 0.3.0-incubating open over the weekend of 2026-11-14.

**Alternatives considered:**
- Read the schema from `standard/` at build time with a hatch `force-include`: one copy on disk and a package that builds only inside this repository. A derived copy builds from its own directory, so it can go to PyPI unchanged.
- Fetch the schema from its published URL at run time: the validator then needs the network and checks against whatever is served, not what the commit holds.
- Wait for 0.3.0-incubating before moving the pin: the hook would stay untested here through the release window. Every export passed at `5eb0523` and the schema version is unchanged, so the move cost nothing.
- Stay silent on fields and relationships: an extension GASP never defined would pass as valid GASP.

**Consequences:**
- Two implementations check one schema. `test/ossie-vendor.test.ts` plants bad payloads at five sites and requires one `[Vendor GASP]` line per `checkExport` finding with the same text, so they cannot drift apart unnoticed.
- `npm run derive` has one more output and `test/derived.test.ts` covers it; a schema edit without a derive fails the suite.
- `validateUpstream` takes several files per run and `{ vendor: true }`. The vendor tests need `uv`, as the other validator tests do, and skip without it.
- Tools now report a `vendor_name: GASP` entry on a field or a relationship. GASP writes none, so no document it produced changes status.
- Publishing to PyPI is the owner's decision. Until then the package installs from its directory (`uv run --with ../gasp-ossie-validator`). Decided on 2026-11-19: see the record of that date.
- When the pin moves to the 0.3.0-incubating release the refresh steps in `ossie-validator/README.md` apply as before.

---

## [2026-11-11] GASP writes Apache Ossie 0.3.0.dev0 and still reads the documents it wrote before
**Decision:** Every Ossie document GASP writes (the export, the example, the conformance cases and the documents the pipeline tools return) declares `0.3.0.dev0` and carries its payloads under `nonportable_extensions` with `data` as an object. `custom_extensions` is gone from the writers. The readers keep it: `migrateDocument` in `gasp-wiki-mcp/src/ossie/types.ts` rewrites a parsed document that declares `0.2.0.dev0`, uses the old key or holds `data` as a JSON string into the current shape before any check runs, so a tool given an old document works on it and hands back a current one. The YAML writer (`ossieYaml`) quotes every string a YAML 1.1 loader would read as another type. The validator is re-vendored at `ec1d089`. The owner asked for the move on 2026-11-11.

**Context:** apache/ossie #522 merged on 2026-11-11 (`08d2ad3`) as a hard break: the upstream schemas reject `custom_extensions`, take `data` as an object and treat a date, a timestamp or a non-finite float under it as an error. #691 (2026-11-09) made `0.3.0.dev0` the only version the schemas accept. The 2026-11-04 record chose to read both forms and write the pinned one until that merge. Mappings and models written by the releases up to 1.20.0 are in users' hands in the old form. A Workspace store will hold whatever was saved to it. The upstream validator loads YAML 1.1 through PyYAML while GASP writes with a YAML 1.2 library, so with `data` now structured an unquoted `yes`, `010` or `2026-01-01` in a company's document would change type on the way in.

**Alternatives considered:**
- Drop the old key from the readers too: the least code. Every mapping or model saved before today then fails `validate_mapping` on a key name until someone edits it by hand.
- Keep writing the old form behind an option: upstream main rejects it, so the option would produce documents no other tool accepts.
- Quote every string in the YAML: safe under any loader and a diff on every line of every exported file. The `yaml-1.1` compatibility mode quotes only the strings that need it. The 17 exported files come out byte for byte the same with it.

**Consequences:**
- A file exported before today fails the upstream validator at main. `npm run derive` and `npm run conformance` regenerate the committed ones; a company's own document moves by passing through any tool.
- `standard/gasp-ossie-extension-v1.json` stays version 1: the payload shapes are unchanged, only the entry that carries them.
- `save_workspace` stores the migrated document, so the store holds one form.
- `migrateDocument` is the only code that names the old key and the old version. Removing the legacy read later is that function, its call in `parseDocument` and the second group in `test/ossie-extension.test.ts`.
- `test/ossie-extension.test.ts` holds the legacy cases (the same report, compiled model and checks as the current form) and `test/ossie-yaml.test.ts` reads every exported file under YAML 1.1, YAML 1.2 and PyYAML when `uv` is on PATH.
- The upstream branches follow: `examples-gasp-saas` carries the regenerated example and `vendors-gasp` has main merged in, both local until the owner pushes.

---

## [2026-11-10] Four formulas corrected to the population their definitions name
**Decision:** 90-Day Turnover, Average Services Deal Size, Days to Renewal and Auto-Renewal Rate change formula within `v1`. In each the prose definition was right and the canonical formula read a wider population: every early leaver in the company's history, every services opportunity whatever its stage, every subscription including cancelled ones and past term ends, every contract ending including the lapsed. The formulas now carry the missing filters (`CHANGELOG.md` Unreleased has the old and new behaviour of each). The owner approved the change on 2026-11-10.

**Context:** A consistency audit on 2026-11-10 paired all 301 formula entries with their prose and found five that disagree. By `GOVERNANCE.md` a change of population is a breaking change to the canon, normally held for `/v2/`. These four follow the Net New MRR precedent of 2026-10-14: the definition already described the number, the formula was the error and holding the error until `/v2/` would keep four published formulas wrong against their own pages.

**Alternatives considered:**
- Rewrite the prose to match the formulas: keeps every computed number still, but the resulting definitions describe numbers nobody reports (a turnover rate with an all-time numerator, a deal size that averages lost deals).
- Hold the corrections for `/v2/`: no implementation moves, and the error stays published.

**Consequences:**
- A company that computed one of the four from the old formula sees its number move. Ids, slugs and URLs are unchanged, so nothing redirects.
- Average Services Deal Size is staged in the Ossie export, since its filter is bound to the period.
- 90-Day Turnover still misses a hire who leaves within 90 days but after period end; reading each hire cohort 90 days later is a staging change and sits in the `TODO.md` backlog.
- Commit Accuracy, the fifth, needs a design choice (the commit as it stood at period start) and waits in the `TODO.md` backlog with its options.
- `test/formula-fixes.test.ts` holds a regression test per metric.

---

## [2026-11-10] The dbt target keys a composite-key table by a surrogate; scheduled re-checks run in the company's own scheduler
**Decision:** Two choices the owner approved on 2026-11-10. (1) `compile_target` `target: dbt` gives every table with a composite key (a staged breakdown and every GASP snapshot dataset, which is keyed by entity and snapshot date) a `gasp_surrogate_key` column in its dbt model: the key columns cast to text in the dialect and joined with `'_'` (`customer_id || '_' || snapshot_date`). A foreign entity onto such a table builds the same value from its own join columns, so the joins GASP declares survive as MetricFlow entities. The surrogate was chosen over filtering each snapshot to one date per query, the other option the compile-targets spike named. (2) A re-check after a schema change runs in the company's own scheduler. `generate_checks` with `output: bundle` writes the readiness checks and a schema snapshot query over the mapped tables (`information_schema.columns`, per dataset on BigQuery). `readiness_report` takes the snapshot rows as `schema` and the previous run's as `previous_schema`: a mapped pair whose table or column is gone is a level 2 blocker naming the metrics that lose full coverage (Core first); the columns added, dropped and retyped on the mapped tables are listed with the pairs that read them. The Workspace stores a snapshot as a fifth document kind, `schema`. Keeping each run, comparing the last two and alerting are left to Workspace step 3.

**Context:** MetricFlow keys an entity on one column, and the upstream dbt converter stops at GASP's first snapshot dataset because of its composite key (`docs/compile-targets-spike.md`); the 2026-11-07 compile-targets record left dbt waiting on this choice. GASP never connects to a warehouse, so a re-check is a job the company schedules, which then passes the check rows and the snapshot back. Together they answer points (1) and (2) of the skeptic's brief (`TODO.md` item 4): a mapping that breaks silently after a schema change and a dbt target.

**Consequences:**
- `src/targets/dbt.ts` writes a dbt project fragment under `models/gasp/`: a model per table, the sources, a semantic model per table with a measure per aggregate (a snapshot measure carries a `non_additive_dimension` on the snapshot date) and the metrics as simple, ratio or derived. `test/targets.test.ts` checks every surrogate distinct per key on PGlite and every direct metric rebuilt from the YAML against its canonical value.
- `src/schema-drift.ts` compares by name, case-insensitively, a bare table name matching a qualified one when it is unique; the Workspace's kinds constraint is replaced on each migration. `test/schema-drift.test.ts` runs the snapshot query on the fixture in PGlite.
- Both are in CHANGELOG Unreleased.

---

## [2026-11-09] Certification attests a company's metrics as declared
**Decision:** GASP certification attests that a company's own definitions are written down, mapped and tested, and that every difference from the GASP Standard is named and explained (the drift report). It never grades a company pass or fail against GASP's values. The directory listing calls GASP "the open standard for SaaS metrics" rather than "the open semantic layer".

**Context:** A CFO-voice skeptic's brief (`TODO.md` item 4) put the buyer's sharpest fear as a published "right" number becoming a conformance stick that acquirers and auditors use against them. Certifying conformance would sell that fear; certifying declared definitions sells the opposite, a number the company can defend. The semantic-layer wording invited "I already run dbt or Cube"; GASP compiles into those layers, so the listing names what it is.

---

## [2026-11-09] koinedata.com becomes the primary domain; gaspwiki.com redirects
**Superseded 2026-11-14** (record at the top) for the site, the URLs the tools emit and the publisher credit: the standard is back on gaspwiki.com and koinedata.com is the commercial site. "Identifiers stay" below still holds.

**Decision:** The site, the canonical URLs the MCP tools emit and the hosted MCP endpoint move to koinedata.com, the corporate home of Koine Data, the team that publishes and uses GASP. The GASP Standard keeps its name, its npm package and its registry name; Koine Data is named as the publisher (JSON-LD Organization, footer). gaspwiki.com and www.gaspwiki.com answer with a 301 to the same path on koinedata.com, except `/schemas/*`, which keeps serving so a validator fetching a schema by its id never meets a redirect. The hosted MCP server answers on both `mcp.koinedata.com` and `mcp.gaspwiki.com`, with koinedata the advertised URL and the Workspace's OAuth resource default. `aicf.gaspwiki.com` and the email addresses (`hello@`, `noreply@`) stay on gaspwiki.com until they move on their own.

**Identifiers stay:** the two schema `$id`s (`https://gaspwiki.com/schemas/gasp-adapter-v1.json`, `.../gasp-ossie-extension-v1.json`) and `GASP_ONTOLOGY_IRI` are identifiers, not locations, as JSON Schema treats `$id`; every adapter and exported Ossie document names them, so changing them is a breaking change under `GOVERNANCE.md`. They move only with a v2 schema. Texts already posted upstream and the history documents keep their gaspwiki.com links, which the redirect resolves.

**Context:** The owner bought koinedata.com on 2026-11-09 as the company's face. `GOVERNANCE.md` calls the `/v1/` URLs stable identifiers, so the move keeps every path and relies on a permanent, path-preserving redirect.

---

## [2026-11-08] Consumption and prepaid credits: a sixth CEL class, with the balance ledger as the industry keeps it
**Decision:** The CEL gains a sixth event class, `Credit_Event`, on a `credit_event` dataset: an append-only ledger of typed movements on a customer's prepaid balance and its consumption. `credit_event_type` is `purchase` (a prepaid commitment or block of credits paid for, a rollover grant included), `consumption`, `expiry` (unused balance forfeited at its date) or `adjustment` (promotional grants, refunds, reversals, corrections); `credit_amount` is signed like `mrr_change`; `consumption_basis` on consumption rows is `committed` (drawn from a prepaid balance), `overage` (above an exhausted or per-period commitment) or `on_demand` (no commitment); `credit_balance_before` and `credit_balance_after` are optional and give the ledger its identity check where they are mapped; `expires_on` sits on purchases. Rollover needs no event: the balance has no expiry row and the new term's grant carries the new date. Seven Finance metrics read the ledger: Consumption Revenue (direct, by basis and segment), Usage Run-Rate (the trailing three months of on-demand consumption times four), Prepaid Credit Balance (cumulative purchases and granting adjustments less committed consumption, expiries and reducing adjustments), ARR Including Usage Run-Rate (ARR plus the run-rate), Credit Breakage (expiries in the period), Consumption Revenue Growth Rate and Consumption Net Revenue Retention (the cohort's consumption revenue over a twelve-month period divided by the same cohort's in the twelve months before). MRR, ARR, NRR and GRR are unchanged; the ARR page names its industry equivalents (Committed ARR, CARR, Baseline ARR, CMRR). Pure consumption pricing comes into scope: `overview.md` and `cel.md` say consumption with or without a commitment is covered, with MRR and ARR still excluding uncommitted usage. Two derivation rules join `cel.md`: the usage realisation pair can be derived from the credit ledger's overage consumption by calendar month when a mapping covers `credit_event` and not `usage_record` (both covered, `usage_record` wins and nothing is derived twice), and the overage above a ratable commitment in `usage_record` derives into consumption events with basis `overage`. `generate_checks` gains `credit_balance_identity`. Specification and sources: `docs/usage-based-proposal.md`.

**Context:** The 2026-11-04 derivations covered one of the three ways the market sells consumption, the ratable commitment with overage, and `overview.md` put pure consumption out of scope. The research of 2026-11-08 (ASC 606 and IFRS 15, the latest 10-K of Snowflake, Datadog, MongoDB, Confluent and Twilio, the benchmark publishers, nine billing systems' API references) found five things the industry treats as standard (committed ARR, which GASP's ARR already is; an annualised usage run-rate with no agreed window; consumption revenue recognised as used; prepaid credits with a balance drawn down, expiring or rolling over; a dollar-based NRR that includes usage) and that every billing system keeps a typed, append-only movement table separate from the balance, which is what a CEL event class is. The owner asked for the industry's own representation before settling the shape and took the recommendation on that evidence.

**Alternatives considered:**
- Revenue_Event rows with a `consumption` tag: consumption is recognised revenue, not an MRR movement; every drawdown customer's MRR would carry the commitment and its consumption twice and the temporary-pair rule would wobble monthly.
- A `credit_ledger` fact dataset outside the CEL: smaller, but four revenue metrics would read a ledger the CEL does not govern, against the CEL's own claim that a commercial event outside it does not exist for metrics, and the dataset would miss the identity check, the ATL and a governed derivation.
- Required running balances on every row: Orb, Zuora, Chargebee, Maxio and Stripe's customer balance carry them, Stripe billing credits, Metronome and Lago carry the signed amount alone, so the pair is optional.
- A second NRR as a form: the grammar's forms are O and M, so the consumption-revenue basis is its own metric, named so a company reporting it does not call it NRR. The recommendation was to leave it out as the ARR-against-revenue divergence Ordway documents; the owner chose to include it, named.
- Usage Run-Rate over all consumption: committed consumption is in ARR through the commitment and overage through the usage realisation pair, so the run-rate reads on-demand consumption alone and ARR Including Usage Run-Rate counts nothing twice. Window: three months (MongoDB's 90 days, Confluent's three months) over one month (Datadog, noisier) and six (Metronome, slower).
- Credit burn rate, overage share, committed vs consumed, days to value: no source defines them as metrics; left out under the 2026-10-14 bar. Breakage is codified in both accounting standards and reported by no public filer; included at the owner's call with that note.

**Consequences:**
- 313 metrics, 280 fields, 54 datasets, 301 formula entries, 104 graph nodes and 210 edges. The export gains a dataset and seven metrics with no new staged reason; the conformance set regenerates.
- The synthetic dataset carries two drawdown customers (one expiring unused credits, one rolling over with an overage month), two pay-as-you-go customers and the overage rows of the three usage customers, so the credit-ledger realisation can be checked against the usage-record one.
- The CEL's "GAAP revenue recognition events" exclusion stands: the credit ledger is the commercial fact, the journal entry stays in accounting. Breakage recognition method (proportional or remote) is the company's policy; the `expiry` event is the forfeiture.
- A mapping from Snowflake-shaped data (contract items, daily usage by balance source, daily remaining balance) would derive Credit_Events rather than map them; that derivation is written when such a mapping arrives.
- Additive: shipped in the 1.20.0 minor release (2026-11-08).
- Found on the way: the compiler shifted a period end by whole months from the end date itself, so a month taken from 28 February landed on 28 January and a three-month window ending 30 June started on 31 March; month-end dated rows, which every credit ledger has, fell out or were counted twice. Fixed in `compile.ts` (an end bound shifts as the day after it, stepped back a day) rather than by moving the fixture's dates.

---

## [2026-11-07] Compile targets are TypeScript writers over the compiled model, and Workspace sign-in is decided per tool call in the HTTP layer
**Decision:** Two architecture choices from the Workspace build. (1) The engine artefacts a buyer receives (`compile_target`: Snowflake Cortex Analyst YAML with a staged-views SQL file, a Cube data-model directory) are written in TypeScript inside `gasp-wiki-mcp/src/targets/` from the compiled model, with the direct-expression emitter (`ossie/metrics.ts`) given a `dialect` so filtered aggregates, date arithmetic and casts come out in the warehouse's SQL through the existing dialect table; the Ossie export itself stays OSSIE_SQL_2026. The upstream Apache Ossie converters are not the path yet: at `5325851` they expect the previous expression form, pass `FILTER (WHERE)` through untranslated and cannot represent GASP's composite snapshot keys (`docs/compile-targets-spike.md`); their outputs serve as shape fixtures and the two fixes go upstream. (2) Workspace authentication lives in `http.ts`, not in the tools: the hosted server reads each POST body before the MCP transport, and a `tools/call` naming a protected tool without a valid AuthKit token is answered with the 401 and `WWW-Authenticate` challenge the MCP authorization spec defines, so the client is sent through sign-in only when it needs to be; a verified token rides to the tool as `extra.authInfo`. The store is written over a `SqlRunner` so it runs on `pg` in production and PGlite in tests, and every query carries the company id.

**Context:** The decision to price as a category made a buyer's own engine filled with GASP metrics the first thing a sales call shows, so the compile targets moved to the front of the build order. The interop plan said "through the converters first"; the spike showed they lag the spec by one schema change and would hand a buyer SQL that does not run on Snowflake. For the Workspace, the directory's "required when the server asks" mode needs the server to decide per call which tools require a company; the twelve free tools must stay anonymous for the listing and the benchmark proof.

**Alternatives considered:**
- Vendoring the Python converters and calling them with `uv run`: wires quickly, but emits unrunnable SQL and ignores GASP's per-dialect staged sources; rejected until the converters catch up.
- Rewriting the export to the converters' older form: a workaround for the lag that would ship the same untranslated SQL.
- Requiring sign-in for the whole endpoint: gates the standard and the listing; rejected.
- Checking the token inside each protected tool: the tool cannot return an HTTP 401, which is what triggers the client's sign-in flow; the check has to sit where the response status is set.

**Consequences:**
- Cube's view follows joins in their declared direction only, so some cubes sit outside it and some cross-cube measures need a reverse join; recorded in the tool's notes. dbt waits on a surrogate key for snapshot datasets. *Decided and built 2026-11-10 (record above).*
- The server has 23 standard tools and, with the Workspace on, two more; `/health` reports what is served. Tool call records gain `company`, never the user.
- The two converter fixes (accept the `{sql}` form, translate OSSIE_SQL_2026 through sqlglot) are upstream contributions to make, after which the writers can retire target by target.

---

## [2026-11-07] Priced as a category, not a saving: the floor is a senior analyst, certification is per event, and the hosted pipeline tools are Workspace tools
*Superseded in part the same day by the compile-targets record above: the targets are TypeScript writers over the compiled model, not the Ossie converters.*
**Decision:** GASP Workspace is sold as the metrics layer for the AI era, not as hours saved. The floor is the fully loaded cost of one senior analyst a year, and the ladder rises by company ARR in three bands (from $50M to $250M ARR, from $250M to $1B, above $1B), per company, unlimited members, annual or multi-year. Companies under $50M ARR use the free standard and tools and grow into the first band. Certification is an event product: bought for a raise, a sale, a credit facility or an IPO-readiness review, valid twelve months, priced by the same bands, with a cheaper renewal for companies that want to stay in the register. The figures are agreed with each customer and kept in the private pricing record, out of this public record. The hosted endpoint splits the tools (22 at the time, 23 with `compile_target`): the twelve that read the standard (`lookup_metric`, `lookup_definition`, `list_metrics`, `get_formula`, `get_relationships`, `get_data_requirements`, `search`, `generate_query`, `infer_drivers`, `explain_path`, `coverage_gap`, `validate_mapping` with `validate_adapter`) stay free and anonymous; the nine that implement it (`profile_schema`, `propose_mapping`, `record_decision`, `compile_model`, `score_drift`, `derive_cel`, `generate_checks`, `plan_fixes`, `readiness_report`; `compile_target`, added the same evening, makes ten) become Workspace tools that need a signed-in company, with a thirty-day trial workspace in place of free pipeline calls. The npm package keeps all 22 tools under Apache 2.0 (the standard's content stays CC BY 4.0), so the do-it-yourself path stays whole. The split takes effect when the Workspace ships, not before. The build order puts a compile target per engine first.

**Context:** The 2026-11-07 commercial decision and the pricing homework priced the Workspace from comparables and from the buyer's return (a first ladder by band, with certification as an annual fee) and left the hosted endpoint free in full. Talking it through the same day, the owner judged the opening numbers cheap for the play being made: GASP is not a cost saving on reporting, it is what a company needs to run AI over its metrics at all, with the accuracy benchmark as the measured proof (60% and 70% from the schema, 100% with the GASP definition). A category is priced against what the buyer would otherwise assemble: a generic semantic layer tool at $50K to $120K a year plus the person who writes and defends the definitions in it. GASP removes the second part, which nobody else sells, so the price anchors on that person. The hosted pipeline tools are consulting work turned into tools; enterprises do not want the do-it-yourself version, and giving the help away was the one part of the open model that cost effort without building the standard.

**Alternatives considered:**
- The comparables ladder: clears a manager's approval line and sells fast, but prices a platform as a tool and leaves the top band below what the return supports.
- A middle ladder just under the generic semantic-layer tools: credible, but still a tool price for a hire's work, and it kept a sub-$25M band that dilutes the positioning.
- Annual certification: predictable, but worth $1K to $9K a year to a buyer in a quiet year, less than a review costs to deliver; the value arrives with the event.
- Free pipeline tools as the hook (`profile_schema` and `propose_mapping` open, the rest gated): the demo with no identity captured, the problem the Workspace exists to fix; a trial workspace gives the same demo and starts the conversation.
- Gating the whole hosted endpoint: gates the standard itself and the directory listing the benchmark rests on; the twelve read tools are the standard in tool form.
- Gating now: nothing to gate behind until the Workspace exists; switching the pipeline off early removes the demo.

**Consequences:**
- The buyer is enterprise and so is the motion: three to six month cycles, procurement, a security review, a DPA; first revenue in 2027. Five first-band customers fund one maintainer.
- The product has to clear an enterprise bar before the first renewal: SOC 2 Type 1 (a compliance platform plus an auditor, about $15K to $25K and three months), a status page and an uptime commitment in the contract, a DPA and a filled security questionnaire ready. None of it is code.
- Build order (`docs/workspace-plan.md`): a compile target per engine through the Ossie converters (Snowflake semantic views, dbt MetricFlow, Cube) first, since a first-band buyer expects to see their own engine filled with GASP metrics in the first call; then identity and storage with the tool split and the trial workspace; save, load and the `workspace` argument; history and the report page; Stripe invoicing (no card checkout at these figures); certification.
- The design partners carry the first year: three companies at 50% off year one with a three-year price lock, plus one investor-side slot, a fund or lender that names GASP readiness in its diligence checklist.
- The 2026-11-07 commercial decision stands except for the sentence that kept the 22 hosted tools free in full, which this record replaces. `mirror/GOVERNANCE.md` states the split: the standard and the exports free under CC BY 4.0 and the package under Apache 2.0; the hosted implementation tools, the Workspace and certification paid. The `/v1/tools` page, `llms.txt` and the directory listing ("required when the server asks") change in the release that ships the Workspace.
- The finance door is the certification pitch into an account that already runs the layer, not the lead.

---

## [2026-11-07] GASP Workspace and certification: the commercial model on top of the open standard
*Superseded in part the same day by the record above: the pricing, the certification cadence and the sentence keeping all 22 hosted tools free. The rest stands.*

**Decision:** The standard, its exports and the 22 MCP tools stay free, open and unauthenticated, including the hosted endpoint listed in the Claude connectors directory. Revenue comes from two things built on top: **GASP Workspace**, a hosted per-company store of the mapping, the model, the decisions, the check results and the readiness snapshots over time, used through the same MCP server (the existing tools gain a `workspace` argument, a few authenticated tools save, load and compare) with one shareable read-only readiness report page; and **GASP certification**, an annual reviewed and dated readiness report at level 3 or 4 with a badge and a public register entry, generated from the workspace and signed by the maintainer. Sold per company on annual and multi-year terms, not per seat and not monthly. Sign-in through WorkOS AuthKit in the directory's "required when the server asks" mode, so the anonymous tools stay anonymous. Workspace data may feed anonymised cross-company benchmarks, stated in the terms from the first customer.

**Context:** The hosted server went live on 2026-11-07 (`mcp.gaspwiki.com`, DigitalOcean App Platform) and the directory listing the same day. The owner asked whether to charge for hosting and how to see who uses it. Hosting the read tools costs almost nothing, auth stops no flood and would have forced OAuth before listing, and the only identity worth having arrives when a user has a reason to sign in. The backlog already held "design partners after launch".

**Alternatives considered:**
- Charging for the hosted endpoint: gates discovery, which is the asset; anyone can run the same server free from npm.
- Implementation engagements as the business: fastest cash, least scalable, consumes the solo maintainer's hours; kept as an option that feeds workspace customers, not the model.
- Vendor conformance program and benchmarks first: both need customers or data that only exist after the workspace; sequenced after it.
- Per-seat or monthly pricing: the buyer is a finance or data team at a company that wants one procurement a year or less; per-company annual and multi-year terms match that and the certification's yearly cadence.
- Auth0 or a self-built OAuth server: Auth0 works; WorkOS documents the MCP flow directly and its free tier covers the first year; a self-built authorization server is weeks of security-sensitive work with no product value.

**Rationale:** The workspace is the least ongoing effort to scale, since Claude is the interface and the tools already do the computing; the certificate is its natural companion, sold on the data the workspace already holds, with the maintainer's effort per certificate a review rather than an audit. Annual and multi-year terms suit enterprise procurement and the certification's renewal.

**Consequences:** Build order in `docs/workspace-plan.md`: identity and Postgres with the optional-auth flow in the directory, save and load and the `workspace` argument, readiness history and the shareable page, Stripe, then the certification report and register. The governance doc states the split plainly: canon and tools open under Apache 2.0, hosted state and certification paid. Pricing follows the 2026-11-07 homework (`docs/workspace-pricing.md`). The directory listing's authentication setting changes from "none" to "required when the server asks" when the first authenticated tool ships, a listing edit that goes through review. Benchmarks consent is a clause in the terms before the first paying customer, not an afterthought.

---

## [2026-11-04] Ossie `custom_extensions.data`: read both forms, write the form the targeted version defines, and back the object form upstream
**Decision:** GASP's Ossie readers (`parseJson` in `ossie/types.ts`, `check.ts`, `company.ts`, `demo.ts`) accept `custom_extensions[].data` as a JSON string or as an object; the writers emit the form the `OSSIE_VERSION` pin defines (a string today). On dev@ GASP gave a producer's +1 (non-binding) to apache/ossie #522, which makes `data` an object, and took up Christian Eubank's documentation split (fictional vendors in the core spec, real vendors registering their extension in a vendors/ folder), where GASP would register `standard/gasp-ossie-extension-v1.json`.

**Context:** GASP writes 571 payloads into one semantic model and publishes a schema for the decoded string because no document validator can reach inside it without code (#697 adds a decode hook for that reason). The object form lets a plain schema validator check a payload. Christian's objection, that addressable keys invite vendors to park semantics outside the portable core, is answered not by argument but by the discipline GASP's schema already states: each key is a gap in the specification and leaves when core fills it. Five delegated reviews (two for, two against, one neutral) cut the reply from a rebuttal to a data point before it was posted (`docs/ossie-dev-reply-custom-extensions.md`).

**Consequences:** A half-day item in the backlog (readers accept both forms, with a round-trip acceptance test) whichever way the vote goes. If #522 lands before the validator re-pin, the re-pin regenerates every export in the object form and the schema's description changes from "the string parsed as JSON" to "the object". No GASP key moves on this decision; the dialect sources leave the payload only when `Dataset.source` gains a dialect slot upstream.

---

## [2026-11-04] Invoice and usage derivations: an invoice is a service period, and realised usage is a temporary expansion with its reversal
**Decision:** The standard owns two more derivation rules beside the subscription ledger's (`standard/cel.md`). An invoice ledger is read as a subscription ledger with one row per service period: the `invoice` dataset gains `subscription_id`, `service_period_start`, `service_period_end` and `recurring_amount`, an invoice's MRR is the recurring amount over the whole months its period covers (the fraction of a month under a fortnight), a subscription's MRR on a date is the sum over the invoices covering it, its ledger dates are the starts of its periods and the day after each end up to the horizon (the latest period start on the ledger), and rules 2 to 7 of the subscription derivation then apply. Usage realisation reads a new `usage_record` fact dataset (`subscription_id`, `customer_id`, `period_start`, `period_end`, `committed_amount`, `usage_amount`, `currency`): a period whose usage exceeds its commitment adds an `expansion` dated the period's end for the overage as MRR, tagged `usage_realisation`, `change_nature` `temporary`, and a `contraction` the next day tagged `scheduled_reversal`; the pairs are chained with the ledger's steps in one query, typed as expansion and contraction whatever the customer's other MRR on the day. `derive_cel` takes `source: subscription | invoice` and reads the usage records whenever the mapping covers them.

**Context:** The CEL promised a `usage_realisation` event (ATL, overview) but no dataset carried a commitment or a usage amount, and the invoice dataset said nothing about which months an invoice paid for, so neither source could feed the derivation. Billing systems that keep invoices but no subscription history are common, and metered prices are the norm in usage pricing. The owner agreed the standard changes on 2026-11-04 rather than company-side views, which would have left the CEL's usage promise unbacked.

**Alternatives considered:**
- Company-side views that fill the `subscription` dataset from invoices and usage: keeps the standard still, but every company would restate the same rule and the CEL's `usage_realisation` tag would have no governed source.
- A permanent expansion per overage, netted against the previous period: simpler events, but a repeating overage would ratchet MRR with no reversal, and the change-nature rule says a temporary event pairs with its reversal. The pair is what the CEL's own example shows.
- Reading the customer's MRR for the usage events from an already derived `revenue_event` table: cross-dataset and order-dependent; chaining the pairs inside the one query keeps `prior_mrr + mrr_change = new_mrr` without a second pass.
- A fractional month for every invoice (days over 30.4375): exact for proration but a monthly plan would wobble by up to 9% from month to month and throw spurious movements; whole months for a fortnight or more, with proration documented as approximate.
- An invoice ledger with no horizon: a subscription whose last invoice is still current would churn the day after its period on every run; the horizon defers that churn to the run that shows the next invoice missing.

**Consequences:** 274 fields across 53 datasets; the derived exports, the fixture adapter, the conformance data and the Cypher export regenerated. The synthetic invoices carry service periods and three customers carry usage records, derived in the tests but not written into the fixture's `revenue_event` table, whose pinned values stay. The invoice derivation carries no segment and is approximate on prorated invoices; a subscription ledger remains the better source where one exists, and the tool says so. A usage reversal dated after the ledger's last day is written with its realisation, since both are known on the period's end. The Stripe example reads its usage records from the metered invoice lines and its invoices at subscription grain, and shows the three things an invoice ledger cannot say. The profiler treats `period_start` beside `period_end` as a per-period row, so a usage table asks about its key alone.

---

## [2026-11-04] Vendor worked examples: a billing system reaches level 4, a CRM stops at level 2, and each sits on a different warehouse
**Decision:** Two worked examples live beside Acme in `gasp-wiki-mcp/test/fixture/`, written from public API documentation: Stripe landed in Redshift and Salesforce landed in BigQuery. Each is a DDL, a GASP adapter and a README that names its source documentation and every choice the mapping makes; neither name enters `standard/` or `src/`. The Stripe example carries a sample ledger and the expected revenue events and is taken to readiness level 4 in the test suite; the Salesforce example is compiled, not run, and stops at level 2.

**Context:** The 2026-11-03 decision made vendors examples rather than standard content and left the examples to write. The interop spec's phase 3 exit criterion is a drift report on a public vendor example, and its risk table says to exercise the derivation rules on vendor data before design partners do. Acme and the synthetic dataset both sit on Snowflake or Postgres, so Redshift and BigQuery were rows in the dialect table no fixture compiled end to end.

**Choices inside the examples:**
- **Item grain for Stripe.** A Stripe subscription holds one item per price with its own quantity, so the item is the GASP subscription; MRR is `unit_amount * quantity / 100` normalised from the price's interval. `trialing` and `incomplete` map to no GASP status and contribute no MRR, so a converting trial is a `new` event on the day it becomes active. `past_due` and `unpaid` stay active.
- **The snapshot is the company's.** Stripe holds current state, so the nightly job that gives it a history (`snapshot.sql`) is the company's code and carries its choices (the segment from customer metadata, the customer status from the subscriptions); the mapping reads the snapshot. The ledger starts with the business, so `derive_cel` runs with `first_snapshot: steps`.
- **The ATL tag is filled from the item history.** `classify.sql` reads the item on the event's day and the day before: a quantity change is `same_product`, a new price in the same product `pricing_adjustment`, a new product `new_module`. One reading of the ATL table, stated as such.
- **Salesforce stops at level 2 on purpose.** A CRM maps no revenue event, so the honest example ends where the billing system has to join it; the readiness report names that. Contract is in the DDL and not in the mapping because the GASP contract event needs ACV and TCV, which Salesforce's Contract lacks.
- **Redshift and BigQuery.** Redshift reads as the postgres dialect, so PGlite runs the Stripe SQL and the example can be executed; BigQuery cannot run on the suite's engine, so the Salesforce example is asserted by compilation, which is all a level 2 example needs.

**Alternatives considered:**
- **Ossie documents instead of a v1 adapter.** Rejected for the fixtures: the adapter is converted on load and the tests exercise the same path, and the adapter's `notes` per mapping are where the choices are explained.
- **Both examples on Snowflake, like Acme.** Rejected: the dialect coverage is the point of a second and third example, and nothing in the examples depends on the warehouse beyond the dialect.
- **Stripe's `subscription_item_change_events` table as the ledger.** Not used: its columns are documented less fully than the core objects, and a snapshot of the core objects is the shape every pipeline can build.

**Consequences:**
- Tiered and metered Stripe prices are out of scope until the usage derivation exists; the README says so.
- The Stripe example's five customers do not move every day, so the test widens the revenue event freshness window to a week.
- `test/vendor-fixtures.test.ts` holds 11 tests; the suite has 581.

---

## [2026-11-03] The readiness levels are read from the documents, the bridges are scored in the drift report and the value ranges are checks per period
**Decision:** `readiness_report` operationalises the interop plan's levels from the documents the pipeline already writes, with nothing run against a warehouse. L1 Profiled is a semantic model with datasets (profiled, the company's own, or synthesised from an adapter). L2 Mapped is at least one metric fully covered with no profiler question and no proposer candidate open, the line `record_decision` already draws. L3 Clean core is the CEL revenue events mapped, the check rows pasted back and every Core metric the mapping covers passing every check that protects it; a covered Core metric no runnable check protects is clean once results exist. L4 LLM-ready is the compiled `gasp_` metrics present in the model the company passes and none of its own metrics differing from its canonical counterpart on the synthetic dataset. Levels are cumulative, every blocker names the tool that clears it and the Next line is the first blocker of the lowest blocked level. The second round of checks lands in two places: the ontology's hard `min` and `max` rules become `range:<formulaId>` checks in `generate_checks`, the compiled template evaluated once per row of the period spine and the periods out of range counted, kept only for fully covered metrics; the O/M bridges are scored in `score_drift`, where a company's own O and M numbers arrive, as the gap between the two forms on the company's numbers beside the canonical gap, named by the diagnostic the Core metrics give it. A metric name or synonym ending in -O or -M matches that declared form. The GASP extension schema is published at `standard/gasp-ossie-extension-v1.json`, strict, and `checkExport` validates every GASP payload against it.

**Context:** The spec's L4 row listed `readiness_report` as the one tool still missing and phase 3's exit criterion was "synthetic data reaches L4", which nothing could say. The bridges and the value ranges were left out of the first round of checks on 2026-11-03 because a bridge reconciles by construction when both forms come from the GASP formulas and a range needs computed values per period, not rows. The extension schema had been "planned, not yet published" since October while five tools wrote into the extension.

**Alternatives considered:**
- **Grading L3 on every Core metric being covered.** Rejected: a company that covers twelve Core metrics cleanly is at a clean core for those twelve; coverage gaps are reported, not held against the level. Full Core coverage is what `plan_fixes` works towards.
- **Letting a differing company metric pass L4.** Rejected: an agent reading the published model would find two numbers for one name, which is the drift the standard exists to remove; the company renames, passes `matches` or records the difference as a decision.
- **Range checks on a calendar derived from the data.** Rejected: date truncation differs per dialect and the company already provides a period spine for `compile_model`; the checks read the same table.
- **Bridges as warehouse SQL in `generate_checks`.** Rejected: computed from the GASP formulas on both sides, the bridge holds by construction and the check would never fail; on the company's own numbers it belongs beside the per-form drift scores.
- **A permissive extension schema.** Rejected: the spec's success metric counts extension keys retired by upstream merges, which only a strict schema can show.

**Consequences:**
- The MCP server has 22 tools. `generate_checks` and `plan_fixes` take `period_spine`; `readiness_report` takes the options of both plus `matches`.
- Gross Margin's `min 0` rule carries a note that a negative margin is possible; the check follows the rule as the ontology states it. Reconsider the rule if a company's margin is legitimately negative.
- A junk key in a decision passed to `record_decision` is stored in the record and now reported by `checkExport` as a problem.
- Phase 3 is closed on the repo side; what remains is upstream (the examples PR, the 0.3.0 re-pin) and the vendor fixtures.

---

## [2026-11-03] Readiness checks are SQL the company runs, and the fix plan ranks by metrics unlocked with effort as a tiebreak
**Decision:** The Check step (`generate_checks`) compiles the rules the standard already states into one SQL statement over the datasets a mapping covers, one row per check with its violation count, and the company runs it and pastes the rows back for pass or fail per check and per metric. The first round holds seven kinds of check: CEL row identity, MRR continuity, unique event ids, the three ATL tags, customer identity both ways and freshness per dataset with a 2-day default window. The O/M bridges and the ontology's value-range rules are left out. The Plan step (`plan_fixes`) ranks every unmapped field and every failing check by the Core metrics it unlocks, then all metrics unlocked, then the metrics it helps; an effort class (small for a mapping, medium for a tag backfill or a pipeline fix, large for cross-system identity work) is shown and breaks ties, never multiplied into the order. A fix unlocks a metric when it is the last thing between that metric and covered-and-passing.

**Context:** The interop spec's L3 rows promised tests compiled from GASP's rules with pass or fail per metric and a fix list weighted by effort. GASP has no warehouse access by design (profiling reads schemas and statistics the company gathers), so the checks have to travel as SQL and the results come back as rows, the flow `profile_schema` already uses. The first consumer is `derive_cel`: the events it writes have no expansion classification, and the ATL check has to say so.

**Alternatives considered:**
- **Bridges as checks now.** Rejected: a bridge reconciles by construction when both forms come from the GASP formulas, so it only informs when a company computes its own O and M numbers, which is where `score_drift` already compares them. Queued as a second round.
- **Value-range rules now.** Rejected for this step: they need computed metric values per period, not rows, and belong beside the bridges.
- **An effort-weighted score.** Rejected: a product of metrics and effort is hard to explain in a report. Showing the class and breaking ties with it keeps the order readable.
- **Identity reconciliation across two source systems.** Rejected as a separate check: once billing and CRM are both mapped to GASP datasets, revenue events against the customer snapshot is that check.

**Consequences:**
- A check protects the metrics whose compiled formula, or O or M form, reads the field or dataset it covers, so the expansion tag protects ARR-O and NRR-O and a row-identity failure puts every revenue metric in doubt.
- The check found the test fixture breaking ATL rule 2: contraction and reactivation revenue events and downgrade amendments carried no classification. Fixing it makes NRR-M on the fixture count the June reactivation, which its formula always intended; the conformance set and demo data moved with it.
- `validate_adapter`'s "highest-value fields to map next" list stays but `plan_fixes` is the ranked view.

---

## [2026-11-03] The CEL build step: GASP owns the derivation rule, vendors are examples
**Decision:** The standard defines how to derive `Revenue_Event` rows from a subscription ledger (the GASP `subscription` dataset as snapshots or a version history), as a section of `cel.md` with reference SQL that the test suite executes. The MCP package compiles that SQL over a company's mapping in its dialect. Billing and CRM vendors appear only as fixtures and worked examples beside Acme, written from public documentation. No vendor name enters the standard or the code, and GASP does not ship a dbt project. Three choices inside the rule: `prior_mrr` and `new_mrr` are the customer's MRR, chained through the customer's steps so the row identity holds and one date's rows add up; the ledger's first snapshot date is an opening balance and produces no event; `expansion_classification` is left empty rather than defaulted to `same_product`.

**Context:** The interop spec's L3 row promised "source templates (Stripe, Chargebee, Salesforce, HubSpot first) generate dbt models". The owner asked whether naming vendors made GASP too opinionated. CEL design principle 5 already says the ledger is source-system agnostic, and the ontology names vendors only in `provenance` notes. The real gap was underneath: the CEL said what a Revenue_Event is but not how to get one from the subscription records billing systems actually hold, and that rule is the same for every system. The pipeline tools shipped the same week (profile, propose, decide) already handle any schema, so a vendor template is a pre-answered mapping, not a new kind of thing.

**Alternatives considered:**
- **Vendor templates as the deliverable.** Rejected: a bottomless list carrying other people's schema churn, for one maintainer, and the wrong layer for the opinion.
- **Subscription-level `prior_mrr` and `new_mrr`.** Rejected: the CEL examples (cross-module expansion, reactivation) carry the customer's MRR, and `churn` and `reactivation` are customer states; a second subscription is an expansion of the customer, not a `new`.
- **Default `expansion_classification` to `same_product`.** Rejected: the Operating forms of ARR and NRR read the tag, so a default would make a derived NRR-O look complete while being a guess. Empty is honest and the ATL readiness check names it.
- **Treat the ledger's first rows as `new` events.** Rejected: a ledger that starts mid-life would report every existing customer as acquired on day one. The opening balance seeds the running MRR and the churn of such a customer still derives correctly (c21 in the fixture).

**Consequences:**
- Cadence is grain: month-end snapshots net the movements inside a month into one event dated the month end, and a churn and reactivation inside one interval vanish. The MRR movement metrics by month are unaffected; finer-grained counts are. Stated in the standard.
- A `renewal` is not derived from the ledger (no MRR change) and comes from `Contract_Event` or the renewal fields.
- The derivation is a `QueryTemplate` with the compiler's placeholders, so `fillTemplate` compiles it over an adapter or Ossie mapping; the `derive_cel` tool is the wrapper, shipped the same day. The dialect table gained `toText` for the event id and the typed empty tag.
- Invoice and usage derivations follow the same shape later. Vendor fixtures (Stripe, Salesforce) come next as worked examples.
- Reviewed the same day: a customer with several subscriptions changing on one date is typed from the customer's MRR at the start and end of that date, with increases chained before decreases, so a plan swap onto a new subscription id is an expansion and a contraction and never a churn and a reactivation. A ledger that starts with the business has no opening balances (`first_snapshot: steps`). The ATL gained rule 8 (`contraction` and `churn` are `retention`), which the fixture and NRR already assumed.

---

## [2026-11-03] Expressions are written as `sql`, the portable field, and never as a one-entry `dialects` list
**Decision:** Every field and metric expression GASP writes, in the reference export and in every tool that writes into a company's model (the adapter converter, `compile_model`, `score_drift`, `profile_schema`, `propose_mapping`, `record_decision`), is `expression: { sql: "<OSSIE_SQL_2026>" }` with no `dialects` entry. Readers accept both forms and treat `sql` as authoritative when both are present, as the upstream validator does.

**Context:** The Ossie schema gained a top-level `sql` field for the portable form and declared it authoritative over an `OSSIE_SQL_2026` entry in `dialects`; on 2026-11-03 upstream rewrote its canonical examples and the spec's expression section to use it (apache/ossie#640). GASP had been writing the one-entry list because the spike predated the field. The GASP example is headed for `examples/`, where it sits beside the rewritten flights example, and a reader comparing them should see one shape.

**Alternatives considered:**
- **Write both `sql` and a matching `OSSIE_SQL_2026` dialect entry.** Rejected: the validator treats the entry as dead text and warns when it differs, and it doubles the model for no consumer.
- **Keep `dialects` and wait for upstream to deprecate it.** Rejected: the schema already says which is authoritative, and the position taken on dev@ is that GASP emits the portable form wherever the language can state it. The vendor dialects stay where they were, in the staged sources, and a company model may still put vendor forms under `dialects` beside `sql`.

**Consequences:**
- The semantic model export is about 2,800 lines shorter with no change to any expression text, expected value or coverage count.
- `OssieExpression` has both fields optional with at least one present; `portable()`, `expressionText()` and `portableEntries()` in `types.ts` are the only places that know the shape. The Acme company metrics fixture stays in `dialects` form so the suite proves both forms read alike.
- The prepared `examples-gasp-saas` branch carries the regenerated example and is merged up to upstream `f505f0a`.

---

## [2026-11-03] The readiness pipeline tools: what the owner decided
**Decision:** Three tools take a company from a pasted warehouse schema to a decided GASP mapping, readiness levels 1 and 2 of `docs/ossie-interop-spec.md`. `profile_schema` infers the key, time field and kind per table with evidence and a confidence, and leaves a question wherever the names cannot settle it rather than guessing; statistics are optional and recommended. `propose_mapping` scores tables on four signals (column coverage, the profiled kind, key and time field, the name) and columns on the name, the structural role, a proposer-side synonym list, word order and near names, proposes two transforms when the name or the values show them (cents to units, an enum recode), and puts only high-confidence pairs in the mapping with medium ones as candidates. `record_decision` names each decision by content (the dataset, column, GASP id, metric or topic) rather than a generated id, applies what GASP has a slot for and records every decision in the mapping's GASP extension; the profiler and the proposer carry their full question and candidate lists in the extensions so the step reads the documents alone; level 2 is reached when no question and no candidate is open.

**Context:** The spec's Decide step calls for decisions with owners stored in the mapping. Generated ids would have to survive a re-profile and be copied by hand; content addressing survives both. Counting questions and candidates in the extensions, as the first versions did, left the open list in the reports only, so a company could not come back to its mapping a week later.

**Alternatives considered:** a synonym table in the ontology (rejected for now: the proposer's list is a matching aid, not standard content); applying medium-confidence pairs with a flag (rejected: a wrong pair validates and computes wrong numbers, so a person decides); recording decisions in the model (rejected: the mapping is the document that names the GASP side).

**Consequences:** The extension schema planned at `https://gaspwiki.com/schemas/gasp-ossie-extension-v1.json` has to describe `profile.questions[]`, `proposed.candidates[]`, `proposed.unmatched[]`, `metricOwners[]` and `decisions[]`. A key or time field decided after a proposal changes what the proposer would pair; the report says so and the decisions re-apply idempotently after a second proposal.

---

## [2026-11-03] A sum over no matching rows is zero
**Decision:** `sum()` in the GASP formula grammar compiles to `COALESCE(SUM(...), 0)` in the SQL templates and to `COALESCE(SUM(x) FILTER (WHERE w), 0)` in the direct Ossie expressions. `count` and `count_distinct` were already 0 over no rows; `avg`, `min`, `max`, `median` and `percentile` stay NULL, as does a ratio over a zero denominator (`NULLIF`). The staged sources inherit it from the compiler; the `SUM(staged.value)` wrapper that reads a staged row stays bare, so a staged metric that is NULL for a period stays NULL.

**Context:** The drift scorer, run on the synthetic dataset by month, found monthly NRR NULL in five of six months. A filtered sum over no matching rows is NULL in SQL, so any metric that adds movement types (Net New MRR, NRR, GRR) had no value in a period where one type had no event. The six-month period the tests, the conformance set and the demo use holds every movement, which is why it went unnoticed. A metric defined as a sum of movements means "nothing happened" as 0, not as unknown; a waterfall with a NULL step does not net.

**Alternatives considered:**
- **Leave it and document it.** Rejected: an adopter running the templates monthly would get no NRR in a quiet month, and the number a reader expects there is a defined one.
- **COALESCE in the SQL templates only, leaving the Ossie expressions as the language writes them.** Rejected: the two would then disagree on the same data, and the drift scorer compares them.
- **Guard every aggregate.** Rejected: an average over nothing is unknown, not 0, and a percentile has no value to give.

**Consequences:**
- Compiled SQL, the Ossie export, the conformance set and the example demo change shape; no expected value changes.
- No GASP direct expression is a bare `SUM` any more, so the portability profile's M0 count is 0 and the wrapper is counted as the `null guard` construct (85 direct entries). A converter graded on the published rungs must carry a scalar over an aggregate to round-trip a GASP sum.
- A company metric written as a bare sum is NULL where GASP is 0 in a quiet period; `score_drift` names that as its first cause rather than reading a formula difference into it.

---

## [2026-10-17] The Ossie export emits the portable form wherever the language can state it, and vendor dialects only for staged execution SQL
**Decision:** Every metric the Ossie export can state in one expression is emitted as `OSSIE_SQL_2026` alone, with no vendor-dialect copy beside it. Vendor dialects (Postgres, Snowflake, BigQuery, Databricks) appear in exactly one place, the compiled source of a staged dataset, because that source is a query that must run on a warehouse. This is how the exporter already behaved; it is now a stated commitment, made publicly on the Ossie dev list in reply to Chris Eubank on 2026-10-17 and restated in the PR #598 description.

**Context:** Three dialect registrations arrived upstream in one week (ClickHouse, Postgres and Redshift, Trino). A Databricks committer asked on each whether vendor dialects are about expressivity or execution, and whether exporters should be required to emit the portable form alongside vendor SQL to avoid an N by N translation problem. GASP was the only one of the three with a working exporter to answer from.

**Alternatives considered:**
- **Emit every metric in all four dialects as well as the portable form.** Rejected: it would quadruple the model for no consumer benefit, and it is the pattern the committer was arguing against.
- **Emit staged sources in Postgres only and let consumers translate.** Rejected: the staged source is execution, a consumer cannot run Postgres SQL on BigQuery, and the compiler already produces the other three from one grammar.

**Consequences:**
- Adding a vendor dialect to a direct metric is now a reversal of a public position, not a convenience.
- Upstream #617 (merged 2026-10-26) removed the Dialect enum; a dialect is any string, registered in `extensions/dialects.md`, the validator's `SQLGLOT_DIALECTS` and the Python `OssieDialect`. GASP's PR follows that shape. When it merges, `OSSIE_DIALECT_OF` in `src/dialect.ts` gains `postgres` and the staged sources carry it in the model rather than the GASP extension.
- The 164 staged entries, grouped by reason in `coverage.json`, are the list of constructs the portable language would need before the vendor sources could go; the introduction post offers them as a conformance set.

---

## [2026-10-14] Reactivation is the fifth MRR movement, customer counts are metrics and trials convert by the date they end
**Decision:** Add Reactivation MRR, Total Customers, New Customers, Churned Customers (Core) and Trial-to-Paid Conversion Rate (Product). Net New MRR becomes new + expansion + reactivation − churned − contraction, recorded as a defect fix rather than deferred to v2. ARPA, CAC and Logo Churn Rate reference the count metrics instead of inlining the aggregates. Trial-to-Paid counts trials by the date they ended, over a new `trial` dataset.

**Context:** A check of the framework against the usual reference sets (a16z, Bessemer, KeyBanc and SaaS Capital surveys, Skok, the MRR tools, DORA, OpenView PLG) found the universal set covered except for three things. The CEL already had a `reactivation` event type and NRR-M already consumed cohort reactivation, yet no movement metric reported it and Net New MRR ignored it, so the waterfall did not reconcile whenever a churned customer came back. The three per-customer ratios all divided by customer counts that were not metrics, so a board's "new logos" number had no canonical home and the graph could not show that New Customers drives CAC. A product-led company's first conversion metric was absent; Activation Rate measures reaching value, not paying.

**Alternatives considered:**
- **Add Reactivation MRR beside Net New MRR and leave the formula.** Rejected by the owner: the definition says "all movements", and a waterfall that fails to net is a defect, not a convention.
- **Standalone count metrics without touching ARPA, CAC and Logo Churn.** Rejected: the numbers are identical either way, and referencing the counts gives the graph the edges the formulas implied and lets `infer_drivers` walk from CAC to New Customers.
- **Count trials by start date.** Rejected: it understates recent periods while trials are running. Kept as a declared variant.
- **SaaS Quick Ratio, cRPO, TCV, contract term, customer concentration.** Left out on the owner's call: duplicative, late-stage or diligence numbers rather than operating standards.

**Consequences:**
- Third recorded exception to the no-breaking-changes rule in `GOVERNANCE.md`: a numerator changed. An implementation of the old Net New MRR formula reports a lower number than the standard whenever it has reactivation events.
- `trial` is a fact dataset whose date is the start date; the formula wraps its aggregates in `all_time()` so a trial that started in an earlier period counts in the period it ended.
- The demo dashboard carves $750 a month of reactivation out of expansion so every waterfall still nets and NRR-O still rounds to 107%. The TWIN Modifier gained the fifth movement on 2026-10-15 (a node, a baseline input and one shared `netNewMrr()` sum); its NRR remains the Operating form, which excludes reactivation, as does the graph.
- 306 metrics, 94 definitions, 268 fields, 52 datasets, 100 graph nodes, 200 edges, 294 formula entries, 279 templates.

---

## [2026-10-14] A metric's name identifies it, so the four metrics that shared a heading are renamed in v1
**Decision:** Support's Escalation Rate becomes Ticket Escalation Rate, Professional Services' Escalation Rate becomes Project Escalation Rate, Professional Services' Milestone Completion Rate becomes Project Milestone Completion Rate and Onboarding's Milestone Completion Rate becomes Onboarding Milestone Completion Rate. Slugs follow the headings, three formula ids change (`ticket_escalation_rate`, `project_escalation_rate`, `project_milestone_completion_rate`), the old pages redirect, and the change ships as MCP 1.15.0 with the old and new ids in the changelog. This is the second breaking change to the canon under `GOVERNANCE.md`, taken knowingly rather than deferred to v2.

**Context:** The MCP text pass showed that `lookup_metric("Escalation Rate")` returns two candidates because two different metrics (tickets escalated, projects with an escalation) carry the same heading in two department files, and the same for Milestone Completion Rate (onboarding milestones reached by their due date, project milestones completed on schedule). The loader had been papering over it by prefixing the department onto the formula id when it saw a shared heading, so the ids told the metrics apart and the names did not. The standard's first principle is one canonical name per metric, and an agent, an adapter author or a reader cannot name either metric unambiguously without the department.

**Alternatives considered:**
- **Aliases now, rename at v2.** Qualified aliases (Ticket Escalation Rate and so on) would give a direct hit while the headings stayed shared. Rejected by the owner: it leaves the canon wrong and teaches the qualified name as a nickname rather than the name.
- **Keep the department-prefix rule as the answer.** Rejected: ids are for machines; the name is what people and agents type, and the candidates reply is a workaround for a defect in the data.
- **Defer to v2.** Rejected: v2 has no date, four metrics outside the Core graph have few external references, and the cost of carrying the collision is paid on every lookup.

**Consequences:**
- `GOVERNANCE.md` now records two exceptions and says what each one must carry (redirect, changelog ids, decision record).
- The department-prefix rule in `metricFormulaId` no longer fires for a shared heading, but it still has one live case of its other kind: Product's Activation Rate takes `product_activation_rate` because the bare id `activation_rate` is the Onboarding graph node. A shared heading is now a defect to fix; a slug that collides with a graph node id is what the prefix is for.
- Found on the way: `validationRules` is keyed by slug, so the Support escalation benchmarks had also applied to the Professional Services metric. They now apply to Ticket Escalation Rate only.
- "Activation Rate" and "Error Rate" still return candidates, on purpose: Product's "Error Rate (User-Facing)" and Onboarding's "Onboarding-to-Active Rate (Activation Rate)" are distinct names whose qualifier the resolver treats as an alternative name, so an agent that types the bare name is correctly asked which one.
- The Ossie export, the Cypher file, the adapter template and the dashboard tiles pick up the new names through `npm run derive` and the site build.

---

## [2026-10-13] Site copy that restates the standard is generated where it can be and audited where it cannot
**Decision:** Three rules for the website. (1) Anything on a page that is the output of a tool or a value from the graph is generated at build time: the adapter validation report, the NRR data requirement table and now the homepage `infer_drivers` demo all come from `src/lib/tool-examples.ts` calling the built MCP server. (2) The TWIN Modifier reads its nodes and edges from `relationships.json`; the two edges the simulator needs that the graph lacks are listed with a reason each and tested, and its baseline is computed from a sample company with the canonical formulas rather than typed. (3) Prose that describes capabilities (tools, grammar, dialects, breakdowns, governance, the Ossie export) has no guard, so a change to any of those is followed by a re-read of the seven surfaces named in `CLAUDE.md`. The tagline is one phrase, "The open standard for SaaS metrics"; the access-control page is labelled "Access Governance" and project governance is linked from the footer.

**Context:** A four-way read-only audit after the day's grammar, compiler and governance work found about 120 stale or wrong claims on the site, all in prose the count tests do not reach. Three kinds recurred: hand-pasted tool output that the graph rules had invalidated (the NRR driver list still named Net New MRR), capability descriptions written before dialects, breakdowns and the Ossie export existed, and a few claims that were never true (tiers "generate" row-level security policies; the twin "reads your warehouse"). The TWIN Modifier claimed to be a subset of the graph while carrying six edges the graph lacked and a baseline whose NRR did not follow from its own components.

**Alternatives considered:**
- **Guard prose with more regex tests.** Rejected: the counts test already shows the limit of that; a claim about what `validate_adapter` reports has no stable string to match.
- **Keep the TWIN model hand-curated and relabel it "simplified".** Rejected by the owner: a simulator that disagrees with the graph on the same page that links the graph teaches the wrong model.
- **Drop the "one fictional company" claim on the dashboard instead of realigning.** Rejected: the Board and Executive views were two companies with an impossible CAC ordering; realigning the Executive view to the dual-lens operating values was a morning's work. The department views stay at their old scale and are listed in the backlog as a modelling decision.

**Consequences:**
- `driverExample()` depends on `buildContext` and `inferDrivers` from `gasp-wiki-mcp/build/traversal.js`; a signature change there breaks the homepage build, which is the point.
- `consistency.test.ts` imports `twin-model.ts` and checks node metadata against the graph and that every extra edge has a reason; the old text-matching tests were vacuous.
- 1.14.1 is a patch for the MCP output headers (colons for em dashes) and the two markdown documents in the bundle.
- The metric, definition and department pages render the computable definition, data requirements, access classification and counts from the bundle through `src/lib/computable-definition.ts` (shipped 2026-10-14), so the fourth kind of drift, a page that omits what the standard carries, is closed for metric pages.
- The demo dashboard has a parameter record, `src/data/dashboard-company.json`; every view was rebuilt around one company (2026-10-14). The formulas forced two visible changes: CAC Payback is 41 months (1 / (LTV:CAC × monthly churn) with LTV:CAC 4.8 and churn 0.5%), and a company at Rule of 40 42 is cash positive, so the Burn Rate tile became Free Cash Flow.

---

## [2026-10-13] GASP is governed in the open by one named maintainer, and stale documents are archived rather than deleted
**Decision:** The public mirror carries `GOVERNANCE.md` (one maintainer, how a change is decided, what counts as a breaking change to the canon, how a second maintainer is added, what happens if the maintainer is unavailable, the relationship to Apache Ossie), `CONTRIBUTING.md` and a `CHANGELOG.md` kept per MCP release. Documents that describe work already done or superseded (the GASP-DL proposal, the TWIN Modifier plan, the homepage wireframes, the 2026-10-12 audit and its recheck) move to `docs/history/` with an index, and the interop spec moves to `docs/ossie-interop-spec.md` at v0.4, written as an individual contributor's plan.

**Context:** GASP is about to be introduced on the Apache Ossie lists by its author as an individual. The first question a reviewer asks about a domain standard from one person is what happens when that person stops, and the answer has to be in the repository before the introduction, not in the post. At the same time the root of the repository held five documents that read as current but described finished or abandoned work, and several documents still carried the voice of a company.

**Alternatives considered:**
- **Delete the stale documents.** Rejected: the audit reports are the evidence behind a dozen decision records, and the proposal documents explain why the CEL and ATL look the way they do.
- **A foundation or steering committee on paper.** Rejected: a governance document that names people who do not exist is the kind of claim the playbook says must survive scrutiny. One maintainer, stated plainly, with the mechanism for adding another, is what is true.
- **Leave the spec at v0.3 and annotate.** Rejected: the plan changed (phases done, dialects exist, author is a person) and a spec that describes the wrong starting point is worse than a short new one.

**Consequences:**
- The mirror workflow copies the three governance files. The spec's path changes, so the site-quality count guard, `CLAUDE.md`, `TODO.md` and the mirror README point at the new path.
- Breaking-change rules for the canon are now written down: renaming a metric, changing a formula's meaning or removing a field is a major; additions are not.
- The changelog is the release note for npm; the TODO shipped log stays as the working record.

---

## [2026-10-13] Breakdowns can reach a label through a key, the compiler has dialects, and AR Balance is a metric
**Decision:** Three closures so the backlog is empty before Ossie phase 2. (1) A breakdown field may live on a dataset keyed by a key that every grouped aggregate's dataset carries: the domain reads key and label from that dataset (as of period end when it is a snapshot), the aggregates correlate on the key and the result row carries both. MRR by plan returns plan names, License Utilization by product returns product names. (2) The compiler takes a dialect: `postgres` (the default and what the tests execute; Redshift reads the same SQL), `snowflake`, `bigquery` and `databricks`, from a token table in `src/dialect.ts`. `generate_query` defaults it from the adapter's `warehouse`; `get_data_requirements` takes it too. The Ossie export emits staged sources in every dialect the schema's enum and source shape allow. (3) Accounts Receivable Balance is a RevOps metric (outstanding amounts on open invoices at period end), the natural home of the payment-status breakdown, reconciled to the balance sheet's receivables.

**Context:** The three had been parked as "wait for a request". The owner asked for a clean slate before the Ossie work, and each turned out to be a half day rather than a design question: the key-through lookup is a correlated domain with one more column, the dialects differ in five constructs, and the AR balance was missing only because nothing had needed it.

**Alternatives considered:**
- **Leave names to consumers.** Rejected by the owner: an agent that asks for MRR by plan should get plan names.
- **Dialect translation by rewriting the compiled SQL text.** Rejected: regex rewriting of SQL is the class of thing the tagged-placeholder work removed; the compiler knows each construct where it emits it.
- **Waiting for the upstream `POSTGRES` enum value before any dialect work.** Rejected: Snowflake, BigQuery and Databricks are already in the enum and are where adopters run.

**Consequences:**
- Found while adding BigQuery: every period filter on a timestamp-dated dataset used `<= period_end`, which is midnight at the start of the last day, so rows later that day were dropped in every dialect. The compiler now emits `< period_end + 1 day` for timestamp columns (and `>= start`), on the period, window, to_date and point bounds. Two fixture rows on the last day of June prove it; the MTTR pin moved from 105 to 95 minutes because the previously dropped incident now counts.
- 301 metrics. Postgres output is otherwise unchanged, so every other executed test and pinned value stands; the other dialects are checked construct by construct and by a sweep for Postgres-only tokens, since only Postgres runs in the test suite.
- Adding a dialect is a row in the token table.
- The P0 upstream request shrinks to naming Postgres and Redshift in the enum; the sources themselves already exist in the other three.

---

## [2026-10-13] A breakdown dimension may be a bucketed expression
**Decision:** A breakdown has a third shape beside a field and a field with `total`: `{ "expression": <grammar expression over one dataset's fields>, "buckets": { "<label>": [lo, hi], ... }, "total"?: true }`. The labels are the domain, the bounds are inclusive and `hi` may be null for an open top bucket, and each grouped aggregate is correlated through a `CASE` over the expression. Ranges may not overlap and the expression's fields must live on every grouped aggregate's dataset. Aging Buckets becomes one entry-level breakdown over invoice age with four buckets and a whole-balance denominator, in place of a main formula plus three variants. The Ossie export stages a bucketed breakdown (reason `bucket`).

**Context:** Aging Buckets was the one metric left outside the breakdown pattern after the sweep, because its dimension is computed from two dates rather than read from a column. Encoding the buckets as variants meant four formulas that had to agree on boundaries by hand, and an agent asking for the 61 to 90 day share had to know the variant name.

**Alternatives considered:**
- **Keep variants.** Rejected: boundaries drift and the pattern is wrong for a dimension.
- **Add an `invoice_age_bucket` column to the invoice dataset.** Rejected: it is derivable, and derivable columns are a mapping obligation for no information.
- **Arbitrary SQL expressions as dimensions.** Rejected: the expression is in the GASP grammar, over fields the compiler can tag with their dataset, so adapters still fill every placeholder.

**Consequences:**
- The breakdown value in `formulas.json` is a discriminated shape: string, `{field}`, or `{expression, buckets}`. `get_formula` prints the buckets.
- `get_data_requirements` takes a `breakdown` argument, matching `generate_query`.

---

## [2026-10-13] A slice is a breakdown, not a metric; segment is a field on the revenue tables; share-of-total breakdowns are declared
**Decision:** Three rulings on slicing. (1) Headcount by Department is retired as a metric page: its formula was Total Headcount's, and Total Headcount now carries the `by_department` breakdown and the typical-shares table. The old URL redirects to Total Headcount. The rule: a slice of a metric is a breakdown of that metric, never a page of its own. (2) `segment` is a string dimension field carried on `revenue_event`, `contract_event`, `amendment_event`, `customer` and `subscription`, denormalised onto the events on purpose so that MRR, NRR, GRR, logo churn and the MRR movements slice by segment without a join. It is the field behind the existing Segment concept. The `tier` field ("pricing tier or segment") is retired; pricing tier is what `plan_id` is for. (3) A named breakdown may declare `{ "field": ..., "total": true }`, which keeps whole any aggregate whose dataset lacks the field. That is the author saying the slice is share-of-total (CAC and Opex Ratio by cost centre); without it, a missing field is still a compile error. Breakdowns by plan or product name are not added: the ids are what adapters join on and the Ossie export carries the relationships that give the names.

**Context:** After the breakdown sweep, the slices operators ask for most (retention and churn by segment) were blocked because churn and revenue movements are events and the only segment-like field lived on the customer snapshot. CAC by cost centre is a decomposition of the numerator over the whole denominator, which the no-silent-ungrouping rule correctly refused to infer. Headcount by Department had become a duplicate the moment Total Headcount gained a breakdown.

**Alternatives considered:**
- **Copy `tier` onto the event tables.** Rejected: the field conflated pricing tier and customer segment; the concept the graph already names is Segment.
- **Infer share-of-total when the field is missing.** Rejected again: the earlier decision stands, the author declares it.
- **Keep Headcount by Department as a breakdown-only metric page.** Rejected: one rule is easier to hold than two, and the URL is served by a redirect.
- **Group by the key and look the plan or product name up from its catalogue.** Rejected for now: it is a join in all but name, and nothing asked for it.

**Consequences:**
- 300 metrics again. `public/_redirects` carries the first retired-page redirect; add there when another page is retired.
- Adopters map one `segment` column on five tables. The fixture sets it per customer in a post-pass so the PRNG sequence does not move.
- `by_segment` breakdowns on the retention and movement metrics; the three `by_tier` breakdowns become `by_segment`.

---

## [2026-10-13] Health Score is the portfolio average of the upstream composite, and named breakdowns are the standard way to slice
**Decision:** `health_score` is computable: the average `composite_score` of active customers at period end, with a named breakdown by tier. The composite itself is built by the customer success platform from the organisation's chosen indicators; `customer-success.md` publishes a reference weighting (usage 35, engagement 25, support 20, commercial 20) labelled as a starting point. Twenty-one named breakdowns are added where a metric is naturally sliced by a field that lives on every dataset its grouped aggregates read, with a one-sentence reason in each entry's notes. The `period_start` field keeps its name beside the `period_start` keyword because `field.period_start` is unambiguous and the name is accurate.

**Context:** Health Score was the one graph metric with no formula, which left At-Risk Rate reading a `composite_score` that the standard refused to define. A default weighting as canon was rejected on 2026-10-12 because weights are calibrated to each company's churn data; the portfolio average sidesteps that while making the metric queryable. The dimension fields declared by the ontology had no consumer until breakdowns existed.

**Alternatives considered:**
- **Encode the reference weighting as the formula.** Rejected: it would make a company's calibrated score non-canonical.
- **Add tier, cost centre and the like to the datasets that lack them so every slice compiles.** Rejected for now: a field on a dataset is a mapping obligation for every adopter; the blocked slices are listed in TODO.md with the field each needs.

**Consequences:**
- 274 computable formulas, 15 not computable. `headcount_by_department` now duplicates `total_headcount` by department and is queued for retirement.
- Executed tests pin Incident Count by severity and Ticket Volume by ticket type against the fixture rows.

---

## [2026-10-13] Webfonts load with font-display optional
**Decision:** Inter Variable and JetBrains Mono are declared in `gasp-wiki-frontend/src/styles/fonts.css`, copied from the fontsource packages with `font-display: optional` in place of `swap`. The preload of the latin Inter file stays. If the font is cached or arrives inside the browser's short block window it is used; otherwise the system font stays for that page view and nothing re-renders.

**Context:** After the client bundle split the dashboard's mobile Largest Contentful Paint was still 3.2s with zero blocking time. The LCP element was a text paragraph and 2.7s of its time was render delay: with `swap`, the browser paints the fallback and then repaints when Inter lands, and the repaint is the LCP candidate Lighthouse records. The owner chose speed over a guaranteed first-visit webfont.

**Alternatives considered:**
- **Keep swap and accept the score.** Rejected by the owner.
- **A smaller static subset instead of the variable font.** Would shorten the swap but not remove the repaint; can still be done on top.
- **Inline the latin face as a data URI.** Rejected: 48 KB on every page's critical path.

**Consequences:**
- First visits on slow connections see the system sans and mono fonts. Repeat visits and fast connections see Inter. The design tokens' fallback stack is what renders in that case, so check headings and tiles against it.
- Measured after the change (Lighthouse mobile, local build): dashboard LCP 3.2s to 2.7s with FCP 1.3s, homepage LCP 2.3s. Removing the preload made no difference, so it stays. The dashboard's remaining render delay is not the font and not JavaScript (blocking time is zero, the HTML is 112 KB); it is left in the backlog.
- `fonts.css` is a copy; regenerate it from `node_modules` when the fontsource packages update (the header comment says how).
- `scripts/gen-dept-data.mjs` is retired in the same session: `dashboard-mock.json` is maintained by hand and the script wrote an older shape. The owner deletes the file; nothing imports it.

---

## [2026-10-13] Every entity has a logical table, and seat utilisation is a metric
**Decision:** License, Plan, Product and Contact get datasets. `contact` (one row per named person at an account, with a role and an engaged flag) replaces the two pre-aggregated workaround columns on the customer snapshot, so Contact Coverage counts engaged contacts and Executive Sponsor Coverage counts accounts with an engaged contact whose role is executive sponsor. `plan` carries the catalogue and `subscription` gains `plan_id`; `product` carries the catalogue and `license` (one row per entitlement a subscription grants, with the product, seats purchased and seats assigned) links to it. A new Customer Success metric, License Utilization (seats assigned over seats purchased on active licenses), reads the license table, with a named breakdown by product; MRR gains a named breakdown by plan. The standard has 301 metrics.

**Context:** The four entities were in the hierarchy (subscription grants license, license grants product, subscription priced by plan, customer represented by contact) but no table carried them, so no metric measured them, the Ossie export had no concept for them and the four edges stayed unmapped. Contact Coverage read an `engaged_contact_count` column that presupposed the aggregation the metric is meant to do. Seat utilisation was absent from a SaaS metrics standard.

**Alternatives considered:**
- **Declare the four as vocabulary-only entities.** Rejected by the owner, who asked for the comprehensive version.
- **Keep the workaround columns beside the contact table.** Rejected: two ways to compute one metric is the drift the single-source refactor removed.
- **Plan and product catalogues with price and seat columns.** Rejected for now: nothing reads them, and a field no formula reads fails the field-usage test. `plan_name`, `billing_period`, `product_name` and `product_line` are declared as dimensions for breakdowns.

**Consequences:**
- 51 datasets, 32 entity-bearing; Ossie `unmappedEdges` is empty and all four hierarchy edges export with joins.
- The fixture has plan, product, license and contact tables with story values; License Utilization, Contact Coverage and Executive Sponsor Coverage are pinned.
- Adapters that mapped `engaged_contact_count` or `has_exec_sponsor` now get "unknown field" from `validate_adapter` and should map a contact table instead.

---

## [2026-10-13] Breakdowns are a property of the formula entry, and distinct pairs are an aggregate
**Decision:** The grammar gains `count_distinct(a, b)` for distinct tuples and `total(expr)` for an ungrouped population inside a breakdown. A formula entry may declare `"breakdown": "field.<id>"`; its main formula is then compiled once per value of that field, as one query that returns a row per value: every aggregate not under `total()` is correlated to the dimension, the domain is the field's declared enum values or the distinct values of the dataset keyed by the field, and the SQL keeps the one-scalar-subquery-per-aggregate shape with no joins. The dimension must live on the dataset of every grouped aggregate, including through metric references; otherwise it is a compile error that names the aggregate. In the Ossie export a breakdown with no `total()` is the ungrouped direct expression with `custom_extensions.gasp_breakdown`, and one with `total()` is staged.

**Context:** Six metrics were `notComputable` or wrong only because the grammar had no group-by: CAC by Channel, Ticket Distribution by Type, Source of Hire, Payment Method Distribution, Partner Tier Distribution and Breadth of Adoption (which counted distinct features in the catalogue rather than account and feature pairs in usage). The same construct is what makes a Plan or Product dataset useful: MRR by plan and licence utilisation by product are breakdowns of metrics that already exist, which is why the dataset promotion for those entities waited on this.

**Alternatives considered:**
- **A `by` clause in the grammar.** Rejected: it makes the formula's result shape depend on syntax inside the expression, and share-of-total metrics need per-aggregate control anyway, which `total()` gives with the dimension declared once.
- **One `notComputable` reason per breakdown metric, as before.** Rejected: an agent asking for CAC by channel got a sentence instead of SQL.
- **Grouping every aggregate that carries the field and silently leaving the rest ungrouped.** Rejected: a share-of-total would silently become 1, which is the kind of wrong-but-valid SQL the executed tests exist to catch.

**Consequences:**
- `Compiled`, `QueryTemplate` and `DataRequirement` carry `breakdown`; `get_formula`, `get_data_requirements` and `generate_query` say the query returns one row per value.
- The executed-template test accepts rows for breakdown templates and pins the ticket type shares to sum to one.
- The duplicated enum fields `channel` and `marketing_channel` become one field on both datasets, which the breakdown needs because the dimension is one field id.
- New reasons in the Ossie coverage: `distinct pair` and `total`.

---

## [2026-10-13] Driver traversal stops at baseline inputs, and lower-is-better edges are typed reduces
**Decision:** A metric reference read `at period_start` or inside `lag()` is a baseline input. `infer_drivers` and `explain_path` list it as a component but do not continue upstream through its drivers, because whatever moved it did so before the period. Curated edges from a lower-is-better metric (a time or a cost) are typed `reduces`, and a curated edge never duplicates a derived component edge between the same pair.

**Context:** Running the tools showed `infer_drivers("NRR", up)` recommending New MRR, Win Rate and Pipeline Value, all reached through `net_new_mrr → mrr → nrr` although NRR reads MRR at period start over the start-of-period cohort and the standard lists "including new customer revenue" as a common mistake. `infer_drivers("Churned MRR", down)` recommended raising First Response Time, MTTR and Time to First Value because their edges were typed `drives`. Eight pairs carried both a curated `reduces` or `drives` edge and a derived `component` edge and were counted as two paths.

**Alternatives considered:**
- **Hand-curating a stop list of metrics traversal should not pass through.** Rejected: the formula already says which inputs are baselines.
- **Deleting the `mrr → nrr` component edge.** Rejected: it is true and the diagram should show it; only the onward walk is wrong.

**Consequences:**
- `structuredFormulas` inputs gain a `baseline` flag written by `npm run derive`; traversal reads it.
- `test/traversal.test.ts` fails on a `drives` edge from a lower-is-better metric, on a curated edge that duplicates a component pair, and on New MRR appearing among NRR's drivers.

---

## [2026-10-13] GASP presents as an independent standard
**Decision:** No company is named anywhere. The footer links to GitHub (`GASP-Standard/standard`) where it linked 403page labs, the accessibility statement speaks for "the GASP Standard maintainers" and routes feedback to GitHub issues, and prose that names the source calls it GASP-Standard/standard. Where a person has to be named (the npm `author` field, the mirror README's maintainer line, the copyright lines of both licences, the Ossie spec byline), it is the author, Gareth O'Shea.

**Context:** After the repository move the repos said GASP-Standard while the footer, the accessibility page, the package and the mirror README said 403page labs. The owner chose the independent framing over "a 403page labs project" so the standard reads as the community's, which matters for the Apache Ossie introduction post and for adoption by vendors who would not adopt a competitor's standard.

**Alternatives considered:**
- **Keep the company credit and make it consistent.** Rejected by the owner.
- **Keep the company as the maintainers line and licensor.** Rejected by the owner once asked directly: the author is a person, and the standard should not read as a vendor's.

**Consequences:**
- `grep -rn "403page"` over the repo returns only historical documents (audit reports, this file, TODO's shipped log). The accessibility statement's contact route is GitHub issues.
- The same session ran the deslop pass over every page, the quiz, the two hand-maintained content files and the generated page descriptions, replaced hand-written tool output on the tools and adapter pages with real output, and fixed the stale claims that pass found (lever count, step counts, tier counts, dependency trees). The site-quality count guards now also cover entities, fields, nodes and edges in `llms.txt`, the README, `CLAUDE.md` and the Ossie spec.

---

## [2026-10-13] Every dataset with its own identity is an entity, and browser islands read a slim bundle
**Decision:** Thirteen datasets become first-class entities (Incident, Deployment, Release, Issue, Vulnerability, Feature, Requisition, Project Milestone, Deliverable, Quote, Order, Knowledge Article, Deal Registration), with graph nodes and eight curated edges that mirror new `entityRelationships` entries. Seven datasets that are views on an existing entity attach to it instead (sales rep and consultant to Employee, time entry to Project and Employee, partner activity to Partner, the three onboarding datasets to Customer). Ledger and period-level facts (cost events, financials, balance sheet, forecast, web traffic, brand mentions, CRM record quality, service metrics, roadmap items, survey responses) stay entity-free. Separately, `generate-content.ts` writes `src/data/client-standard.json` (definitions by slug plus data requirements) and every React island reads that instead of the full bundle.

**Context:** 30 of 47 datasets had no entity, so `entityMappings` missed their metrics, the graph showed 15 entities and the Ossie export carried four edges with no concept and eleven without a mapping. On the site, the dashboard, relationship explorer and TWIN Modifier each imported `standard.json` (1.1 MB) to look up a definition string, which was most of the dashboard's mobile LCP cost.

**Alternatives considered:**
- **Promote every dataset.** Rejected: a cost event or a web traffic row is not a business object anyone measures at that level, and an entity per fact table would bury the fifteen that matter.
- **Attach survey responses to Customer.** Rejected: a response can be about a customer, an employee, a partner or a project, and attaching it to all four would map NPS to employees and eNPS to customers.
- **`client:visible` on the dashboard island.** Rejected: it delays hydration but still ships the bundle, and the hash-driven department views need the island live on load.

**Consequences:**
- 28 entities, 95 nodes, 187 edges (70 derived `measures`). Every entity except License, Plan, Product and Contact has metrics; those four have no dataset and stay in the Ossie `unmappedEdges` list, which is now the whole list. The Ticket entity loses its "Issue" alias because Issue is its own entity.
- The dashboard's client JavaScript drops from the full bundle to a 288 KB chunk. `consistency.test.ts` fails if any component imports `standard.json` again.
- The data-integrity test, README, `CLAUDE.md`, `llms.txt` and the Ossie spec counts are updated and guarded.

---

## [2026-10-13] The standard is published through a read-only mirror, and the standard and MCP server stand alone
**Decision:** The monorepo (`GASP-Standard/gasp`, private) keeps the website. A GitHub Actions workflow mirrors the public parts, `standard/`, `gasp-wiki-mcp/`, the decision documents, `DECISIONS.md` and the Ossie spec, to `GASP-Standard/standard` (public, read-only) on every push to `main`, with a README, a test workflow and a source-commit marker written for the mirror. To make the mirror self-sufficient, the two inputs the MCP package read from the frontend move into `/standard/`: `relationships.json` is canonical there and carries each metric node's page `slug` and each entity's glossary `definition`, and every derived artefact (Cypher, adapter template, Ossie files) is written to `standard/exports/`. The website copies all of it, and the data bundle, into its own tree at build time; those copies are generated and ignored by git, as the content files already were.

**Context:** The owner wanted the standard public and the site code private. The alternatives were a public monorepo (site code, wireframes and working notes visible, no root README, one licence file for two licences) or a split into two repos with a sync mechanism, which would undo the single-source pipeline built this week. Before this change `loadStandard()` read `relationships.json` and `metric-links.ts` from the frontend and `npm run derive` wrote into `frontend/public`, so the MCP package could not build or test without the site.

**Alternatives considered:**
- **Public monorepo after a tidy.** Rejected by the owner: the site code need not be public.
- **Two repositories with a submodule or npm dependency between them.** Rejected: the consistency tests span the standard, the server and the site, and a submodule makes every content change a two-step commit.
- **Mirror with the frontend data files copied in at their old paths.** Rejected: a stub `gasp-wiki-frontend/` folder in the public repo would confuse readers, and the coupling was wrong in the first place.

**Consequences:**
- The MCP package's test suite passes from a tree containing only `standard/` and `gasp-wiki-mcp/`; the URL test skips its frontend checks when the site is absent.
- The npm `repository` field, the MCP registry manifest and the held-back site links point at the mirror, which is where the source is public.
- The mirror needs one secret, `MIRROR_PUSH_TOKEN`, scoped to the public repository. Issues opened on the mirror are answered there; changes land in the monorepo and appear with the next push.
- `gasp-wiki-frontend/public/api/*.json`, `public/downloads/**`, `public/schemas/**`, `src/data/relationships.json` and `src/data/metric-links.ts` are no longer tracked. Cloudflare builds regenerate them, as they already did for the content files.

---

## [2026-10-13] The Ossie export is generated, every formula is direct or staged, and GASP checks what the upstream validator does not
**Decision:** `npm run derive` writes three Apache Ossie (incubating) documents from `/standard/`: an ontology (every dataset and GASP concept an entity type, every field a value type or a relationship, enum values as `requires` constraints, snapshot fields as ternary relationships with a Date role), a reference semantic model (the 47 datasets with `OSSIE_SQL_2026` field expressions, foreign keys as relationships, every canonical formula as a metric) and the mapping between them. A formula is exported as a direct portable expression when it is arithmetic over aggregates on event or fact datasets with no period bound in the filter, or a snapshot aggregate at period end. Anything else (cohort, lag, window, to_date, all_time, `at period_start`, a period bound inside a filter) is staged: a per-period dataset whose `source` is the compiled SQL over a `gasp.period_spine` table, and the metric is `SUM(<staged>.value)`. O/M forms and variants are separate metrics with the form in `custom_extensions`. GASP's own cross-reference checker runs inside the export and fails the derive step; the upstream validator is vendored and pinned and runs in tests when `uv` is present.

**Context:** The spike (`docs/ossie-spike.md`) found the upstream validator checks document shape, ontology references and SQL syntax only. It passes a metric that references a dataset that does not exist, a mapping that names concepts the ontology lacks, and a scalar subquery the expression language forbids. It also found that a dataset's `source` may be a query, which lets a staged table travel inside the model, and that Ossie metrics cannot name the reporting period, which is why 88 of 270 formulas (flow metrics on snapshots, `in_period(close_date)` and the like) are staged rather than direct.

**Alternatives considered:**
- **Per-entity staged tables (`gasp_account_cohorts` with one row per customer), as the spec sketched.** Rejected for now: a generic per-period scalar table works for every staged formula with no per-formula design and runs today; per-entity tables that allow slicing are a refinement once a consumer asks.
- **Inlining the compiled SQL as the metric expression.** Rejected: subqueries are outside the portable subset and the upstream validator would pass them anyway, which hides the problem.
- **Trusting the upstream validator as the gate.** Rejected: see the probe table in the spike.
- **Emitting `ANSI_SQL`.** Rejected: `OSSIE_SQL_2026` is the only dialect whose semantics Ossie defines; other dialects may be ignored by implementations.

**Consequences:**
- Coverage is 164 direct, 138 staged, 19 not computable. The staged reasons are the proposals to raise upstream: a period-bound construct or metric `filter` (88), a per-aggregate time offset (25).
- The semantic model is about 600 KB because each staged dataset carries its SQL. Acceptable for a download; revisit if a consumer needs the direct metrics alone.
- Three concept names collided and the value type took a `Value` suffix (`RevenueValue`, `TcvValue`, `OnboardingMilestoneValue`). Four `entityRelationships` edges are not exported because an end (license, plan, product, contact) has no dataset; eleven are exported without a mapping because no dataset carries both keys. Dataset-to-entity promotion closes both.
- Joins to fact datasets carry the date and match only the period's first day; backlog.
- `test/ossie-ontology.test.ts`, `test/ossie-model.test.ts` (every staged source executes on PGlite) and `test/ossie-check.test.ts` (the probe breakages) guard it; `test/derived.test.ts` fails when the four files are stale.

---

## [2026-10-13] NRR-M keeps the cohort, ARR-O is a trailing-year measure, forms can reference forms, and no two metrics point at each other
**Decision:** The ATL tags are encoded in the O and M forms. NRR-O counts expansion tagged `same_product` or `usage_realisation`; NRR-M counts all six `expansion_classification` values plus reactivation, and both forms keep the start-of-period cohort. ARR-O subtracts the pricing_adjustment and recontracting MRR change of the trailing twelve months for customers active at period end. At-Risk Rate keeps its health-score formula and gains an `entered_at_risk` variant on `state_category`. The grammar accepts `metric.<id>.O` and `metric.<id>.M`, so LTV-O reads `metric.gross_margin.O` rather than restating the contribution margin cost list. The CEL rules that every amendment that changes MRR also writes a `Revenue_Event`. In the graph, a curated edge may not run against a derived `component` edge between the same two metrics: four were deleted and three drivers of Expansion Revenue Rate re-pointed at Expansion MRR.

**Context:** `expansion_classification`, `lifecycle_attribution` and `state_category` were declared enum fields no formula read, and the `arr` and `nrr` notes said the tags were not canonical. `infer_drivers("Churned MRR")` ranked Contraction MRR and MRR as causes because the curated `revenue_churn_rate → churned_mrr` edge led traversal back through the ratio's own inputs. The decision document (`docs/decision-atl-tags-and-cycles.md`) recommended dropping the cohort from NRR-M so reactivation could count and an all-history horizon for ARR-O; the owner overruled both on industry grounds.

**Alternatives considered:**
- **Account-method NRR-M without a cohort.** Rejected: public SaaS filings and the Bessemer and KeyBanc benchmarks define NRR on the customers held twelve months earlier. A customer who churned before the window and returns is new business; one who churns and returns inside it is in the cohort already, so the cohort form counts the reactivation that matters.
- **All-history ARR-O.** Rejected: excluding price rises from ARR is a GASP construct, and where price and volume are separated elsewhere it is a growth decomposition over the period. An all-history balance drifts from ARR-M every year with no clear reading.
- **A `contribution_margin` metric for LTV-O.** Rejected in favour of form references: it would add a 301st metric and a second copy of GM-O.
- **Keeping the curated reverse edges and ignoring them in traversal.** Rejected: the diagram and Cypher would show edges traversal does not use.

**Consequences:**
- Five metrics carry O and M forms in `formulas.json` (ARR, NRR, CAC, LTV, Gross Margin). `analyzeFormula` reports a form reference as the bare metric, so graph edges and `structuredFormulas` do not change. `validateFormula` rejects a form the target does not declare.
- `get_formula` still lists the fields and datasets of the main formula only; showing what each form reads is in the backlog.
- Graph: 172 edges. `test/traversal.test.ts` fails if any two metric nodes gain edges in both directions. Expansion MRR now has direct drivers (Customer Health Score, QBR Completion Rate, PQAs).
- cel.md examples 3 and 4 show the paired Revenue_Event; the Revenue_Event table carries `expansion_classification`. atl.md's Churn-O row matches core.md (Revenue Churn Rate).

---

## [2026-10-13] Compiled SQL is executed in tests, placeholders carry their dataset, and the grammar gets windows
**Decision:** Three changes to the compiler pass, shipped together as MCP 1.12.0. (1) The test suite executes every fully mapped compiled template against a seeded fixture in an in-process Postgres (PGlite, `gasp-wiki-mcp/test/fixture/`, 20 customers over six months, seed 20260101) and checks ten metrics against values computed in plain TypeScript over the same rows. (2) Every field placeholder names the dataset it is read from, `{{customer_status@customer}}`; `fillTemplate` resolves each by its tag and `validate_adapter` scores coverage on exact (field, dataset) pairs. `exampleSql` strips the tag for display. (3) The grammar adds `window(expr, n unit)`, which replaces an event or fact aggregate's period filter with the n units ending at period_end (or the `at` point), and `all_time(expr)`, which drops the period filter so the where clause can bound rows relative to another field. Intervals are emitted in units Postgres accepts (a quarter is `3 month`).

**Context:** The server had never run the SQL it generates. Running it showed that the old filler, which parsed the compiled SQL with regexes to find each placeholder's dataset, left placeholders unfilled in 34 of 136 fully mapped templates (any WHERE clause with parentheses two deep, not only the NRR cohort subquery) while reporting every field mapped, and filled NRR's customer table with the subscription table's date column. DAU, WAU and MAU shared one formula, so DAU/MAU was always 1; the retention numerators were clipped to the period so week 8 and day 30 were zero; Magic Number's denominator was a period-length window rather than a quarter of spend; and `INTERVAL '1 quarter'` is rejected by Postgres.

**Alternatives considered:**
- **Keep untagged placeholders and fix the regex.** Rejected: any filler that infers a dataset from SQL structure breaks on the next nesting; the compiler knows the dataset when it emits the placeholder.
- **A `dataset` suffix on the field id in the adapter instead of a tag in the SQL.** Rejected: the adapter already names its dataset per mapping (schema 1.1); the tag is on the consuming side so the adapter format does not change.
- **Express DAU, WAU and MAU through `lag`.** Rejected: `lag` shifts a period, it cannot shorten one; a 30-day window on a quarterly report is a different thing from a quarter shifted back.
- **Mocking Postgres or asserting on SQL text.** Rejected: only execution catches dialect errors and wrong-but-valid SQL, and PGlite needs no native build.

**Consequences:**
- `test/execute.test.ts` runs 136 templates (the ones the fixture maps fully) and pins MRR, ARR, NRR, GRR, Logo Churn Rate, CAC, CAC Payback, Win Rate, DAU/MAU and Magic Number. The fixture is the synthetic dataset the Ossie spec needs for drift scoring; grow it there. 31 of the 136 return NULL because the fixture has no rows for them (services, partners, renewals); that is coverage to add, not a SQL fault.
- `parameterizedQuery` changes shape (tagged placeholders) and `QueryTemplate` and `DataRequirement` gain `placeholders`, so the release is 1.12.0.
- `window` does not mark a metric as staged; it is a filter, not a shifted period. `window` and `all_time` are compile errors on a snapshot dataset.
- `test/formula.test.ts` and `test/tools.test.ts` cover the grammar, the tags and the per-dataset fill.

---

## [2026-10-13] Lookups never guess, and every public copy of a canonical file is derived
**Decision:** Every MCP resolver matches exactly or says not found with suggestions. `resolveMetric` accepts a metric's name with or without its abbreviation, the abbreviation, an alias, the slug, the formula id or a graph node label; one `resolveNode` in the loader does the same for graph nodes and serves `get_relationships`, `infer_drivers`, `explain_path` and `coverage_gap`; `findDefinition` no longer falls through to a substring. In the same release the public adapter schema at `/schemas/gasp-adapter-v1.json` becomes a derived file written by `npm run derive` from `standard/gasp-adapter-schema.json`, field usage counts (`metricCount`, template `usedBy`) come from the fields each metric's compiled SQL reads rather than the names in the formula text, and the compiler casts every numerator to double.

**Context:** The 2026-10-13 recheck of the coherence audit ran the tools rather than reading them. `get_relationships("revenue")` returned Revenue Churn Rate and `infer_drivers("churn")` Churned MRR, because three functions still substring-matched after the 2026-10-12 fix to `lookup_metric`. "Net Revenue Retention", the `lookup_metric` description's own example, resolved to the glossary term, and 10 of 60 node labels failed. The site served the 1.0 schema while the template declared 1.1 and named that URL as its `$schema`, failing it with 1,297 errors, because the public copy was hand-maintained and untested. `snapshot_date` showed 5 metrics against 168 that read it. 98 templates divided COUNT by COUNT, which is integer division on Postgres, Redshift and SQL Server.

**Alternatives considered:**
- **Keep substring fallbacks but rank exact first.** Rejected: an agent cannot tell a ranked guess from an answer, and the suggestions text already gives it the names to retry with.
- **Add aliases to the two metrics whose graph labels differ (QBR Completion Rate, Employee NPS).** Rejected in favour of resolving through `metricNodeIds`, which is the tested map and covers any future label.
- **Cast only when both operands are counts.** Rejected: the cast is harmless on numerics and the rule "every numerator is cast" needs no type inference.

**Consequences:**
- `test/tools.test.ts` asserts every graph node label resolves, that substrings return nothing, and that every ratio formula compiles with the cast. `test/derived.test.ts` asserts the public schema equals the canonical file and validates the template against it.
- The derived file set is now five (ontology sections, relationships edges, Cypher, adapter template, public schema). Adding another public copy of a canonical file means adding it to `DERIVED_FILES`, not committing it by hand.
- Compiled SQL output changed (the cast), so the next MCP release after 1.11.1 that also changes placeholder format (per-dataset tags, TODO next step 2) should be 1.12.0.
- Pending, not decided: executing compiled SQL in tests with PGlite and a seeded fixture (TODO next step 1). Record when implemented.

---

## [2026-10-12] Every derived representation is generated from formulas.json
**Decision:** `standard/formulas.json` is the single source for how a metric is computed. Everything that restates it is generated: query templates and data requirements are compiled per metric at load time (`gasp-wiki-mcp/src/compile.ts`); `structuredFormulas`, `entityMappings`, field usage counts, the graph's `component` and `measures` edges, the Cypher export and the adapter template are written by `npm run derive` (`src/derive.ts`) and a test fails when any of them differs from a fresh run. The hand-written `standard/query-templates.json` and the dashboard mock's `dataRequirements` are gone.

**Context:** The 2026-10-12 coherence review found five representations of each metric written at different times and never reconciled: 4 query templates could not run, 23 referenced identifiers no adapter could bind, several computed a different metric from the one they were named after, `structuredFormulas` disagreed with the formulas on 47 of 60 metrics, and `validate_adapter` scored coverage against field lists that matched the formula inputs for 1 of 78 metrics.

**Alternatives considered:**
- **Fix the hand-written files and add consistency tests.** Keeps five sources; every future edit has to be made five times and the tests only report drift after the fact.
- **Store compiled SQL in the repo.** Committed derived content drifts the same way `source-dates.json` does when someone forgets to regenerate; compiling at load time has no stale state.

**Consequences:**
- The compiler turns each aggregate into a scalar subquery on one dataset, so metrics that span datasets need no joins. Snapshot datasets read as of the period boundary; event and fact datasets filter to the period; `lag` shifts both bounds; `cohort` restricts to keys active at the point.
- Dialect handling is minimal (ANSI with `INTERVAL`, `EXTRACT(EPOCH ...)` and `PERCENTILE_CONT`); the Ossie exporter owns dialects when it lands.
- `generate_query` fills the compiled template per dataset and `validate_adapter` scores metrics against the fields the formula reads. Both say "not found" and suggest names rather than returning a substring guess.
- Entity mappings and MEASURES edges now follow the data a metric reads (its datasets' entities and the key fields it references). The hand-curated list disagreed with the formulas for about half of a 24-metric sample.

---

## [2026-10-12] One field vocabulary, organised by dataset, with CEL names
**Decision:** The canonical fields are the fields the formulas read: 251 fields across 47 datasets (logical tables: CEL event classes, entity snapshots, operational facts). Each field declares its datasets; a field that means different things on different tables is split (`customer_status`, `subscription_status`, `ticket_status`; `opportunity_stage`, `lead_stage`; `opportunity_amount`, `invoice_amount`). Where the CEL has a name, it wins (`customer_id`, `event_type`, `cost` with `cost_function` and `cost_type`, `tcv`, `acv`, `contract_event_type`, `amendment_type`). Enum fields declare their values in lowercase snake_case, and a formula literal outside the declared set fails the build. The ATL tags are lowercase and `cost_function` covers every cost, so `cogs` is `cost where cost_function = 'infrastructure'` and S&M is `gtm`.

**Context:** 273 flat fields included 79 nothing read, 17 that were metrics, four spellings of period MRR and names like `status` used against 7 different tables; the adapter maps one name to one column, so whichever column a company chose was wrong for most metrics. The CEL, positioned as the atomic layer, shared 6 of its 27 field names with the ontology.

**Alternatives considered:**
- **Entity-prefixed grammar (`customer.status`).** Cleaner to read, but every formula, the adapter schema and the Cypher export change shape; splitting ids keeps the flat adapter.
- **Keep `account_id`.** Fewer renames, but the entity is called Customer everywhere else and the CEL says `customer_id`.

**Consequences:**
- Adapter schema 1.1: a mapping may name its `dataset`, the template emits one row per (field, dataset) for shared fields, and `datasets` maps each logical table to a warehouse table.
- Snapshot datasets used with flow semantics (deals closed, invoices issued, projects completed) carry explicit `in_period(date)` filters in their formulas.
- Datasets not yet in `ontology.entities` (incident, deployment, requisition, project milestone and others) are candidates for promotion; the graph still shows the original 15 entities.

---

## [2026-10-12] Gross Margin's COGS is infrastructure only; canonical GM equals GM-M
**Decision:** `cogs` means cost with `cost_function = 'infrastructure'` (hosting, compute, payment processing, delivery software). The canonical Gross Margin equals the Market form. The Operating form (contribution margin) subtracts support, success engineering, implementation and onboarding on top, which is where those human delivery costs belong in GASP. Related: Deferred Revenue is one balance metric (cumulative billed minus cumulative recognised; Finance stubs to RevOps), Burn Rate is net cash delta per month, and MTTR runs from incident start.

**Context:** The canon had three incompatible COGS bases: the Include block put Support and CS in COGS, GM-M restricted COGS to infrastructure, and GM-O subtracted Support and CS again, double counting them. LTV, CAC Payback and Operating Margin inherit Gross Margin, so unit economics were ambiguous.

**Alternatives considered:**
- **Fully burdened COGS (Support and CS included) as canonical.** Matches some companies' statements but makes GM-O double count and leaves no form that matches investor benchmarks.

**Consequences:**
- The two forms reconcile exactly through the stated bridge.
- Companies that allocate Support and CS to COGS in their statements report that figure as GM-O.

---

## [2026-10-12] Canonical formulas get a small grammar and their own file
**Decision:** Metric formulas are written in a constrained expression grammar (`gasp-wiki-mcp/src/formula.ts`) and stored in `standard/formulas.json`, keyed by formula id (graph node id when the metric has one, else slug with underscores). The grammar covers arithmetic over `metric.` refs, aggregates over `field.` refs with `where` filters, `at period_start|period_end` snapshots, `lag(expr, n unit)` and `over cohort(key, point)`. Ratios are unscaled and each entry carries a `unit`. O/M forms and named variants (Adjusted NRR) sit beside the main formula. Metrics with no single formula carry `notComputable` with a reason.

**Context:** The Ossie interop spec needs a metric compiler (GASP canon → Ossie `metrics[]`). `structuredFormulas` in `ontology.json` covers 60 of 300 metrics, its `expression` values are prose ("QoQ ARR growth / Prior quarter S&M spend") and several input lists were wrong (NRR, GRR and Revenue Churn Rate omitted Beginning MRR; Rule of 40 used MRR Growth and Operating Margin where the canon says ARR growth and EBITDA margin). None of it could be compiled.

**Alternatives considered:**
- **JSON expression trees.** Unambiguous, but verbose and hard to review or author at 300-metric scale.
- **SQL strings.** Dialect-bound, and they would tie the canon to a table layout before any warehouse exists.
- **Extend `structuredFormulas` in place.** Keyed by graph node id, so the 240 metrics outside the graph had nowhere to go.

**Consequences:**
- `test/formulas-data.test.ts` fails if any expression does not parse, references an unknown field or metric, nests aggregates, puts fields outside aggregates, forms a cycle, or disagrees with `structuredFormulas` on metric inputs and polarity (subtracted and denominator inputs are negative). Input roles become derivable from the formula; `structuredFormulas` stays as the traversal input until it can be generated from `formulas.json`.
- `cohort` restricts every aggregate in the formula, including those inside referenced metrics, so NRR and GRR keep their component form and the traversal edges that go with it. `lag` and `cohort` mark the metrics that need a staged dataset in Ossie, which is the boundary for upstream proposal P2.
- Formulas may only use the canonical field vocabulary. Missing fields are proposed and added centrally, not invented per metric.
- All 300 metrics are covered (287 entries; 268 formulas, 19 `notComputable`). NRR-M, ARR-M and LTV-O are partial because the ATL movement tags and contribution margin are not canonical fields yet.
- Encoding all metrics added three grammar rules: date subtraction yields elapsed days (unit conversion is explicit), a `period_days` constant, and a `percentile(expr, p)` aggregate (latency is canonically P95). The alternative for durations, a pre-computed duration field per metric, would have added ~17 fields that are just differences of existing dates.
- The field vocabulary grew from 198 to 273. 20 `structuredFormulas` entries were corrected where the canon disagreed; the stale inputs dropped were "drives" relationships, which stay as edges in `relationships.json`.

---

## [2026-09-28] MCP emits canonical URLs; glossary terms get both a fallback and a dedicated tool
**Decision:** Every MCP result that names a metric or definition carries its gaspwiki.com URL, built in one place (`gasp-wiki-mcp/src/urls.ts`) that mirrors the frontend routes. Glossary terms are reachable two ways: `lookup_metric` falls back to definitions when no metric matches, and a new `lookup_definition` tool looks up terms directly. Both share `findDefinition()` in the loader.

**Context:** A user reported 404s for signal type, sensitivity tier, access scope and metric owner. The pages existed. The MCP returned the definitions without links, so agents constructed URLs themselves and guessed wrong. Before the 2026-09-06 soft-404 fix those guesses silently returned the homepage.

**Alternatives considered:**
- **Fallback only.** Fixes the path agents actually take (they reach for `lookup_metric` first) without a new tool, but a term that shares a name with a metric is then only reachable through `search`.
- **`lookup_definition` only.** Cleaner single-purpose tools, but agents that call `lookup_metric("Signal Type")` still hit "not found" and go back to guessing.
- **Store URLs in `standard-data.json`.** Rejected: URLs are derived from routing, and computing them at output time keeps older bundled or remote data working.

**Consequences:**
- `test/urls.test.ts` fails if any emitted URL is not a real route. New frontend routes need mirroring in `urls.ts`.
- Tool count goes to 12; site copy and docs updated.
- `lookup_metric` output shape varies (metric or definition). The definition form is labelled `**Type:** Definition` so agents can tell them apart.
- Same release: metric → graph node id resolution moved to one function (`metricNodeId`) backed by `metric-links.ts`, the existing tested node → page map, instead of four slug-prefix guesses. Label matching was tried and rejected: 5 nodes matched nothing and 5 matched several records (`arr` also matched ARR per CSM). This makes `metric-links.ts` an MCP input, not only a website file.

---

## [2026-09-06] Homepage hero is an ambient, responsive network field, not a diagram
**Decision:** Replace the decorative hero network with a canvas-rendered field: drifting nodes in depth layers, proximity edges, spontaneous signals that hop along edges and dim as they spread, and a cursor that acts as a physical presence (pull with momentum, velocity wake, movement-seeded firings, click pulse). Monochrome ink for structure, accent only for activity. It thins behind the copy so the headline stays legible. Component: `src/components/HeroField.astro`.

**Context:** The previous hero was a hand-placed lattice of anonymous dots at 7 percent opacity behind a grid, with bezier edges swaying on sine waves and a whole-layer parallax drift. The concept (a living network behind the thesis) was right; the execution was faint, wobbly and barely responsive.

A first replacement rendered the real GASP TWIN Core graph, labelled and valued, with live propagation from the simulator engine. It was technically sound and was rejected within a minute of viewing: "an insanely literal cluster of meaningful things" where the brief wanted a feeling. Lesson recorded: when a client says a hero is "conceptually right", keep the concept and fix the execution. The literal graph belongs in the relationship explorer and the World Modifier, which already exist one click away.

**Alternatives considered:**
- **Literal graph as the hero.** Built, rejected. See above.
- **SVG DOM animation.** Rejected: a few hundred nodes with per-frame edge recomputation is a canvas job. The previous SVG version could only afford 32 nodes.
- **WebGL.** Not needed at this density; 2D canvas with a grid hash holds 60fps at 280 nodes and stays readable for the next person.
- **Constant busyness.** Rejected in favour of calm drift with occasional bursts and cursor-driven activity, so the field reads as attentive rather than noisy.

**Rationale:** The page's job in the first viewport is to make a claim and to feel alive and precise while making it. An abstract field that responds instantly to the visitor communicates "on top of the tech" better than a diagram the visitor has to read.

**Consequences:**
- `src/lib/twin-model.ts` (extracted for the rejected graph hero) stays: the simulator imports it and the consistency tests read it. It is the single source for the Core model.
- `HeroGraph.astro` is unused and slated for deletion (TODO).
- DESIGN.md hero pattern documents the field's rules and tunables.
- The field is decorative to assistive technology (`aria-hidden`) and inert under reduced motion.

---

## [2026-09-06] Crawlability, SEO/GEO, Lighthouse and WCAG 2.1 AA hardening
**Decision:** Treat search engines, AI crawlers and assistive technology as first-class consumers of gaspwiki.com and encode the requirements as tests rather than as a one-off audit. Concretely: a real 404 page, server-side redirects for `/sitemap.xml` and `/v1`, a sitemap with git-derived `lastmod` that excludes noindex pages, `llms-full.txt` generated from `/standard/` at build time, Organization/WebSite/TechArticle/DefinedTerm/FAQPage structured data on every page, security and immutable-cache headers, font preloading, removal of the unused Tailwind typography plugin, a WCAG 2.1 AA token palette in both themes, a public accessibility statement at `/accessibility`, and a `site-quality.test.ts` suite plus `npm run audit` (Lighthouse) so none of it regresses.

**Context:** The live site returned the homepage with a 200 for every unknown path, including `/sitemap.xml` and `/llms-full.txt`, so search consoles saw HTML where they expected XML. Cloudflare's "Managed robots.txt" was prepending `Disallow: /` for GPTBot, ClaudeBot, CCBot, Google-Extended and others, directly contradicting the goal of being the reference AI agents cite. Lighthouse baseline on mobile was 91 to 98 performance, 93 to 100 accessibility, 82 best practices and 92 SEO, with contrast failures on the homepage tiles, muted text at 60 percent opacity around 2.7:1, success and warning tokens as text at 3.3:1 and 3.2:1, an invalid `<dl>`, and in-text links distinguished by colour only. The EU-facing bar is WCAG 2.1 AA via EN 301 549 and the European Accessibility Act.

**Alternatives considered:**
- **Inline all CSS (`inlineStylesheets: 'always'`) to kill render-blocking.** Rejected. 128KB of CSS was the real problem; 49KB of it was the `@tailwindcss/typography` `.prose` rules that nothing on the site uses (the site has its own `prose-custom`). Dropping the plugin removes the cost without giving up cross-page CSS caching.
- **Leave design tokens alone and fix contrast per component.** Rejected after the user approved token changes. Per-component overrides would have left the root cause (a muted-fg of `#64748b` that fails on the muted surface, a success green that fails under white text) for the next page to rediscover.
- **Keep one accent blue in dark mode.** Not possible: no blue reads as link text on `#1e293b` at 4.5:1 while also carrying white text at 4.5:1. Dark accent lightens to `#60a5fa` with a dark-ink foreground. Same rule applied to category and signal badge colours (700-series light, 400-series dark, text flips via `--color-category-fg`).
- **`article:modified_time` from the build date.** Rejected as a false freshness signal. Dates now come from the last git commit touching a page's source files (`src/utils/last-modified.ts`), with an mtime fallback for uncommitted files. Cloudflare Pages builds have no git history (the first deploy shipped zero `lastmod` entries), so `npm run generate` persists the dates to a committed `src/data/source-dates.json` that hosted builds read back.
- **Index the `/test` quiz page.** Rejected: it renders entirely client-side, so it is a thin page to a crawler. Marked noindex and excluded from the sitemap. The `/v1` redirect stub is likewise excluded and served as a 301 via `_redirects`.
- **A strict script-src Content-Security-Policy.** Deferred. Astro's inline theme script and Cloudflare's injected challenge script would need hashes or nonces; the shipped CSP covers `frame-ancestors`, `base-uri`, `form-action` and `object-src`.

**Rationale:** Exposure is the sum of being crawlable, being citable and being usable. Each requirement here is cheap to keep true once a test asserts it and expensive to notice once it silently breaks, so the durable deliverable is the test suite and the audit script rather than the current scores.

**Consequences:**
- `test/site-quality.test.ts` runs in `npm test`. Token contrast and config checks always run; the built-output group (titles, descriptions, canonicals, one h1, JSON-LD, sitemap, 404, llms, dead internal links) runs when `dist/` exists. Run `npm run build` first for full coverage.
- `npm run audit` serves `dist/` and runs Lighthouse on representative pages (`--url` for the live site, `--desktop`, `--paths`). Exit code 1 if accessibility or SEO drop below 100.
- Cloudflare dashboard state is part of the deploy contract: managed robots.txt off, AI bot blocking off. Bot Fight Mode still injects `cdn-cgi/challenge-platform`, which is the only remaining Lighthouse best-practices deduction (deprecation warnings from that script).
- DESIGN.md token table updated. `text-warning-text` and `text-category-fg` are new Tailwind colours. Faded text (`opacity-*`, `/60`, `/40`) on accent, success or warning surfaces is now a documented no.
- `public/llms-full.txt` is generated and gitignored, like the rest of the derived content.
- `/accessibility` states partial conformance honestly: interactive graphs and dashboard charts have text equivalents but not full assistive-technology parity, and screen-reader testing by users has not yet happened.

---

## [2026-05-10] MCP traversal builds on canonical ontology, not the frontend simulator
**Decision:** The Phase 6 MCP traversal tools (`infer_drivers`, `explain_path`, `coverage_gap`) read directly from `standard/ontology.json` and `gasp-wiki-frontend/src/data/relationships.json` rather than sharing or extracting code from `gasp-wiki-frontend/src/lib/twin-propagation.ts`. Direction overrides are derived from `structuredFormulas[*].inputs[*].role` (denominator / subtrahend → flip), the MCP picked up 11 overrides automatically, vs. 4 hand-coded in the frontend. Edge attenuation buckets come from `entityRelationships.edgeTypeClassification` (5 buckets across 17 entity edge types). Inverse-correlation predicts edges that aren't derivable from formula structure (e.g. NPS predicts churn inversely) are captured by a new optional `inverse: true` property on edges in `relationships.json`, currently set on the two NPS predicts edges, with room to extend.

**Context:** Original Phase 6 plan (recorded earlier today) called for "lifting traversal logic into a shared module" between the frontend and MCP. While planning the implementation, the canonical layer turned out to already contain the structured representations the frontend's `EDGE_DIRECTION_OVERRIDES` table approximates by hand. This shifted the framing: the frontend's simulator is application-specific (curated 31-node Core subset, simulator-tuned attenuation values), while the MCP traversal needs to operate on the full 82-node canonical graph for agent use cases. They aren't variants of the same module, they're separate programs that happen to share an algorithm shape (BFS + per-edge attenuation + direction-override pass + reverse inference).

A subsequent verification pass (an Explore subagent re-checking the original "frontend overrides miss 5 cases" claim) corrected an overconfident framing: most of the supposedly-missed cases are `reduces` edges that flip automatically via edge type. The genuine canonical wins are (a) the 3 `component`-typed denominator overrides for ratio metrics (LTV:CAC, CAC Payback) and (b) future ratio metrics added to the standard pick up direction flips for free without touching MCP code. The genuine canonical loss, there is no formula representation for inverse-correlation `predicts` edges, is now closed by the new `inverse: true` schema field.

**Alternatives considered:**
- **Shared module via cross-package import.** Rejected: there's no monorepo workspace setup; cross-package imports between two npm-built packages don't have a clean path. The MCP must be standalone (it bundles its own data via `standard-data.json` and is published to npm), which makes "frontend imports MCP module" or vice versa awkward in dev *and* publish.
- **Duplicate `twin-propagation.ts` into MCP with a parity consistency test.** Was the working plan after rejecting cross-package imports. Rejected once we noticed the canonical layer already had the data: parity-with-the-simulator turned out to be the wrong invariant. Parity-with-canonical is the right one, and that's enforced by the MCP test suite + the new "every `inverse: true` edge that the simulator traverses must have a matching override" cross-check.
- **Hardcode the same `EDGE_DIRECTION_OVERRIDES` table inside `gasp-wiki-mcp/src/traversal.ts`.** Pragmatic but reintroduces the duplicate-knowledge problem and silently scales worse, every new ratio metric requires a code change in two places, and inverse-correlation cases stay hardcoded with no canonical pointer.
- **Skip the inverse-predicts case for now.** Rejected: the case exists today (NPS), and silently propagating the wrong direction in `infer_drivers` would erode trust in the tool. Adding `inverse: true` was a small canonical schema addition that closed the gap without forcing the frontend to migrate.

**Rationale:** Canonical data is the right home for any rule that's a property of the standard rather than a property of one application. Denominator direction flips are formula structure (canonical). Edge classifications are graph structure (canonical). Inverse-correlation predicts edges are real-world judgments about leading-indicator polarity (canonical, now via the new `inverse` flag). The frontend simulator's curated subset, hand-tuned attenuation, and demo-specific sliders are application-specific and should stay in the frontend. Two small programs reading the same canonical files are easier to keep aligned than one shared module trying to serve two different graph shapes.

**Consequences:**
- `RelationshipEdge.inverse?: boolean` is now part of the MCP type surface and the `relationships.json` schema. Two edges currently use it (`nps → logo_churn_rate`, `nps → churned_mrr`). Future inverse-correlation cases extend the same field rather than a TypeScript constants table.
- The frontend's `EDGE_DIRECTION_OVERRIDES` is intentionally NOT migrated. The simulator's CORE_EDGES is hand-curated and doesn't read from `relationships.json` at runtime; refactoring it is bigger than this phase. Instead, a new `consistency.test.ts` cross-check asserts every `inverse:true` edge that the simulator traverses also appears in `EDGE_DIRECTION_OVERRIDES`, so the two can't silently diverge.
- The MCP traversal automatically handles new ratio metrics added to `structuredFormulas`. No code change required as long as inputs are tagged with the right `role`.
- Memory note: when extending the MCP, default to deriving from canonical files first, hardcoding second. See feedback memory `feedback_mcp_canonical_data.md` for the rule and its caveats (not every override is derivable; verify case-by-case).
- The `coverage_gap` "Core 8 returns zero gaps" sanity check from the original ADR was reframed during implementation. Core 8 has real one-hop upstream gaps (Net New MRR feeds MRR, etc.), so a strict zero-gap test there would fail. The shipped test instead asserts zero gaps when *all* metric ids are passed, a degenerate but real well-formedness check, plus targeted assertions on small sets that exercise the function without claiming false-zero invariants.

---

## [2026-05-10] Add `infer_drivers`, `explain_path` and `coverage_gap` to the MCP server
**Decision:** Build three new MCP tools that expose graph-traversal reasoning to agents. All three return objects built from the same primitives (`id`, `path` with edge classifications and attenuation, `direction`, `score`) so an LLM can compose them across workflows:
1. `infer_drivers(metric, direction)`, given an observed movement on a metric (e.g. "ARR is down"), return a ranked list of upstream metric candidates whose movement would be consistent with that outcome. Output is candidate IDs + direction (up/down) + attenuation score (0.0 to 1.0) + the path that produced the rank. No projected magnitudes. Serves the diagnostic use case.
2. `explain_path(from, to)`, return the edge chain (or chains) between two metrics with the operational classification of each step (structural / lifecycle / behavioral / assignment / generative) so an agent can narrate "how X reaches Y." Serves the exploration use case.
3. `coverage_gap(metric_set)`, given a set of metrics the user is tracking, return three sets: upstream-missing (metrics that feed the set but aren't in it), downstream-missing (metrics the set feeds that aren't tracked), disconnected (in-graph metrics with no path to/from the set). Serves the audit/coverage use case.

**Context:** The TWIN Modifier (`/v1/twin-modifier`, Phases 1 to 4 shipped) codified domain knowledge that wasn't accessible elsewhere, which graph edges propagate, attenuation factors per edge type (component 0.9, drives/reduces 0.75, predicts 0.6), denominator-direction overrides for ratio metrics (LTV:CAC, CAC Payback), and a reverse-inference pass that goes from "metric X moved" back to "which upstream things could explain it." This logic currently lives only in `twin-propagation.ts` and is consumed only by the website. The MCP server today exposes 8 lookup-style tools (`lookup_metric`, `get_formula`, `get_relationships`, etc.) but has no traversal-reasoning verbs. Agents asking root-cause-style questions ("ARR slowed; what could explain it?"), exploration questions ("how does Win Rate eventually affect FCF?") or coverage questions ("we track these 8 metrics, what important ones are we missing?") have to assemble traversal logic ad-hoc from formulas, which produces worse answers than graph-aware tools.

The three tools deliberately serve three distinct, equally important use cases, diagnosis, exploration and coverage, without prescribing which one a user should be in. Output emphasis differs by tool but the underlying primitives are shared so an LLM can chain calls (e.g. `infer_drivers` → pick a candidate → `explain_path` to scrutinize the chain → `coverage_gap` to ask whether the candidate is even being measured).

**Alternatives considered:**
- **Status quo (do nothing).** Agents continue reasoning from static lookups + chain-of-thought. Rejected: traversal reasoning is the bit MCP genuinely can't do today, and chain-of-thought handling of denominator-flips and edge-type attenuation is consistently weak.
- **Build only `infer_drivers` + `explain_path` (the original two-tool scope from the first draft of this record).** Rejected once we worked through the three-use-case framing, diagnosis, exploration and coverage are equally valuable, and "infer_drivers kind of covers coverage" was hand-waving. A dedicated `coverage_gap` keeps each tool's contract small and matches what users actually do.
- **Build `simulate_change` as a fourth tool (forward propagation with magnitudes).** Rejected, not deferred. The TWIN Modifier (`/v1/twin-modifier`) already serves counterfactual reasoning visually, a richer experience than any MCP response could be. The MCP server's distinct value is the things visual simulation doesn't do well: ranking, set operations and narrative explanation. Adding a forward-numeric tool would mostly duplicate the simulator's job in a poorer format AND carry the magnitude-misuse risk we already declined. It would also create cognitive overhead for the calling LLM ("should I use simulate_change or infer_drivers?"). Counterfactual reasoning belongs on the website. The MCP fills the non-visual gap.
- **Return full numeric projections from `infer_drivers`.** Rejected: forecasting-misuse risk. Attenuation scores let agents sort/filter without inventing dollar magnitudes.
- **Single composable `traverse(metric, options)` tool with parameters that switch behavior.** Rejected: three named tools with sharply distinct verbs (diagnose / explain / audit) are easier for an LLM to pick between than one tool with overloaded parameters.

**Rationale:** Three workflows, three tools, one output principle: tools return *structure* (paths with edge classifications and attenuation), users (or their agents) do *judgment*. Every output shows its work, full ranked list, per-candidate path, no top-1 verdicts, no relabelled-attenuation-as-confidence. The tools are composable so a user can chain across workflows rather than getting handed packaged answers. The traversal logic already exists in `twin-propagation.ts`; the marginal cost of shipping three coordinated tools that share that logic is small relative to the agent-task value.

**Consequences:**
- Lift `twin-propagation.ts` traversal logic out of `gasp-wiki-frontend/src/lib/` into a shared module the MCP server can import. Cleanest path is a new `gasp-wiki-mcp/src/traversal.ts` (canonical source) and have the frontend import from there too via the build, OR duplicate carefully and add a consistency test asserting parity. Decide at implementation time.
- Common output schema across all three tools, a small shared type for `TraversalCandidate` so the LLM consuming the response gets predictable shape across calls. Document this once in the MCP README and link to it from each tool's description.
- MCP version bump (likely v1.8.0, additive, three tools means tool count goes from 8 to 11). Update `gasp-wiki-mcp/README.md`, `tools.astro`, `digital-twin.astro`, and any homepage copy that quotes the tool count.
- New consistency-test responsibilities: (a) every metric in `relationships.json` must be reachable as source or target of at least one valid traversal, otherwise `infer_drivers` returns empty for it; (b) `coverage_gap` against the full Core 8 must return zero gaps (sanity check); (c) `explain_path` must always return at least one chain for any pair of connected metrics. Add to `consistency.test.ts`.
- Output framing enforced at the tool description level (in `gasp-wiki-mcp/src/index.ts`), call out "structural reasoning, not numeric forecasting" in every tool description so agents are oriented before they use it. Document in `tools.astro` and `digital-twin.astro`.
- Tool descriptions emphasize composability: "use `infer_drivers` to pick candidates, then `explain_path` to scrutinize a chain, then `coverage_gap` to check whether it's measured." Helps LLMs pick the right tool for each step.
- Watch for: agents using `infer_drivers` outputs as if they were forecasts despite framing. If we see that, add a more explicit caveat to the response payload itself (e.g. an `_advisory` field).
- Counterfactual / "what if" reasoning is explicitly out of MCP scope, direct that workflow at the TWIN Modifier instead. Cross-link from MCP tool descriptions where helpful.

---
