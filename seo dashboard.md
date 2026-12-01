# SEO dashboard and article comments

A plain-language list of the features added for the editorial team and for readers. This covers the search dashboard inside the admin, the Google Search Console figures that feed it, and the comment area on each article.

The site this describes is Tech Dossier. The Search Console property is the domain property for techdossier.org.

---

## Where the team works

Two screens sit in the admin navigation.

**SEO dashboard** is the report. It shows search performance, publishing activity, and content checks in one place.

**SEO management** is the setup screen. It connects Google, checks whether Search Console has published numbers yet, turns dashboard sections on or off, and is where off-site promotion is logged.

Section switches apply to every admin user. A section that is turned off disappears from the dashboard and is left out of downloads.

---

## Connecting Google Search Console

The management screen shows whether Google is connected.

- **Connected** means an account that can read the property is linked, and it shows since when.
- **Not connected** means the site is ready to link an account, and the team can connect one that has access to the property.
- **Not configured** means the connection cannot be started yet.

The team can reconnect Google at any time. A failed or expired connection is explained on the screen, and connecting again replaces it.

**Check for data** asks Search Console whether final numbers exist yet. The screen then shows the last time numbers were fetched and the newest date Search Console has finalized. A new property can take about a week before any performance numbers exist. Until then the dashboard does not pretend the site had zero clicks.

The property shown is the domain property for the site. Performance numbers always belong to that property.

---

## Choosing what the report covers

At the top of the dashboard the team can change two things, then refresh.

**Date range**

- Last 7 days
- Last 28 days
- Last 90 days
- Last 16 months, which is as far back as Search Console keeps

**Search type**

- Web
- Image
- Video
- News
- Discover
- Google News

Changing either one loads that view. **Refresh from Google** pulls a new copy. If Google cannot be reached, the numbers already on screen stay in place and the dashboard says so.

Search Console dates are Pacific Time. Final numbers trail the calendar by a few days. Days Google has not published yet are left off the charts, and the dashboard says which dates are still unpublished. If the chosen range starts earlier than Search Console can provide, the report begins at the earliest date Google still has.

A short jump menu lets the team move to any section that is turned on.

---

## Search performance

This is the Search Console view for the chosen range and search type. It names the property, the dates requested, and when the numbers were last fetched.

Four totals sit at the top when Search Console returned them:

- **Clicks** — visits that came from a search result
- **Impressions** — times a result was shown
- **CTR** — the share of those impressions that became a click
- **Average position** — the typical place in the results

Three charts follow the same dates: clicks, impressions, and position, one point per day.

If Search Console has no finalized data for the range, the dashboard explains that. An empty range is not shown as a report of zero clicks.

---

## Queries people searched

A table of the search phrases Google returned for the range. Each row has clicks, impressions, click-through rate, and average position. Columns can be sorted.

These are the top phrases Google sent back. Adding the rows together will not equal the totals above, because the totals cover the whole property and the table is only the top of the list.

---

## Countries

The same four figures, grouped by the country where the impression was seen. Country names are shown in full. Columns can be sorted.

---

## Devices

The same four figures for desktop, mobile, and tablet. Each device also shows its share of impressions, with a bar so the split is easy to see. Columns can be sorted.

---

## Sitemaps Google has recorded

A list of the sitemaps Search Console has on file for the property. This is Google’s record, separate from whether the sitemap file itself is on the site.

For each sitemap the table shows:

- The path
- When Google last downloaded it
- How many errors Google reported
- How many warnings Google reported

The list can be sorted. If any sitemap has errors, the section says how many. If Google’s list could not be read, that is stated on its own and is not treated as a missing file. If Google has no sitemaps on record, the section says so.

---

## Top performing articles

Article pages that appear among the top pages Google returned for the range, with clicks, impressions, click-through rate, and position. Each title links through to the article.

This is not a ranking of every article. It is only the article addresses inside the top pages Google returned.

If the single highest-click address in the range is not an article, the dashboard says what that address was and how many clicks it had, then still lists only articles below it.

---

## Blog count per month

How many articles were published in the content system, grouped by month, with a bar for each month. This is a publishing count. It is not search traffic, and it does not change when the Search Console date range changes.

---

## Keywords saved on each article

Each article can store the editorial keywords the team is writing for. Those keywords are listed on the dashboard under the article title, and each title opens that article for editing.

Articles with no keywords saved are listed separately, so gaps are visible.

These keywords are the team’s own notes. They are not the queries people typed into Google.

---

