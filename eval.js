/* Checks an uploaded presentation (PDF or PPTX) against the team's paper: 5 key ideas for content, 5 measurable rules for design. */
const IDEAS = {
  1: [['علامة الاستعجال أو الجائزة', ['جائز', 'ربحت', 'فزت', 'استعجال', 'مستعجل', 'بسرعة', 'عاجل', 'اغلاق', 'يغلق', 'سيغلق']],
      ['البنك لا يطلب كلمة المرور أو الرمز', ['كلمه المرور', 'كلمه السر', 'الرقم السري', 'رمز التحقق', 'الرمز', 'رمز']],
      ['فحص الرابط', ['الرابط', 'رابط', 'روابط']],
      ['توقف ولا ترد واتصل بالبنك بنفسك', ['لا ترد', 'لا تجب', 'توقف', 'اتصل بالبنك', 'تواصل مع البنك', 'البطاقه', 'بنفسك']],
      ['إذا أرسلت: بلّغ البنك فوراً', ['ابلغ', 'بلغ', 'بلاغ', 'فور', 'حالا']]],
  2: [['الحرق: ماء بارد 20 دقيقة', ['حرق', 'حروق', 'ماء بارد', 'ماء جار']],
      ['الجرح: اضغط بقطعة قماش نظيفة', ['جرح', 'نزيف', 'ينزف', 'قماش']],
      ['الاختناق: ضربات على الظهر ثم ضغطات على البطن', ['اختناق', 'يختنق', 'مختنق', 'الظهر', 'البطن']],
      ['متى أتصل بالإسعاف 997', ['997', '٩٩٧', 'اسعاف']],
      ['حقيبة الإسعافات في البيت', ['حقيبه', 'صندوق', 'ضماد', 'شاش', 'مقص']]],
  3: [['اكتب دخلك الشهري', ['دخل', 'ايراد', 'تستلم', 'تحصل عليه', 'راتب']],
      ['التكاليف الثابتة أولاً', ['ثابت', 'فواتير', 'قرض', 'قروض', 'اقساط']],
      ['ادخر أولاً: 10%', ['ادخر', 'ادخار', 'وفر', 'توفير', 'عشره', '10']],
      ['حد للمصروف اليومي والأسبوعي', ['يومي', 'اسبوعي', 'طعام', 'مواصلات', 'ترفيه', 'حد']],
      ['راجع مصروفك كل أسبوع', ['راجع', 'مراجعه', 'تحقق', 'كل اسبوع', 'اسبوعيا']]],
  4: [['اقرأ العقد: القيمة والمواعيد والمدة', ['العقد', 'عقد']],
      ['من يدفع الماء والكهرباء والصيانة', ['الماء', 'مياه', 'كهرباء', 'صيانه', 'اصلاح']],
      ['زر الشقة وصوّر الأضرار', ['صور', 'اضرار', 'ضرر', 'تلف', 'زياره', 'زر ']],
      ['تسجيل العقد في منصة إيجار', ['منصه', 'مسجل', 'تسجيل', 'موثق', 'توثيق', 'ejar']],
      ['التأمين ومدة الإشعار والإيصالات', ['تامين', 'وديعه', 'عربون', 'اشعار', 'انذار', 'ايصال', 'وصل']]],
};
const norm = (s) => String(s || '').normalize('NFKC').replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
const rev = (s) => s.split('').reverse().join('');
/* PDF files often give Arabic with the two letters of "لا" swapped and with stray marks between letters, so compare forgiving forms too */
const canon = (s) => norm(s).replace(/لا/g, 'ال');
const bare = (s) => canon(s).replace(/[^\u0621-\u064A0-9a-z٠-٩]/g, '');
const has = (text, k) => { const a = canon(text), b = bare(text), n = canon(k), m = bare(k); return a.includes(n) || a.includes(rev(n)) || (m.length >= 3 && (b.includes(m) || b.includes(rev(m)))); };
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('lib')); document.head.appendChild(s); }); }
async function readPptx(buf) {
  if (!window.JSZip) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
  const zip = await JSZip.loadAsync(buf);
  const names = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
  const slides = [];
  for (const n of names) {
    const xml = await zip.files[n].async('string');
    const text = (xml.match(/<a:t>[^<]*<\/a:t>/g) || []).map((t) => t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")).join(' ');
    slides.push({ text, images: (xml.match(/<p:pic[ >]/g) || []).length });
  }
  return slides;
}
async function readPdf(buf) {
  if (!window.pdfjsLib) { await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; }
  const doc = await pdfjsLib.getDocument({ data: buf }).promise; const slides = [];
  const O = pdfjsLib.OPS, imgOps = [O.paintImageXObject, O.paintInlineImageXObject, O.paintJpegXObject, O.paintImageXObjectRepeat].filter((x) => x !== undefined);
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent(); const text = tc.items.map((it) => it.str).join(' ');
    let images = 0; try { const ops = await page.getOperatorList(); images = ops.fnArray.filter((f) => imgOps.includes(f)).length; } catch (e) {}
    slides.push({ text, images });
  }
  return slides;
}
/* returns { total, content, design, rows:[{label, got, max, ok}], unreadable } */
function gradeSlides(slides, paper, teamName) {
  const all = norm(slides.map((s) => s.text).join(' '));
  const arabic = (all.match(/[ء-ي]/g) || []).length, latin = (all.match(/[a-z]/g) || []).length;
  const unreadable = arabic < 40;
  const rows = []; let content = 0, design = 0;
  IDEAS[paper].forEach((idea) => { const ok = !unreadable && idea[1].some((k) => has(all, k)); const got = ok ? 10 : 0; content += got; rows.push({ group: 'المحتوى', label: idea[0], got, max: 10, ok }); });
  const n = slides.length;
  const add = (label, got, max) => { design += got; rows.push({ group: 'التصميم', label, got, max, ok: got === max }); };
  add('5 شرائح: عندكم ' + n, n === 5 ? 10 : (n === 4 || n === 6) ? 5 : 0, 10);
  const words = slides.map((s) => s.text.trim().split(/\s+/).filter(Boolean).length); const avg = n ? words.reduce((a, b) => a + b, 0) / n : 0;
  add('كلمات قليلة في كل شريحة: المتوسط ' + Math.round(avg), unreadable ? 0 : avg <= 35 ? 10 : avg <= 55 ? 5 : 0, 10);
  const withImg = slides.filter((s) => s.images > 0).length;
  add('صور في الشرائح: ' + withImg + ' من ' + n, withImg >= 3 ? 10 : withImg >= 1 ? 5 : 0, 10);
  add('اسم الفريق مكتوب في العرض', !unreadable && teamName && has(all, teamName) ? 10 : 0, 10);
  add('العرض باللغة العربية', unreadable ? 0 : arabic / Math.max(1, arabic + latin) >= 0.8 ? 10 : arabic / Math.max(1, arabic + latin) >= 0.6 ? 5 : 0, 10);
  return { total: content + design, content, design, rows, unreadable, slides: n };
}
async function gradeFile(file, paper, teamName) {
  const name = (file.name || '').toLowerCase(); const buf = await file.arrayBuffer();
  let slides;
  if (name.endsWith('.pptx')) slides = await readPptx(buf);
  else if (name.endsWith('.pdf')) slides = await readPdf(new Uint8Array(buf));
  else throw new Error('type');
  if (!slides.length) throw new Error('empty');
  return gradeSlides(slides, paper, teamName);
}
