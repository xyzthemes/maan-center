<script setup lang="ts">
const route = useRoute()
const config = useRuntimeConfig()
const isArabic = computed(() => route.path.startsWith('/ar'))
const siteUrl = computed(() => String(config.public.siteUrl || 'http://127.0.0.1:3000').replace(/\/$/, ''))
const canonicalPath = computed(() => route.path.replace(/\/$/, '') || '/')
const pageUrl = computed(() => `${siteUrl.value}${canonicalPath.value}`)

const gaId = String(config.public.gaMeasurementId || '').trim()
const gscToken = String(config.public.gscVerification || '').trim()

updateSiteConfig({
  currentLocale: () => isArabic.value ? 'ar' : 'en'
})

const alternatePaths = computed(() => {
  const path = canonicalPath.value
  const withoutArPrefix = path.replace(/^\/ar(?=\/|$)/, '') || '/'

  if (path === '/' || path === '/ar') {
    return { en: '/', ar: '/ar' }
  }

  if (path === '/blog' || path === '/ar/blog') {
    return { en: '/blog', ar: '/ar/blog' }
  }

  if (path === '/contact' || path === '/ar/contact') {
    return { en: '/contact', ar: '/ar/contact' }
  }

  if (path === '/dashboard' || path === '/ar/dashboard') {
    return { en: '/dashboard', ar: '/ar/dashboard' }
  }

  if (path === '/dashboard/login' || path === '/ar/dashboard/login') {
    return { en: '/dashboard/login', ar: '/ar/dashboard/login' }
  }

  if (path.startsWith('/programs/')) {
    return { en: path, ar: `/ar${path}` }
  }

  if (path.startsWith('/ar/programs/')) {
    return { en: path.replace(/^\/ar/, ''), ar: path }
  }

  if (path === '/about-us' || path === '/ar/about-us') {
    return { en: '/about-us', ar: '/ar/about-us' }
  }

  if (path === '/connect' || path === '/ar/connect') {
    return { en: '/connect', ar: '/ar/connect' }
  }

  if (path.startsWith('/blog/')) {
    const slug = path.split('/').pop()

    return { en: path, ar: `/ar/blog/ar-${slug}` }
  }

  if (path.startsWith('/ar/blog/ar-')) {
    const slug = path.split('/').pop()?.replace(/^ar-/, '')

    return { en: `/blog/${slug}`, ar: path }
  }

  return {
    en: withoutArPrefix,
    ar: path.startsWith('/ar') ? path : `/ar${path}`
  }
})

// Set by the article pages for Arabic posts that have no English version, so
// we don't advertise a translation that doesn't exist. `route` guards against
// a stale value after client-side navigation.
const arabicOnly = useState<{ route: string, path: string } | null>('maan-arabic-only-article', () => null)
const arabicOnlyUrl = computed(() => arabicOnly.value?.route === route.path
  ? `${siteUrl.value}${encodeURI(arabicOnly.value.path)}`
  : null)

const alternateLinks = computed(() => arabicOnlyUrl.value
  ? [
      { rel: 'alternate', hreflang: 'ar', href: arabicOnlyUrl.value },
      { rel: 'alternate', hreflang: 'x-default', href: arabicOnlyUrl.value }
    ]
  : [
      { rel: 'alternate', hreflang: 'en', href: `${siteUrl.value}${alternatePaths.value.en}` },
      { rel: 'alternate', hreflang: 'ar', href: `${siteUrl.value}${alternatePaths.value.ar}` },
      { rel: 'alternate', hreflang: 'x-default', href: `${siteUrl.value}${alternatePaths.value.en}` }
    ])

useHead(() => ({
  meta: [
    { name: 'viewport', content: 'width=device-width, initial-scale=1' },
    { name: 'theme-color', content: '#FAF8F4', media: '(prefers-color-scheme: light)' },
    { name: 'theme-color', content: '#0B1623', media: '(prefers-color-scheme: dark)' },
    // Google Search Console verification — only emitted when set.
    ...(gscToken ? [{ name: 'google-site-verification', content: gscToken }] : [])
  ],
  link: [
    { rel: 'icon', href: '/favicon.ico' },
    { key: 'canonical', rel: 'canonical', href: arabicOnlyUrl.value || pageUrl.value },
    ...alternateLinks.value,
    // Arabic-first webfont. Tajawal + Cairo for fallback breadth.
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
    {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&family=Cairo:wght@400;600;700&family=Atkinson+Hyperlegible:wght@400;700&display=swap'
    }
  ],
  // GA4 — only emit when the measurement ID is configured. No tag, no
  // tracking. The TODO_IMPLEMENTATION_REFERENCES file lists this as pending.
  script: gaId
    ? [
        { src: `https://www.googletagmanager.com/gtag/js?id=${gaId}`, async: true },
        {
          children: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', '${gaId}', { anonymize_ip: true });`
        }
      ]
    : [],
  htmlAttrs: {
    lang: isArabic.value ? 'ar' : 'en',
    dir: isArabic.value ? 'rtl' : 'ltr'
  }
}), {
  tagPriority: 'critical'
})

