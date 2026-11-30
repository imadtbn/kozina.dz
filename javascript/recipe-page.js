document.addEventListener('DOMContentLoaded', async function () {
  'use strict';
  const slug = new URLSearchParams(window.location.search).get('slug');
  const files = [
    '../data/algerien.json',
    '../data/salads.json',
    '../data/diet.json',
    '../data/traditional-desserts.json',
    '../data/modern-desserts.json',
  ];

  if (!slug) {
    document.getElementById('title').textContent = 'لم يتم تحديد الوصفة';
    return;
  }

  try {
    const results = await Promise.all(files.map(async (file) => {
      const response = await fetch(file);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    }));
    const recipe = results.flat().find((item) => item.slug === slug);
    if (!recipe) throw new Error('Recipe not found');
    renderRecipe(recipe);
    renderRelated(recipe, results.flat());
    addSchema(recipe);
  } catch (error) {
    console.error('تعذر تحميل الوصفة:', error);
    document.getElementById('title').textContent = 'تعذر العثور على الوصفة';
    document.getElementById('description').textContent = 'تحقق من الرابط أو عد إلى الصفحة الرئيسية.';
  }

  function renderRecipe(recipe) {
    document.title = `${recipe.title} | كوزينة DZ`;
    document.getElementById('meta-description').content = recipe.description || '';
    document.getElementById('title').textContent = recipe.title;
    document.getElementById('description').textContent = recipe.description || '';
    document.getElementById('recipe-meta').textContent = `نشر: ${recipe.author || 'كوزينة DZ'} · ${recipe.date || ''}`;

    const image = document.getElementById('image');
    image.src = recipe.image;
    image.alt = recipe.title;

    const ingredients = document.getElementById('ingredients');
    ingredients.replaceChildren();
    (Array.isArray(recipe.ingredients) ? recipe.ingredients : [recipe.ingredients]).filter(Boolean).forEach((item) => {
      const li = document.createElement('li');
      const label = typeof item === 'string' ? item : [item.quantity, item.unit, item.name].filter(Boolean).join(' ') + (item.note ? ' (' + item.note + ')' : '');
      li.textContent = label;
      ingredients.appendChild(li);
    });

    const facts = document.getElementById('recipe-facts');
    if (facts) {
      facts.replaceChildren();
      const values = [
        ['وقت التحضير', recipe.prepTimeMinutes ? recipe.prepTimeMinutes + ' دقيقة' : 'غير محدد'],
        ['وقت الطهي', recipe.cookTimeMinutes ? recipe.cookTimeMinutes + ' دقيقة' : 'غير محدد'],
        ['الحصص', recipe.servings || 'غير محدد'],
        ['الصعوبة', ({ easy: 'سهلة', medium: 'متوسطة', hard: 'صعبة' })[recipe.difficulty] || 'غير محددة']
      ];
      values.forEach(([label, value]) => {
        const item = document.createElement('div'); item.className = 'recipe-fact';
        const name = document.createElement('span'); name.textContent = label;
        const detail = document.createElement('strong'); detail.textContent = value;
        item.append(name, detail); facts.appendChild(item);
      });
    }

    const videoBox = document.getElementById('video');
    videoBox.replaceChildren();
    if (recipe.video && window.KozinaVideo) {
      const video = window.KozinaVideo.createEmbed(recipe.video, recipe.title);
      if (video) {
        videoBox.appendChild(video);
      } else {
        const fallback = document.createElement('p');
        fallback.className = 'video-fallback';
        const link = document.createElement('a');
        link.href = recipe.video;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'مشاهدة الفيديو على المنصة الأصلية';
        fallback.appendChild(link);
        videoBox.appendChild(fallback);
      }
    }

    const method = document.getElementById('method');
    method.replaceChildren();
    const steps = Array.isArray(recipe.steps) && recipe.steps.length ? recipe.steps : [recipe.method];
    steps.map((item) => typeof item === 'string' ? item : item.text).filter(Boolean).forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      method.appendChild(li);
    });
  }


  function renderRelated(recipe, allRecipes) {
    const section = document.getElementById('related-recipes');
    const grid = section?.querySelector('.related-recipes-grid');
    if (!section || !grid) return;
    const names = new Set((recipe.ingredients || []).map((item) => typeof item === 'string' ? item : item.name));
    const related = allRecipes.filter((item) => item.slug !== recipe.slug)
      .map((item) => {
        const overlap = (item.ingredients || []).filter((value) => names.has(typeof value === 'string' ? value : value.name)).length;
        return { item, score: overlap + (item.collection === recipe.collection ? 3 : 0) };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    grid.replaceChildren();
    related.forEach(({ item }) => {
      const link = document.createElement('a'); link.className = 'related-recipe-card'; link.href = item.slug + '.html';
      const image = document.createElement('img'); image.src = item.image; image.alt = item.title; image.loading = 'lazy';
      const title = document.createElement('span'); title.textContent = item.title;
      link.append(image, title); grid.appendChild(link);
    });
    section.hidden = !related.length;
  }

  function addSchema(recipe) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Recipe',
      name: recipe.title,
      image: [recipe.image],
      author: { '@type': 'Person', name: recipe.author || 'كوزينة DZ' },
      datePublished: recipe.date,
      description: recipe.description,
      recipeIngredient: (recipe.ingredients || []).map((item) => typeof item === 'string' ? item : [item.quantity, item.unit, item.name].filter(Boolean).join(' ')),
      recipeInstructions: (recipe.steps || [recipe.method]).map((item) => typeof item === 'string' ? item : item.text).filter(Boolean).map((text) => ({ '@type': 'HowToStep', text })),
      ...(recipe.prepTimeMinutes ? { prepTime: 'PT' + recipe.prepTimeMinutes + 'M' } : {}),
      ...(recipe.cookTimeMinutes ? { cookTime: 'PT' + recipe.cookTimeMinutes + 'M' } : {}),
      ...(recipe.servings ? { recipeYield: String(recipe.servings) } : {}),
    });
    document.head.appendChild(script);
  }
});