## Article details used in search results

A check of published articles against the details a search result is expected to carry. It is a content check inside the dashboard. It is not Google’s own validation.

An article is listed when any of these is true:

- It has no description, so the search result has nothing to summarize
- It has no article image, so the result falls back to the site image
- The headline is long enough that search results shorten it
- It has no named author, so the publication is used as the author instead

Each row names the article and the notes that apply, and the title opens the article for editing. If nothing is missing, the section says so.

---

## Files on the live site

A check of four public addresses on the live site:

- The file that tells search engines what they may crawl
- The sitemap
- The file written for answer engines
- The file written for automated agents

Each address is marked as one of:

- **Present** — the file is there and looks like the right kind of file
- **Missing** — the address was not found
- **Redirected** — the address sends the visitor somewhere else, which is not counted as present
- **Unexpected** — the address answered, but not with the expected file
- **Unreachable** — the check could not reach the address, which is not the same as missing

The section shows when the check was made. A redirect or a failed check is called out so it is not mistaken for a healthy file.

---

## SEO fields not filled

Published articles and pages that are still missing a search title, a search description, or a search image. Each row shows the document and which of those three is empty. The title opens the document for editing.

This follows the fields the team fills in for search results. It is separate from the keyword list and from the article-detail check above.

---

## Outreach

A log of promotion that happened off the site: a post on another platform that points back to an article. The dashboard lists the latest entries with the date, the platform, the linked article, the address of the outside post, and any notes. The total number of entries is shown even when the table itself is the latest set.

New entries are added on SEO management, not on the dashboard. The form asks for:

- Platform: Tumblr, a forum discussion, Pinterest, LinkedIn, Facebook, Instagram, YouTube, or Other
- Date
- The article it belongs to, if any. Choosing an article fills in this site’s page address, which can still be edited before saving
- A short title
- The address of the outside post, which is required
- Notes

After saving, the entry appears on the dashboard. The log is written by the team. It is not Search Console data.

---

## Downloads

The current dashboard view can be downloaded as an Excel workbook or as a PDF.

The file follows the range and search type on screen, and it includes only the sections that are turned on. Search performance, queries, countries, devices, sitemaps, and top articles follow that range. Publishing counts, keywords, article-detail notes, missing search fields, live-file checks, and outreach do not. They describe the site as it is, not the Search Console window.

The download opens with a short summary: when it was made, the property, the search type, the dates requested, the last finalized date, and any note about the data.

---

## Leave a comment

Every article page ends with a comments area.

### What readers see

Published comments appear under the article, oldest first within the set on the page. Each one shows the commenter’s name, the date and time, and the comment. If there are none yet, the page says “Be the first to comment.” If an article has more than the latest hundred, the page says it is showing the latest hundred.

### What readers submit

The form is titled **Leave a comment**. It asks for:

- **Name**, which is required and is the name that will be published
- **Email**, which is optional on its own
- **Phone**, which is optional on its own
- **Comment**, which is required

An email or a phone number is required, so the team can reach the person. Either one is enough. Both stay with the editorial team. They are never shown on the article.

The comment can be up to 100 words. A counter shows the word count as the reader types, and it is marked once the comment goes over the limit. A comment can include at most two links.

The form explains this before the reader sends it: the name and the comment are published only after approval, and the email or phone stays private.

### After they send it

The reader sees a thank-you that says the comment is waiting for approval, and a button to leave another comment. The comment does not appear on the article until an editor approves it.

### What editors do

Comments are reviewed in the admin. Each one is tied to its article and starts as **Pending**. The team can set it to **Approved** or **Rejected**.

- Approved comments appear on the article.
- Pending and rejected comments stay hidden.
- The list in the admin shows the name, the article, the status, and when it arrived.
- Email and phone are visible to the team only.

If an article is deleted, its comments are removed with it.

### What the form will not accept

The form protects the article without asking the reader to solve a puzzle.

- A name is required, up to a reasonable length.
- The comment cannot be empty, cannot run past 100 words, and cannot carry more than two links.
- The email must look like an email if one is entered. The phone must look like a phone number if one is entered.
- The same comment cannot be sent twice.
- A reader who sends several comments on one article in a short time is asked to wait.
- A burst of comments from the same network is slowed down.
- A form that has been left open too long asks the reader to refresh and try again.
- A comment sent too quickly after the page opened is asked to wait a moment.
- Comments can only be sent from the article page itself.
- An article that is not open for comments does not take new ones.
- Automated submissions are ignored and are not stored.
