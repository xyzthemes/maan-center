// Structured-data helpers shared by the EN and AR blog article pages.

const DIRECTOR_NAME = String.raw`(?:(?:أسامة|اسامة|أسامه|اسامه)\s+(?:(?:أحمد|احمد)\s+)?مدبولي|Osama\s+(?:Ahmed\s+)?Madbou?o?ly)`
const DIRECTOR_NAME_RE = new RegExp(DIRECTOR_NAME, 'i')
// In the body a bare mention isn't authorship — require a byline.
const DIRECTOR_BYLINE_RE = new RegExp(String.raw`(?:[إا]عداد|بقلم|كتبه|تأليف|written by|prepared by)[\s:/\\-]*(?:(?:الدكتور|دكتور|د|Dr)\s*[./]?\s*)?${DIRECTOR_NAME}`, 'i')

// Many Arabic articles are published under `/blog/…`, so the route alone
// can't tell us the language — look at the headline's script instead.
export const maanArticleLanguage = (title: string): 'ar' | 'en' =>
  /[\u0600-\u06FF]/.test(title) ? 'ar' : 'en'

// Arabic posts have one public address, `/ar/blog/<slug>` (the English route
// renders the same row). Returns null for posts in a real EN/AR pair
// (`<slug>` + `ar-<slug>`) and for English posts.
export const maanArabicOnlyPath = (slug: string, title: string): string | null =>
  !slug.startsWith('ar-') && maanArticleLanguage(title) === 'ar' ? `/ar/blog/${slug}` : null

// Credit Dr. Osama only on articles that carry his name in the headline or
// summary, or a byline in the body. The rest stay attributed to the center.
export const isMaanDirectorArticle = (post: Pick<MaanPost, 'title' | 'description' | 'content' | 'seo'>): boolean => {
  const heading = [post.title, post.seo?.title, post.description, post.seo?.description].filter(Boolean).join(' ')
  const body = (post.content || '').replace(/<[^>]+>|&nbsp;/g, ' ')

  return DIRECTOR_NAME_RE.test(heading) || DIRECTOR_BYLINE_RE.test(body)
}

export const maanArticleAuthor = (byDirector: boolean, language: 'ar' | 'en') => byDirector
  ? {
      '@type': 'Person' as const,
      'name': language === 'ar' ? 'د. أسامة أحمد مدبولي' : 'Dr. Osama Madbooly',
      'url': 'https://osama-madbooly2.blogspot.com/p/dr-osama-madbooly.html',
      'sameAs': [
        'https://www.linkedin.com/in/osama-madbooly-88958432/',
        'https://orcid.org/0009-0000-8838-6435',
        'https://www.youtube.com/@osama.madbooly'
      ]
    }
  : {
      '@type': 'Organization' as const,
      'name': language === 'ar' ? 'مركز معاً للتربية الخاصة' : 'Maan Center for Special Education',
      'url': 'https://maan.center'
    }
