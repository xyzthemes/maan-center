<script setup lang="ts">
const route = useRoute('/blog/[slug]')
const { getPostBySlug, getPosts } = useMaanContent()
const slug = computed(() => String(route.params.slug || ''))

const { data: post } = await useAsyncData<MaanPost | undefined>(`maan-blog-${slug.value}`, () => getPostBySlug(slug.value, 'en'))

if (!post.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Post not found'
  })
}

// Related = up to 3 published posts that SHARE the current post's categories
// (DB `hasSome` via the public `category` filter, comma-joined for multi-cat),
// excluding the current post; falls back to the latest posts when the current
// post has no categories or no category-matches exist. Same locale as the page.
const { data: related } = await useAsyncData<MaanPost[]>(`maan-blog-${slug.value}-related`, async () => {
  const cats = post.value?.categories ?? []
  const exclude = (list: MaanPost[]) => list.filter(p => p.slug !== slug.value)

  if (cats.length) {
    const byCategory = await getPosts('en', { category: cats.join(','), limit: 4 })
    const topical = exclude(byCategory).slice(0, 3)
    if (topical.length) return topical
  }

  const latest = await getPosts('en', { limit: 4 })
  return exclude(latest).slice(0, 3)
}, { default: () => [] })

const resolvedSeo = useMaanSeo({
  seo: post.value.seo,
  fallback: {
    title: post.value.title,
    description: post.value.description
  },
  ogFallback: {
    title: post.value.title,
    description: post.value.description,
    eyebrow: post.value.category,
    locale: 'en'
  },
  ogType: 'article',
  articlePublishedTime: post.value.publishedAt
})

const articleLanguage = maanArticleLanguage(post.value.title)
const byDirector = isMaanDirectorArticle(post.value)

const arabicOnlyPath = maanArabicOnlyPath(post.value.slug, post.value.title)
useState<{ route: string, path: string } | null>('maan-arabic-only-article').value = arabicOnlyPath
  ? { route: route.path, path: arabicOnlyPath }
  : null

useSchemaOrg([
  defineArticle({
    headline: resolvedSeo.title,
    description: resolvedSeo.description,
    datePublished: post.value.publishedAt,
    image: resolvedSeo.ogImage || post.value.image,
    inLanguage: articleLanguage,
    author: maanArticleAuthor(byDirector, articleLanguage)
  }),
  defineBreadcrumb({
    itemListElement: [
      { name: 'Home', item: '/' },
      { name: 'Scientific Reference', item: '/blog' },
      { name: post.value.title, item: `/blog/${post.value.slug}` }
    ]
  })
])
</script>

<template>
  <BlogArticleBody
    v-if="post"
    :post="post"
  >
    <template #body-footer>
      <div
        class="mt-10 border-t pt-6"
        style="border-color: var(--maan-line);"
      >
        <BlogShareButtons
          :title="post.title"
          :url="`/blog/${post.slug}`"
          :image="post.image"
          locale="en"
        />
      </div>

      <div class="mt-10">
        <MaanArticleAuthor
          locale="en"
          :by-director="byDirector"
        />
      </div>

      <div class="mt-6">
        <MaanArticleCta locale="en" />
      </div>
    </template>

    <template #aside>
      <div
        v-if="related.length"
        class="maan-card"
      >
        <p
          class="text-xs font-semibold uppercase tracking-wider"
          style="color: var(--maan-ink-muted);"
        >
          Related articles
        </p>
        <ul class="mt-4 space-y-4">
          <li
            v-for="item in related"
            :key="item.slug"
          >
            <NuxtLink
              :to="`/blog/${item.slug}`"
              class="group block"
            >
              <p
                class="font-semibold leading-snug"
                style="color: var(--maan-ink);"
              >
                {{ item.title }}
              </p>
              <p
                class="mt-1 text-xs"
                style="color: var(--maan-ink-muted);"
              >
                {{ item.readTime }}
              </p>
            </NuxtLink>
          </li>
        </ul>
      </div>

      <NuxtLink
        to="/blog"
        class="maan-ghost-btn w-full justify-center"
      >
        <UIcon
          name="i-lucide-arrow-left"
          class="size-4"
        />
        <span>Back to Scientific Reference</span>
      </NuxtLink>
    </template>
  </BlogArticleBody>
</template>
