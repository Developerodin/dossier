import { dateLabel } from './dates'
import { formatCtr, formatInt, formatPosition, formatWhen } from './format'
import { SEARCH_TYPE_LABELS, type DashboardData, type MetricRow } from './types'

const metricHead = ['Label', 'Clicks', 'Impressions', 'CTR', 'Position']

const metricRows = (rows: MetricRow[]) =>
  rows.map((row) => [
    row.label,
    formatInt(row.clicks),
    formatInt(row.impressions),
    formatCtr(row.ctr),
    formatPosition(row.position),
  ])

type Sheet = { name: string; rows: string[][] }

const sheet = (name: string, rows: string[][]): Sheet => ({ name, rows })

const coverRows = (data: DashboardData) => {
  const gsc = data.gsc
  const rows = [
    ['SEO report'],
    ['Generated', formatWhen(data.generatedAt)],
    ['Timezone', 'Search Console dates are Pacific Time.'],
    [
      'Note',
      'Query, page, country, and device tables are the top rows Google returned. Adding them up will not match the totals.',
    ],
  ]
  if (gsc) {
    rows.push(
      ['Property', gsc.property],
      ['Search type', SEARCH_TYPE_LABELS[gsc.searchType]],
      ['Requested range', `${gsc.requestedStart} to ${gsc.requestedEnd}`],
      ['Final data through', gsc.finalThrough || 'Not published'],
      ['Fetched', formatWhen(gsc.fetchedAt)],
      ['Status', gsc.message || gsc.status],
    )
  }
  rows.push(['', ''])
  rows.push([
    'CMS sections',
    'Blog counts, keywords, schema, missing fields, files, and outreach are not filtered by the Search Console range.',
  ])
  return rows
}

export const workbookSheets = (data: DashboardData): Sheet[] => {
  const sheets: Sheet[] = [sheet('Summary', coverRows(data))]
  const { sections, gsc } = data

  if (sections.showSearchConsole && gsc) {
    const rows: string[][] = [['Search Console performance'], [gsc.message || '']]
    if (gsc.totals) {
      rows.push(
        [],
        ['Totals', 'Value'],
        ['Clicks', formatInt(gsc.totals.clicks)],
        ['Impressions', formatInt(gsc.totals.impressions)],
        ['CTR', formatCtr(gsc.totals.ctr)],
        ['Average position', formatPosition(gsc.totals.position)],
      )
    } else {
      rows.push([], ['Totals were not returned for this range.'])
    }
    rows.push([], ['Date', 'Clicks', 'Impressions', 'CTR', 'Position'])
    for (const point of gsc.byDate) {
      rows.push([
        point.date,
        formatInt(point.clicks),
        formatInt(point.impressions),
        formatCtr(point.ctr),
        formatPosition(point.position),
      ])
    }
    rows.push([], ['Queries'], metricHead, ...metricRows(gsc.queries))
    rows.push([], ['Countries'], metricHead, ...metricRows(gsc.countries))
    rows.push([], ['Devices'], metricHead, ...metricRows(gsc.devices))
    rows.push([], ['Sitemaps Google has recorded'])
    if (gsc.sitemapError) rows.push([gsc.sitemapError])
    rows.push(['Path', 'Last downloaded', 'Errors', 'Warnings', 'Pending'])
    if (!gsc.sitemaps.length && !gsc.sitemapError) {
      rows.push(['Google has no sitemaps recorded for this property.'])
    }
    for (const sitemap of gsc.sitemaps) {
      rows.push([
        sitemap.path,
        sitemap.lastDownloaded ? dateLabel(sitemap.lastDownloaded) : '—',
        String(sitemap.errors),
        String(sitemap.warnings),
        sitemap.pending ? 'Yes' : 'No',
      ])
    }
    sheets.push(sheet('Search Console', rows))
  }

  if (sections.showTopArticles && gsc) {
    const rows: string[][] = [
      ['Top performing articles'],
      [
        `Article URLs among the top ${gsc.pageRowLimit} pages Google returned. This is not a ranking of every article.`,
      ],
    ]
    if (gsc.highestClick && !gsc.highestClick.isArticle) {
      rows.push([
        `Highest-click URL in this range is ${gsc.highestClick.url} (${formatInt(gsc.highestClick.clicks)} clicks). The list below is only article URLs.`,
      ])
    }
    rows.push(['Title', 'URL', 'Clicks', 'Impressions', 'CTR', 'Position'])
    if (!gsc.topArticles.length) rows.push(['No article URLs were in the top pages Google returned.'])
    for (const article of gsc.topArticles) {
      rows.push([
        article.title,
        article.url,
        formatInt(article.clicks),
        formatInt(article.impressions),
        formatCtr(article.ctr),
        formatPosition(article.position),
      ])
    }
    sheets.push(sheet('Top articles', rows))
  }

  if (sections.showBlogCount && data.blogCount) {
    const rows: string[][] = [
      ['Blog count per month'],
      ['Published in the CMS, by month. This is not search traffic.'],
      ['Month', 'Posts'],
    ]
    if (!data.blogCount.length) rows.push(['No published posts.'])
    for (const month of data.blogCount) rows.push([month.label, String(month.count)])
    sheets.push(sheet('Blog count', rows))
  }

  if (sections.showKeywords && data.keywords && data.keywordsMissing) {
    const rows: string[][] = [
      ['Keywords used in each blog'],
      ['Keywords saved on the post. These are not Search Console queries.'],
      ['Title', 'Slug', 'Keywords'],
    ]
    for (const post of data.keywords) rows.push([post.title, post.slug, post.keywords.join(', ')])
    rows.push([], ['No keywords saved'])
    if (!data.keywordsMissing.length) rows.push(['Every published post has keywords saved.'])
    for (const post of data.keywordsMissing) rows.push([post.title, post.slug, 'No keywords saved'])
    sheets.push(sheet('Keywords', rows))
  }

  if (sections.showJsonLd && data.jsonLd) {
    const rows: string[][] = [
      ['JSON-LD'],
      ['Published posts whose generated NewsArticle schema is missing a recommended field.'],
      ['Title', 'Slug', 'Notes'],
    ]
    if (!data.jsonLd.length) rows.push(['No published posts are missing these fields.'])
    for (const post of data.jsonLd) rows.push([post.title, post.slug, post.issues.join(' ')])
    sheets.push(sheet('JSON-LD', rows))
  }

  if (sections.showFiles && data.files) {
    const rows: string[][] = [
      ['Files on https://techdossier.org'],
      ['Checked', formatWhen(data.files.checkedAt)],
      ['This is separate from the sitemaps Google has recorded.'],
      ['Path', 'State', 'Detail'],
    ]
    for (const file of data.files.results) rows.push([file.url, file.state, file.detail])
    sheets.push(sheet('Files', rows))
  }

  if (sections.showMissingSeo && data.missingSeo) {
    const rows: string[][] = [
      ['SEO fields not filled'],
      ['Published posts and pages missing a meta title, description, or image.'],
      ['Collection', 'Title', 'Slug', 'Missing'],
    ]
    if (!data.missingSeo.length) rows.push(['None.'])
    for (const row of data.missingSeo) {
      rows.push([row.collection, row.title, row.slug, row.missing.join(', ')])
    }
    sheets.push(sheet('Missing SEO', rows))
  }

  if (sections.showOutreach && data.outreach) {
    const rows: string[][] = [
      ['Outreach'],
      [`${data.outreach.total} entries. This export lists the latest ${data.outreach.rows.length}.`],
      ['Date', 'Platform', 'Linked post', 'Posted URL', 'Notes'],
    ]
    if (!data.outreach.rows.length) rows.push(['No outreach logged.'])
    for (const row of data.outreach.rows) {
      rows.push([
        row.date || '—',
        row.platformLabel,
        row.linkedTitle || '—',
        row.postedUrl,
        row.notes || '',
      ])
    }
    sheets.push(sheet('Outreach', rows))
  }

  return sheets
}

