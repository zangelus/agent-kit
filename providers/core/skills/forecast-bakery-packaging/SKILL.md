---
name: forecast-bakery-packaging
description: Research regional demand occasions and produce an evidence-backed bakery product and packaging forecast. Use when planning bakery packaging around holidays, school cycles, seasons, cultural observances, or local events for a country and subdivision.
---

# Bakery Packaging Forecast

Build an editable first-pass forecast that connects regional demand occasions to bakery products and their primary packaging. Focus on packaging materials and formats, not ingredients or production recipes.

## Establish the forecast scope

Before researching, obtain these required inputs if the user has not already supplied them:

- country;
- first-level subdivision or the most relevant local sales region;
- forecast year;
- forecast window.

Ask only for missing inputs, preferably in one concise question. Use standard three-month calendar quarters:

- Q1: January 1-March 31;
- Q2: April 1-June 30;
- Q3: July 1-September 30;
- Q4: October 1-December 31.

Interpret phrases such as "first quarter" as calendar Q1 unless the user explicitly provides different fiscal-quarter dates. For a fiscal quarter, record the exact start and end dates rather than assuming they match the calendar.

Useful optional inputs include sales channel or retailer, warehouse/city coverage, historical unit sales, promotion calendar, existing SKU list, packaging bill of materials, supplier lead times, case packs, minimum order quantities, on-hand inventory, and forecast horizon or cutoff date. Continue without optional inputs and make their absence visible in the forecast.

Default to a Costco-first product discovery strategy unless the user names another retailer or assortment. Treat the retailer catalog as a market proxy, not as the bakery's confirmed assortment.

## Research and synthesis

Read [references/research-method.md](references/research-method.md) before conducting external research. Use current web research because calendars, school dates, retailer assortments, packaging rules, and product availability change.

Then:

1. Define the exact geography, dates, research cutoff, assumptions, and meaning of "forecast."
2. Research demand occasions within the period, including lead-in and tail dates that affect purchasing or packaging preparation.
3. Build a normalized Costco-first bakery product catalog for the market. Start with directly evidenced retailer products; add clearly labeled category-gap hypotheses only after those products.
4. Cross-reference each material occasion with plausible bakery demand, candidate products, and primary packaging formats.
5. Rank opportunities and identify a small portfolio of hero products and reusable packaging formats that covers the most meaningful occasions.
6. Separate evidence from inference. Explain confidence, contrary signals, overlaps, blind spots, and the operational data needed for a quantitative forecast.

Do not fabricate unit volumes, growth rates, precise package dimensions, material grades, or retailer availability. Without historical demand and operational inputs, produce a directional demand and packaging-priority forecast rather than false numerical precision. If sufficient baselines are supplied, show the formula, units, assumptions, and scenario ranges used for every quantitative estimate.

## Deliverables

Read [references/output-contract.md](references/output-contract.md) and create all three Markdown files it defines. Unless the user chooses another location, place them in:

`bakery-packaging-forecast/<country>-<region>-<year>-<period>/`

Use filesystem-safe lowercase slugs for the folder. Preserve existing files unless the user asked to refresh that forecast; if the destination conflicts, create a timestamped or otherwise distinct folder. Keep the files useful for later manual edits: use tables, explicit assumptions, adjacent citations, and stable product/category names.

Finish with a concise handoff naming the forecast scope, the strongest opportunities, the most reusable packaging formats, the largest uncertainties, and links to the three files.
