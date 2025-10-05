# 🎵 تحميل فيديوهات تيك توك

موقع لتحميل فيديوهات تيك توك بجودة عالية وبدون علامة مائية.

## 🚨 المشكلة الحالية

**المشكلة:** Node.js غير مثبت في النظام، مما يمنع تشغيل الخادم المحلي.

**الأعراض:**
- رسالة خطأ: `node : The term 'node' is not recognized`
- عدم عمل API للتحميل
- فشل في تشغيل `node server.js`

## 🔧 الحلول المتاحة

### الحل الأول: تثبيت Node.js (الحل الكامل)

1. **تحميل Node.js:**
   - اذهب إلى [nodejs.org](https://nodejs.org)
   - حمل النسخة LTS (الموصى بها)
   - قم بتثبيتها واتبع التعليمات

2. **التحقق من التثبيت:**
   ```bash
   node --version
   npm --version
   ```

3. **تثبيت المتطلبات:**
   ```bash
   npm install
   ```

4. **تشغيل الموقع:**
   ```bash
   node server.js
   ```

5. **فتح الموقع:**
   - اذهب إلى `http://localhost:3000`

### الحل الثاني: استخدام النسخة المستقلة (حل مؤقت)

إذا كنت لا تريد تثبيت Node.js الآن، يمكنك استخدام النسخة المستقلة:

1. **افتح الملف:**
   ```
   standalone.html
   ```

2. **الميزات المتاحة:**
   - ✅ واجهة المستخدم كاملة
   - ✅ التحقق من صحة الروابط
   - ✅ معاينة تجريبية للفيديوهات
   - ❌ التحميل الفعلي (يتطلب Node.js)

## 📁 ملفات المشروع

- `index.html` - الصفحة الرئيسية (تتطلب خادم)
- `standalone.html` - النسخة المستقلة (تعمل بدون خادم)
- `test.html` - صفحة اختبار
- `server.js` - خادم Node.js الرئيسي
- `script.js` - ملف JavaScript الرئيسي
- `styles.css` - ملف التنسيقات

## 🔑 إعداد API

الموقع يستخدم RapidAPI لتحميل الفيديوهات:

1. **ملف البيئة (.env):**
   ```
   RAPIDAPI_KEY=1dffc86189mshc0e005f596cd8ccpta8520jsnd1dbe6fd8374
   RAPIDAPI_HOST=tiktok-video-no-watermark2.p.rapidapi.com
   ```

2. **API المستخدم:**
   - الخدمة: TikTok Video No Watermark
   - المضيف: tiktok-video-no-watermark2.p.rapidapi.com

## 🧪 اختبار الموقع

### اختبار النسخة المستقلة:
1. افتح `standalone.html` في المتصفح
2. استخدم الأزرار التجريبية لاختبار الواجهة
3. جرب إدخال رابط تيك توك صحيح

### اختبار النسخة الكاملة (بعد تثبيت Node.js):
1. شغل الخادم: `node server.js`
2. افتح `http://localhost:3000`
3. جرب تحميل فيديو حقيقي

## 🔍 تشخيص المشاكل

### مشكلة: "node is not recognized"
**الحل:** تثبيت Node.js من الموقع الرسمي

### مشكلة: "Failed to fetch"
**الحل:** تأكد من تشغيل الخادم على المنفذ 3000

### مشكلة: "API Error 401/403"
**الحل:** تحقق من صحة مفتاح RapidAPI في ملف .env

### مشكلة: "API Error 429"
**الحل:** تم تجاوز حد الطلبات، انتظر قليلاً

## 📱 الميزات

- 🚀 سرعة عالية في التحميل
- 🎯 جودة أصلية بدون علامة مائية
- 🔒 آمن ومجاني تماماً
- 📱 يعمل على جميع الأجهزة
- 🌐 واجهة باللغة العربية
- 📊 عرض إحصائيات الفيديو
- 🎵 معلومات الموسيقى والمؤلف

## 🛠️ التطوير

للمطورين الذين يريدون تطوير المشروع:

```bash
# تثبيت المتطلبات
npm install

# تشغيل الخادم في وضع التطوير
npm run dev

# أو تشغيل عادي
node server.js
```

## 📞 الدعم

إذا واجهت أي مشاكل:
1. تأكد من تثبيت Node.js
2. تحقق من ملف .env
3. راجع رسائل الخطأ في وحدة التحكم
4. استخدم النسخة المستقلة للاختبار

---

**ملاحظة:** هذا المشروع للاستخدام التعليمي والشخصي فقط. احترم حقوق الطبع والنشر.
##  النشر على Netlify
- المتطلبات: حساب Netlify ومتغيرات البيئة `RAPIDAPI_KEY`, `RAPIDAPI_HOST=tiktok-video-no-watermark2.p.rapidapi.com`.
- الملفات: `netlify.toml` مع `functions = "netlify/functions"` و `[[redirects]]` من `/api/*` إلى `/.netlify/functions/:splat`.
- الخطوات: `npm i -D netlify-cli`  `npx netlify login`  `npx netlify init`  ضبط متغيرات البيئة  `npm run netlify:deploy`.
- معاينة محلية: `npm run netlify:dev`.

##  النشر على Render
- الملف `render.yaml` جاهز لتعريف خدمة Node.
- أضف متغيرات البيئة في Render Dashboard.
- بعد نشر الخدمة، عرّف `window.RENDER_API_BASE` في `index.html`:
```html
<script>window.RENDER_API_BASE='https://ddtik-server.onrender.com';</script>
```
- سيجرب `script.js` تلقائيًا نقاط النهاية: المحلي  Netlify  Render.

##  تشغيل محليًا
- نفّذ `npm install` (إن ظهرت مشاكل، احذف `node_modules` و`package-lock.json` وأعد التثبيت).
- استخدم Node 18 LTS إن حدثت تعارضات مع إصدارات أحدث.
- شغّل: `node server.js` وافتح `http://localhost:3000`.
