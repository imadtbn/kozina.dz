# تحليلات التفاعل — كوزينة DZ

## طريقة الإرسال
تُرسل أحداث التفاعل إلى dataLayer الموجود ضمن Google Tag Manager الحالي (GTM-THCFQL4M). لا يُحمّل الموقع GA4 مباشرةً لتجنب ازدواج القياس. يجب إنشاء Custom Event triggers وGA4 Event tags داخل حاوية GTM حتى تظهر هذه الأحداث في تقارير GA4.

## أسماء الأحداث
| حدث dataLayer | متى يُرسل | المعلمات |
|---|---|---|
| kozina_search | عند تغيير حقل البحث | query_length فقط، دون إرسال نص البحث |
| kozina_recipe_preview | فتح ملخص الوصفة | recipe_slug |
| kozina_recipe_visit | الانتقال إلى صفحة وصفة | recipe_slug |
| kozina_favorite_change | إضافة أو إزالة وصفة من المفضلة | action, recipe_slug |
| kozina_share | استخدام وسيلة مشاركة | share_method |
| kozina_recipe_rating | تسجيل تقييم محلي | recipe_slug, rating |
| kozina_seasonal_discovery | فتح صفحة الموسم | season_group |
| kozina_season_filter | اختيار تصنيف موسمي | season_group |

## إعداد GTM المطلوب
1. أنشئ Custom Event trigger لكل اسم حدث أعلاه، مثل kozina_share.
2. أنشئ GA4 Event tag لكل trigger، واجعل اسم الحدث في GA4 مطابقاً لاسم الحدث أو اسماً موحداً متفقاً عليه.
3. مرّر المعلمات المذكورة فقط، ولا تمرّر نصوص البحث أو أي بيانات شخصية.
4. اختبر في GTM Preview ثم GA4 DebugView قبل الاعتماد على التقارير.
5. لا تنشئ Google tag أو GA4 config مكرراً إذا كان موجوداً بالفعل في الحاوية.

## حدود القياس
الأحداث البرمجية أصبحت تُرسل إلى dataLayer، لكن ظهورها في GA4 يعتمد على إعدادات الحاوية وصلاحياتها. لا نعتبر التتبع مكتملاً حتى يتم التحقق من وصول الأحداث فعلياً في DebugView.