export const buildXlsx = async (data: DashboardData) => {
  const ExcelJS = (await import('exceljs')).default
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'dossier'
  for (const entry of workbookSheets(data)) {
    const worksheet = workbook.addWorksheet(entry.name.slice(0, 31))
    for (const row of entry.rows) worksheet.addRow(row)
    worksheet.columns.forEach((column) => {
      column.width = 28
    })
  }
  const buffer = await workbook.xlsx.writeBuffer()
  return Buffer.from(buffer)
}

const wrap = (text: string, width: number) => {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (next.length > width && current) {
      lines.push(current)
      current = word
    } else {
      current = next
    }
  }
  if (current) lines.push(current)
  return lines.length ? lines : ['']
}

export const buildPdf = async (data: DashboardData) => {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const margin = 48
  const pageWidth = 595
  const pageHeight = 842
  const lineHeight = 13
  let page = pdf.addPage([pageWidth, pageHeight])
  let y = pageHeight - margin

  const nextPage = () => {
    page = pdf.addPage([pageWidth, pageHeight])
    y = pageHeight - margin
  }

  const writeLine = (text: string, isBold = false) => {
    const used = isBold ? bold : font
    const lines = wrap(text.replace(/[^\t\n\r\x20-\x7E]/g, '?'), 92)
    for (const line of lines) {
      if (y < margin) nextPage()
      page.drawText(line, { x: margin, y, size: 10, font: used, color: rgb(0.1, 0.1, 0.1) })
      y -= lineHeight
    }
  }

  for (const entry of workbookSheets(data)) {
    writeLine(entry.name, true)
    for (const row of entry.rows) {
      const text = row.filter(Boolean).join('  |  ')
      if (!text) {
        y -= 6
        continue
      }
      if (text === entry.name) continue
      writeLine(text)
    }
    y -= lineHeight
  }

  return Buffer.from(await pdf.save())
}