useSeoMeta({
  titleTemplate: title => title && title !== 'Maan Center for Special Education' && title !== 'مركز معا للتربية الخاصة'
    ? `${title} | ${isArabic.value ? 'مركز معا للتربية الخاصة' : 'Maan Center for Special Education'}`
    : isArabic.value ? 'مركز معا للتربية الخاصة' : 'Maan Center for Special Education',
  description: () => isArabic.value
    ? 'خطط تعليمية وعلاجية ودعم أسري للأطفال ذوي الاحتياجات التعليمية المتنوعة.'
    : 'Individualized education, therapy, and family support for children with diverse learning needs.',
  ogSiteName: 'Maan Center for Special Education',
  ogType: 'website',
  ogUrl: () => arabicOnlyUrl.value || pageUrl.value,
  twitterCard: 'summary_large_image'
})

// LocalBusiness schema. Working hours + map link confirmed by the client and
// emitted as structured data. Geo coordinates are still pending (see TODO_IMPLEMENTATION_REFERENCES.md).
// Schedule (Bahrain time):
//   Sun–Thu: 08:00–12:00 and 16:00–20:00
//   Fri: closed
//   Sat: 09:00–13:00
useSchemaOrg([
  defineLocalBusiness({
    name: 'Maan Center for Special Education',
    alternateName: 'مركز معاً للتربية الخاصة',
    url: () => siteUrl.value,
    logo: () => `${siteUrl.value}/logo-transparent.png`,
    image: () => `${siteUrl.value}/logo-transparent.png`,
    description: 'Individualized education, therapy, and family support for children with autism spectrum disorder, Down syndrome, and learning difficulties.',
    telephone: '+97332055666',
    hasMap: 'https://maps.app.goo.gl/GNB7VK94az3Wcrrq8',
    address: {
      '@type': 'PostalAddress',
      'streetAddress': 'Villa 1080, Road 5522, Block 255',
      'addressLocality': 'Qalali',
      'addressRegion': 'Muharraq Governorate',
      'addressCountry': 'BH'
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        'dayOfWeek': ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
        'opens': '08:00',
        'closes': '12:00'
      },
      {
        '@type': 'OpeningHoursSpecification',
        'dayOfWeek': ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
        'opens': '16:00',
        'closes': '20:00'
      },
      {
        '@type': 'OpeningHoursSpecification',
        'dayOfWeek': 'Saturday',
        'opens': '09:00',
        'closes': '13:00'
      }
      // Friday is closed — Schema.org convention is to omit it entirely.
    ],
    // Official Maan Center social profiles. Helps Google associate this
    // business with its social graph. Dr. Osama's personal accounts and
    // topic-specific outreach accounts are intentionally NOT included here
    // (they're presented on /connect as separate entities).
    sameAs: [
      'https://www.instagram.com/maancenter/',
      'https://www.facebook.com/maancenter.bh',
      'https://x.com/maan_center_bh',
      'https://www.linkedin.com/company/maancenter',
      'https://www.pinterest.com/MaanCenter'
    ]
    // TODO_IMPLEMENTATION_REFERENCES: geo (latitude, longitude).
  }),
  // Educational organization profile sits alongside LocalBusiness — Google
  // happily indexes both for a service-oriented center.
  defineOrganization({
    name: 'Maan Center for Special Education',
    url: () => siteUrl.value,
    logo: () => `${siteUrl.value}/logo-transparent.png`,
    description: 'Special education center supporting children with autism spectrum disorder, Down syndrome, and learning difficulties in Bahrain.'
  }),
  defineWebSite({
    name: 'Maan Center for Special Education',
    url: () => siteUrl.value,
    inLanguage: ['en', 'ar']
  })
])
</script>

<template>
  <UApp :dir="isArabic ? 'rtl' : 'ltr'">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
