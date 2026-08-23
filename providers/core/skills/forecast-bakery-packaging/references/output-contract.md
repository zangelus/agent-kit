# Output contract

Create exactly these three core files in the forecast folder. Extra machine-readable or presentation files require a user request.

## `events.md`

Record:

1. **Scope and research cutoff** - country, region, year, exact start/end dates, period convention, sales channel, and access date.
2. **Method and inclusion rule** - what qualifies as a material demand occasion.
3. **Event calendar** - one row per occasion with:
   - date or date range;
   - preparation/lead window;
   - event or seasonal behavior;
   - type and geographic reach;
   - bakery demand mechanism;
   - candidate product families;
   - confidence;
   - adjacent citations.
4. **Overlap and boundary analysis** - clusters, collisions, and occasions just outside the window whose preparation affects it.
5. **Excluded or uncertain occasions** - plausible items omitted from the forecast and why.
6. **Source register** - source title, publisher, relevant date, access date, and URL.
7. **Analyst adjustment notes** - an intentionally editable section for local corrections.

Sort the main calendar chronologically. Distinguish exact, estimated, and not-yet-announced dates.

## `products.md`

Record:

1. **Catalog scope** - retailer, geography, research cutoff, and availability limitations.
2. **Costco-first evidenced assortment** - one row per normalized product with:
   - category and normalized product;
   - retailer product name;
   - evidence status;
   - pack count/size when verified;
   - observed package when verified;
   - seasonality or availability note;
   - adjacent citation.
3. **Category-gap hypotheses** - relevant products not verified in the local retailer catalog. Keep these separate from the evidenced assortment.
4. **Packaging-format map** - normalized product, observed or recommended format, material family, components, functional rationale, and confidence.
5. **Normalization and aliases** - merge spelling/name variants such as tuxedo cake versus chocolate mousse layer cake without losing source terminology.
6. **Coverage gaps and analyst notes** - missing local availability, package specifications, or business assortment data.

Order the evidenced assortment before hypotheses and sort each section by bakery category. Never label the catalog exhaustive.

## `forecast.md`

Record:

1. **Forecast statement** - scope, period, methodology, and whether it is directional or quantitative.
2. **Executive recommendation** - hero products, highest-priority occasions, most reusable packaging formats, and the core rationale.
3. **Dated opportunity calendar** - date/lead window, occasion, recommended products, recommended packaging, demand direction, confidence, and citations or links back to evidence.
4. **Product opportunity matrix** - each priority product with the five 1-5 score components, overall score, evidence status, and reasoning.
5. **Packaging requirements** - packaging family and format, products/events served, demand-priority band, likely ordering window, specification fields still required, and substitution/flexibility notes.
6. **Coverage portfolio** - the smallest practical set of products and package formats covering the most high-priority occasions; identify gaps it does not cover.
7. **Peak and overlap risks** - simultaneous events, shared packaging competition, cannibalization, and operational bottlenecks.
8. **Scenarios** - at least conservative, base, and upside narratives. Use quantities only when adequate baseline data exists.
9. **Blind spots and confidence** - unsupported assumptions, missing products, demographic limits, retailer availability limits, weather sensitivity, and low-confidence calls.
10. **Next data to collect** - prioritized inputs needed to convert the directional forecast into package-unit and purchase-order quantities.
11. **Analyst overrides and decision log** - editable changes with date, owner, rationale, and affected recommendation.

Use explicit labels for **Fact**, **Inference**, and **Assumption** wherever readers might otherwise confuse them. Cite facts; explain inferences; make assumptions editable.
