export const SITE_URL = 'https://www.detfinder.space';
export const OG_IMAGE_URL =
  'https://res.cloudinary.com/duj55eee1/image/upload/v1766580092/Gemini_Generated_Image_ppcs3vppcs3vppcs_yfsav1.png';

export const SEO_PAGES = {
  '/': {
    path: '/',
    title: 'DET Finder – Doraemon Episode Finder & Movies in Tamil',
    description:
      'DET Finder is your AI-powered Doraemon Episode Finder and Movie Finder for Doraemon Tamil. Find Doraemon episodes in Tamil, Doraemon Tamil movies, and specials by story or scene.',
    canonical: `${SITE_URL}/`,
    ogTitle: 'DET Finder – Doraemon Episode Finder & Movies in Tamil',
    ogDescription:
      'Find Doraemon episodes in Tamil, Doraemon Tamil movies, and specials by story, scene, or keywords with DET Finder.',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': `${SITE_URL}/#organization`,
          name: 'DET Finder',
          url: `${SITE_URL}/`,
          logo: `${SITE_URL}/favicon-192x192.png`,
        },
        {
          '@type': 'WebSite',
          '@id': `${SITE_URL}/#website`,
          url: `${SITE_URL}/`,
          name: 'DET Finder',
          alternateName: 'Doraemon Ever Tamil Finder',
          publisher: { '@id': `${SITE_URL}/#organization` },
          description:
            'AI-powered Doraemon Episode Finder and Doraemon Movie Finder for Doraemon Tamil fans.',
          inLanguage: ['en', 'ta'],
        },
        {
          '@type': 'WebApplication',
          '@id': `${SITE_URL}/#app`,
          url: `${SITE_URL}/`,
          name: 'DET Finder – Doraemon Episode & Movie Finder in Tamil',
          applicationCategory: 'EntertainmentApplication',
          operatingSystem: 'Any',
          isAccessibleForFree: true,
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
          },
          description:
            'Find Doraemon episodes in Tamil, Doraemon Tamil movies, and specials using story descriptions, scenes, or keywords.',
        },
      ],
    },
  },

  '/doraemon-episode-finder': {
    path: '/doraemon-episode-finder',
    title: 'Doraemon Episode Finder in Tamil – Search by Season or Story | DET Finder',
    description:
      'Use DET Finder’s Doraemon Episode Finder to locate classic and modern Doraemon episodes in Tamil by season, gadget, or story description.',
    canonical: `${SITE_URL}/doraemon-episode-finder`,
    ogTitle: 'Doraemon Episode Finder in Tamil | DET Finder',
    ogDescription:
      'Search Doraemon episodes in Tamil by season, gadget, or story summary using DET Finder.',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${SITE_URL}/doraemon-episode-finder#webpage`,
          url: `${SITE_URL}/doraemon-episode-finder`,
          name: 'Doraemon Episode Finder in Tamil',
          description:
            'Search and browse Doraemon episodes in Tamil by season, gadget, or story description.',
          isPartOf: { '@id': `${SITE_URL}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'DET Finder', item: `${SITE_URL}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Doraemon Episode Finder',
              item: `${SITE_URL}/doraemon-episode-finder`,
            },
          ],
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'How do I use the Doraemon Episode Finder on DET Finder?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Type a season number, gadget name, character, or short plot summary into the search bar to filter matching Doraemon episodes in Tamil.',
              },
            },
            {
              '@type': 'Question',
              name: 'Which Doraemon seasons are indexed in Tamil?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'DET Finder indexes classic and modern Doraemon Tamil collections including Season 1 as well as Seasons 14 through 18 and special episodes.',
              },
            },
            {
              '@type': 'Question',
              name: 'Does DET Finder host video files?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'No. DET Finder is an indexed search tool that helps fans locate episode and movie references shared on external platforms like Telegram.',
              },
            },
          ],
        },
      ],
    },
  },

  '/doraemon-tamil-movies': {
    path: '/doraemon-tamil-movies',
    title: 'Doraemon Tamil Movies – Complete Movie Finder & Catalog | DET Finder',
    description:
      'Explore Doraemon Tamil movies with DET Finder. Search Doraemon movie titles, plots, IMDb ratings, and Tamil-dubbed releases in one organized catalog.',
    canonical: `${SITE_URL}/doraemon-tamil-movies`,
    ogTitle: 'Doraemon Tamil Movies Catalog & Finder | DET Finder',
    ogDescription:
      'Browse Doraemon Tamil movies, read story summaries, and find the right Doraemon movie to watch.',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          '@id': `${SITE_URL}/doraemon-tamil-movies#webpage`,
          url: `${SITE_URL}/doraemon-tamil-movies`,
          name: 'Doraemon Tamil Movies',
          description:
            'Organized catalog and AI finder for Doraemon Tamil movies and classic Doraemon feature films.',
          isPartOf: { '@id': `${SITE_URL}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'DET Finder', item: `${SITE_URL}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Doraemon Tamil Movies',
              item: `${SITE_URL}/doraemon-tamil-movies`,
            },
          ],
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'Can I search Doraemon Tamil movies by plot or theme?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Yes. Enter a movie title, character, or adventure theme such as robots, dinosaurs, space, or magic to find matching Doraemon movies.',
              },
            },
            {
              '@type': 'Question',
              name: 'Are both Tamil-dubbed and non-Tamil Doraemon movies listed?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Yes. Each movie card clearly indicates whether Tamil audio is available so you can filter for Doraemon Tamil movies right away.',
              },
            },
          ],
        },
      ],
    },
  },

  '/find-doraemon-episodes-by-story': {
    path: '/find-doraemon-episodes-by-story',
    title: 'Find Doraemon Episodes by Story or Scene – AI Search | DET Finder',
    description:
      'Remember a scene or gadget but forgot the title? Find Doraemon episodes and movies by describing the story, characters, or memorable scenes on DET Finder.',
    canonical: `${SITE_URL}/find-doraemon-episodes-by-story`,
    ogTitle: 'Find Doraemon Episodes by Story or Scene | DET Finder',
    ogDescription:
      'Describe any Doraemon scene, gadget, or plot twist and let DET Finder match the exact episode or movie.',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${SITE_URL}/find-doraemon-episodes-by-story#webpage`,
          url: `${SITE_URL}/find-doraemon-episodes-by-story`,
          name: 'Find Doraemon Episodes by Story or Scene',
          description:
            'AI-assisted scene and story search to identify Doraemon episodes and movies without knowing the title.',
          isPartOf: { '@id': `${SITE_URL}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'DET Finder', item: `${SITE_URL}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Find Doraemon Episodes by Story or Scene',
              item: `${SITE_URL}/find-doraemon-episodes-by-story`,
            },
          ],
        },
        {
          '@type': 'HowTo',
          name: 'How to Find a Doraemon Episode by Story or Scene',
          description:
            'Use DET Finder’s AI search to identify a Doraemon episode or movie from memory.',
          step: [
            {
              '@type': 'HowToStep',
              position: 1,
              name: 'Describe the key scene or gadget',
              text: 'Write what happens in the scene, such as a time machine mishap, a secret gadget, or where Nobita and friends travel.',
            },
            {
              '@type': 'HowToStep',
              position: 2,
              name: 'Include characters or setting',
              text: 'Mention characters like Nobita, Shizuka, Gian, Suneo, or Riruru and settings like a robot planet, school, or dinosaur era.',
            },
            {
              '@type': 'HowToStep',
              position: 3,
              name: 'Review ranked matches',
              text: 'DET Finder ranks Title-match, Story-based, Event-based, and Scene-based results so you can open the exact Tamil reference.',
            },
          ],
        },
      ],
    },
  },

  '/doraemon-tamil': {
    path: '/doraemon-tamil',
    title: 'Doraemon Tamil – Episodes, Movies & Specials Hub | DET Finder',
    description:
      'Your central Doraemon Tamil hub on DET Finder. Browse Tamil-dubbed Doraemon episodes, movies, and specials, or search the Doraemon Ever Tamil archive.',
    canonical: `${SITE_URL}/doraemon-tamil`,
    ogTitle: 'Doraemon Tamil – Episodes, Movies & Specials | DET Finder',
    ogDescription:
      'Discover Tamil-dubbed Doraemon episodes, movies, and specials indexed on DET Finder.',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${SITE_URL}/doraemon-tamil#webpage`,
          url: `${SITE_URL}/doraemon-tamil`,
          name: 'Doraemon Tamil Hub',
          description:
            'Dedicated hub for Doraemon Tamil episodes, feature films, specials, and Doraemon Ever Tamil community links.',
          isPartOf: { '@id': `${SITE_URL}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'DET Finder', item: `${SITE_URL}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Doraemon Tamil',
              item: `${SITE_URL}/doraemon-tamil`,
            },
          ],
        },
      ],
    },
  },
};
