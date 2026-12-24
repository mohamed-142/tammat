#!/usr/bin/env python3
"""Make the English app from the Arabic one, so both always have the same features.
Usage: build_en.py app.html app.js OUTDIR   (writes app.en.html and app.en.js)
Stops when a phrase below no longer matches the source, or when any Arabic text is left untranslated.
Text written as this.L('عربي', 'English') needs nothing here."""
import re, sys
SPLIT = '\n@@SPLIT@@\n'
t = SPLIT.join(open(p, encoding='utf-8').read() for p in sys.argv[1:3])
missed = []

def P(old, new):
    global t
    if old not in t: missed.append(old)
    t = t.replace(old, new)

P("const LANG = 'ar';", "const LANG = 'en';")
# the Arabic half of this.L(arabic, english) is never shown in English
def drop_arabic(src):
    out, i = [], 0
    while True:
        j = src.find('this.L(', i)
        if j < 0: return ''.join(out) + src[i:]
        k = j + 7; out.append(src[i:k] + "''"); depth = 0; q = ''
        while True:                                   # find the comma that ends the first argument
            c = src[k]
            if q:
                if c == '\\': k += 1
                elif c == q: q = ''
            elif c in '\'"`': q = c
            elif c in '([{': depth += 1
            elif c in ')]}': depth -= 1
            elif c == ',' and not depth: break
            k += 1
        i = k
html, js = t.split(SPLIT)
t = html + SPLIT + drop_arabic(js)

# ---------- document / layout ----------
P('أيامك في {{yTitle}}', 'Your days in {{yTitle}}')
P(' dir="rtl" style="--fs', ' dir="ltr" lang="en" style="--fs')
P("font-family: 'Rubik', 'IBM Plex Sans Arabic', 'Noto Sans Arabic', Tahoma, sans-serif", "font-family: 'IBM Plex Sans', 'IBM Plex Sans Arabic', system-ui, sans-serif")
P("font-family: Rubik, 'IBM Plex Sans Arabic', sans-serif;", "font-family: 'IBM Plex Sans', sans-serif;")
# offset slider: LTR fill maths
P('margin: 0; direction: rtl">', 'margin: 0; direction: ltr">')
P('fillL: Math.min(100 - eoi * 12.5, 50), fillW: Math.abs(50 - (100 - eoi * 12.5))', 'fillL: Math.min(eoi * 12.5, 50), fillW: Math.abs(50 - eoi * 12.5)')
P('margin-bottom: 24px; direction: rtl">', 'margin-bottom: 24px">')

# ---------- JS: numbers, time, dates ----------
P("ar(n) { return Number(n).toLocaleString('ar-EG', { useGrouping: false }); }", "ar(n) { return Number(n).toLocaleString('en-US', { useGrouping: false }); }")
P("(r.stkN === 2 ? 'يوم' : this.ar(r.stkN - 1))", "this.ar(r.stkN - 1)")
P("dhTitle: gS(day),", "dhTitle: gS(day).replace(/^([A-Za-z]{3})[a-z]* (\\d+) ([A-Za-z]{3})[a-z]*$/, '$1 $2 $3'),")
P("return h < 12 ? 'ص' : 'م';", "return h < 12 ? 'AM' : 'PM';")
P("[[false, 'ص'], [true, 'م']]", "[[false, 'AM'], [true, 'PM']]")
P("dig(t) { return String(t || '').replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]).replace(/[^٠-٩]/g, '').slice(0, 2); }",
  "dig(t) { return this.en(t).replace(/[^0-9]/g, '').slice(0, 2); }")
# whenTxt / offsets
P("if (!o) return 'مع أذان ' + this.anchorName(h.a);", "if (!o) return 'At ' + this.anchorName(h.a) + ' adhan';")
P("return (o < 0 ? 'قبل ' : 'بعد ') + this.anchorName(h.a) + ' بـ' + this.offName(Math.abs(o));",
  "return this.offName(Math.abs(o)) + (o < 0 ? ' before ' : ' after ') + this.anchorName(h.a);")
P("if (o < 60) return this.ar(o) + (o <= 10 ? ' دقائق' : ' دقيقة');", "if (o < 60) return this.ar(o) + ' min';")
P("return 'ساعة و' + this.ar(o - 60) + ' دقيقة';", "return '1 hr ' + this.ar(o - 60) + ' min';")
P("return { 60: 'ساعة', 90: 'ساعة ونصف', 120: 'ساعتين' }[o];", "return { 60: '1 hour', 90: '1.5 hours', 120: '2 hours' }[o];")
P("aria: v ? (v < 0 ? 'قبل بـ' : 'بعد بـ') + this.ar(Math.abs(v)) + ' دقيقة' : 'مع الأذان'",
  "aria: v ? this.ar(Math.abs(v)) + (v < 0 ? ' min before' : ' min after') : 'At the adhan'")
# relative days
P("const nTxt = n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n <= 10 ? this.ar(n) + ' أيام' : this.ar(n) + ' يومًا';", "const nTxt = '';")
P("const stkT = (n) => n === 2 ? 'يومان متتاليان' : n <= 10 ? this.ar(n) + ' أيام متتالية' : this.ar(n) + ' يومًا متتاليًا';", "const stkT = (n) => this.ar(n) + ' days in a row';")
P("cnOverTxt: ch ? 'أكبر عدد ممكن هو ' + this.ar(ch.target) + '. اكتب رقمًا أصغر.' : '',", "cnOverTxt: ch ? 'The most you can enter is ' + this.ar(ch.target) + '. Type a smaller number.' : '',")
P("const STL0 = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج']", "const STL0 = ['S', 'S', 'M', 'T', 'W', 'T', 'F']")
P("(t ? '، اليوم' : '') + (off <= 0 && sc.length ? '، ' + this.ar(nd) + ' من ' + this.ar(sc.length) : '')", "(t ? ', today' : '') + (off <= 0 && sc.length ? ', ' + this.ar(nd) + ' of ' + this.ar(sc.length) : '')")
P("const yr = String(dt(day).getFullYear()).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);", "const yr = String(dt(day).getFullYear());")
P("dhAria: gS(day) + '، اختر يومًا من التقويم'", "dhAria: gS(day) + ', pick a day from the calendar'")
P("(day === 0 ? ' اليوم' : '')", "(day === 0 ? ' today' : '')")
P("mdSub: allDay ? 'أتممت يومك' : !actDay.length ? 'بلا عادات' : !nDone ? nW(actDay.length) + (day === 0 ? ' today' : '') : 'من ' + this.ar(actDay.length) + ' · باقي ' + this.ar(actDay.length - nDone)", "mdSub: allDay ? 'Day complete' : !actDay.length ? 'No habits' : !nDone ? nW(actDay.length) + (day === 0 ? ' today' : '') : 'of ' + this.ar(actDay.length) + ' · ' + this.ar(actDay.length - nDone) + ' left'")
P("mdAria: allDay ? 'أتممت يومك، ' + this.ar(nDone) + ' من ' + this.ar(actDay.length) : this.ar(nDone) + ' من ' + this.ar(actDay.length) + ' أُنجزت، باقي ' + this.ar(actDay.length - nDone)", "mdAria: allDay ? 'Day complete, ' + this.ar(nDone) + ' of ' + this.ar(actDay.length) : this.ar(nDone) + ' of ' + this.ar(actDay.length) + ' done, ' + this.ar(actDay.length - nDone) + ' left'")
P("leftN: allDay ? 'كلها تمت' : !actDay.length ? '' : 'باقي ' + this.ar(actDay.length - nDone)", "leftN: allDay ? 'All done' : !actDay.length ? '' : this.ar(actDay.length - nDone) + ' left'")
P("ydPill: 'من أمس ' + this.ar(Math.max(yUn.length, 1))", "ydPill: this.ar(Math.max(yUn.length, 1)) + ' from yesterday'")
P("'رتّب يوم ' + nm + ' كما تحب' : nm + ' يتبع الترتيب الأساسي'", "'Arrange ' + nm + ' your way' : nm + ' follows the default order'")
P("'إعادة ' + nm + ' إلى الترتيب الأساسي؟'", "'Reset ' + nm + ' to the default order?'")
P("'عاد ' + nm + ' إلى الترتيب الأساسي'", "nm + ' is back to the default order'")
P("font-weight: 700\">إعادة</button>", "font-weight: 700\">Reset</button>")
P("<span aria-hidden=\"true\" style=\"width: 7px; height: 7px; border-radius: 50%; background: var(--acc)\"></span>خاص</span>", "<span aria-hidden=\"true\" style=\"width: 7px; height: 7px; border-radius: 50%; background: var(--acc)\"></span>Custom</span>")
P("""const nWa = (n) => n === 1 ? 'عادة واحدة' : n === 2 ? 'عادتين' : n <= 10 ? this.ar(n) + ' عادات' : this.ar(n) + ' عادة';""", """const nWa = (n) => n === 1 ? '1 habit' : this.ar(n) + ' habits';""")
P("""this.toast(p.one ? 'أُضيفت ' + p.name : 'أُضيفت ' + nW(add.length), 'ok',""", """this.toast(p.one ? 'Added ' + p.name : 'Added ' + nWa(add.length), 'ok',""")
P("""'أضفت ' + this.ar(nHas) + ' من ' + this.ar(p.items.length) : (p.items.length === 2 ? 'عادتان' : this.ar(p.items.length) + ' عادات') + '، اختر منها'""", """'Added ' + this.ar(nHas) + ' of ' + this.ar(p.items.length) : this.ar(p.items.length) + ' habits, choose from them'""")
P("""oneLbl: hasAll ? 'مضافة' : '+ أضف'""", """oneLbl: hasAll ? 'Added' : '+ Add'""")
P("""aria: 'باقة ' + p.name""", """aria: p.name + ' pack'""")
P("""this.toast('أُزيلت ' + p.name, 'remove',""", """this.toast('Removed ' + p.name, 'remove',""")
P("""cntTxt: it.k === 'count' ? 'العدد: ' +""", """cntTxt: it.k === 'count' ? 'Count: ' +""")
P("""hasTxt: has ? 'مضافة' : ''""", """hasTxt: has ? 'Added' : ''""")
P("""aria: (has ? 'مضافة: ' : 'اختر ') + it.n""", """aria: (has ? 'Added: ' : 'Choose ') + it.n""")
P("""pick.length ? 'أضف ' + nWa(pick.length)""", """pick.length ? 'Add ' + nWa(pick.length)""")
P("""if (it.wk) return 'مرة في الأسبوع';
    const d = it.days; if (!d || d.every(Boolean)) return 'كل يوم'; const DN = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
    const on = DN.filter((x, k) => d[k]); return on.length === 1 ? 'كل ' + on[0].replace('ال', '') : on.join(' و'); }""", """if (it.wk) return 'Once a week';
    const d = it.days; if (!d || d.every(Boolean)) return 'Every day'; const DN = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const on = DN.filter((x, k) => d[k]); return on.length === 1 ? 'Every ' + on[0] : on.join(' and '); }""")
P("const MSn = ['ينا', 'فبر', 'مار', 'أبر', 'مايو', 'يون', 'يول', 'أغس', 'سبت', 'أكت', 'نوف', 'ديس']","const MSn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']")
P("""'فيه ' + nW(s.imp.n) + ' مع سجلّها. هل تدمجها مع عاداتك الحالية، أم تستبدل عاداتك بها؟'""", """'It has ' + nW(s.imp.n) + ' with their history. Merge them with your current habits, or replace your habits with them?'""")
P("""'دُمجت ' + nW(m.added) + ' جديدة مع عاداتك'""", """'Added ' + nW(m.added) + ' to your habits'""")
P("""'تمت الاستعادة: ' + nW(data.habits.length)""", """'Restored: ' + nW(data.habits.length)""")
P("(hh < 12 ? ' ص' : ' م')", "(hh < 12 ? ' AM' : ' PM')")
P("(b.auto ? 'نسخة تلقائية' : 'نسخة يدوية')", "(b.auto ? 'Automatic backup' : 'Manual backup')")
P("' ك.ب'", "' KB'")
P(">أ</button></sc-for>", ">A</button></sc-for>")
P("this.ar(r.stkN - 1) + ' ← ' + r.stk", "this.ar(r.stkN - 1) + ' → ' + r.stk")
P("appNm: 'تمّت', nbDone: 'تمّت'", "appNm: 'Tammat', nbDone: 'Done'")
P("  dwN(n) { return n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n <= 10 ? this.ar(n) + ' أيام' : this.ar(n) + ' يومًا'; }", "  dwN(n) { return n === 1 ? '1 day' : n + ' days'; }")
P("  dwA(n) { return n === 1 ? 'يومًا واحدًا' : n === 2 ? 'يومين' : n <= 10 ? this.ar(n) + ' أيام' : this.ar(n) + ' يومًا'; }", "  dwA(n) { return n === 1 ? '1 day' : n + ' days'; }")
P("(nx ? this.dwN(nx[0] - age) + ' وتصير ' + nx[1] + '. ' : 'نبتتك أزهرت. ')", "(nx ? this.dwN(nx[0] - age) + ' until it becomes ' + nx[1] + '. ' : 'Your plant is in bloom. ')")
P("ltBtn: ltOrd ? 'أكمل الشهر ' + ltOrd : 'أكمل شهرك القادم'", "ltBtn: ltOrd ? 'On to your ' + ltOrd + ' month' : 'On to next month'")
P("'نبتتك عمرها ' + this.dwN(age)", "'Your plant is ' + this.dwN(age) + ' old'")
P("return { pxOpen: true, pxMsg: 'فاتك «' + nm + '» يوم ' + WDa[dt(px.off).getDay()] + '، لكن سلسلتك لم تنكسر.' + (n > 0 ? ' ما زالت ' + nTxt + '.' : ''),", "return { pxOpen: true, pxMsg: 'You missed “' + nm + '” on ' + WDa[dt(px.off).getDay()] + ', but your streak didn’t break.' + (n > 0 ? ' It’s still ' + this.ar(n) + (n === 1 ? ' day.' : ' days.') : ''),")
P("' · ' + (o < 0 ? 'قبل ' : o > 0 ? 'بعد ' : '') + this.anchorName(h.a)", "' · ' + (o < 0 ? 'before ' : o > 0 ? 'after ' : '') + this.anchorName(h.a)")
# counts
P("'ابدأ يومك ' + (n > 2 ? 'بـ' : 'ب') + nWa(n)", "'Start your day with ' + nWa(n)")
P("""'الهدف ' + this.ar(h.target)""", """'Goal ' + this.ar(h.target)""")
P("""(cv ? 'من ' : 'الهدف ')""", """(cv ? 'of ' : 'Goal ')""")
P("""' من ' : 'الهدف ') + this.ar(wt)""", """' of ' : 'Goal ') + this.ar(wt)""")
P("""'رمضان بعد ' + this.dwA(n) + ' تقريبًا'""", """'Ramadan in about ' + this.dwA(n)""")
P("""'الهدف ' + ((n) => n === 1 ? 'مرة واحدة' : n === 2 ? 'مرتان' : this.ar(n) + (n % 100 >= 3 && n % 100 <= 10 ? ' مرات' : ' مرة'))(ch.target) + (coff === 0 ? ' اليوم' : '')""", """'Goal: ' + (ch.target === 1 ? 'once' : this.ar(ch.target) + ' times') + (coff === 0 ? ' today' : '')""")
P("""onClick="{{finNo}}" data-back="1" style="min-height: 48px; border: 1px solid var(--bd); border-radius: 14px; background: var(--sur); color: var(--ink); font-weight: 600">تراجع""", """onClick="{{finNo}}" data-back="1" style="min-height: 48px; border: 1px solid var(--bd); border-radius: 14px; background: var(--sur); color: var(--ink); font-weight: 600">Cancel""")
P("""? 'قبل ' : o > 0 ? 'بعد ' : 'مع ')(this.sOff(h))""", """? 'Before ' : o > 0 ? 'After ' : 'At ')(this.sOff(h))""")
P("""rmTitle: 'تذكير «' + h.name + '»'""", """rmTitle: 'Reminder for “' + h.name + '”'""")
P("""finAsk: 'أنهيت «' + h.name + '»؟'""", """finAsk: 'Finished “' + h.name + '”?'""")
P("""rmAria: 'تذكير ' + h.name, finAria: 'أنهيت ' + h.name""", """rmAria: 'Reminder for ' + h.name, finAria: 'Finish ' + h.name""")
P("""m === 'p' ? 'يصلك ' + this.whenTxt(h, true) : 'يصلك الساعة ' + this.fmt(m === 't'""", """m === 'p' ? 'It comes ' + this.whenTxt(h, true) : 'It comes at ' + this.fmt(m === 't'""")
P("const nW = (n) => n === 1 ? 'عادة واحدة' : n === 2 ? 'عادتان' : n <= 10 ? this.ar(n) + ' عادات' : this.ar(n) + ' عادة';",
  "const nW = (n) => n === 1 ? '1 habit' : this.ar(n) + ' habits';")
P("const dCount = (n) => n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n <= 10 ? this.ar(n) + ' أيام' : this.ar(n) + ' يومًا';",
  "const dCount = (n) => n === 1 ? '1 day' : this.ar(n) + ' days';")
P("h: cnt ? this.ar(cnt) + (cnt === 1 ? ' عادة' : ' عادات') : ''", "h: cnt ? this.ar(cnt) + (cnt === 1 ? ' habit' : ' habits') : ''")
P("edDnSum: dnCount ? this.ar(dnCount) + (dnCount === 1 ? ' يوم' : ' أيام') : 'إضافة'", "edDnSum: dnCount ? this.ar(dnCount) + (dnCount === 1 ? ' day' : ' days') : 'Add'")
P("selSub: fut ? 'يوم قادم' : !nOk ? (selD === TD ? 'لم تبدأ بعد' : 'بلا تسجيل') : this.ar(nOk) + ' من ' + this.ar(selHs.length) + ' عادات تمت'", "selSub: fut ? 'Upcoming day' : !nOk ? (selD === TD ? 'Not started yet' : 'Nothing logged') : this.ar(nOk) + ' of ' + this.ar(selHs.length) + ' habits done'")
# cheer line
P("const ORD = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];", "const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];")
# finished habit sheet text
# insights
P("const nHab = (n) => n === 2 ? 'عادتان' : this.ar(n) + ' عادات';", "const nHab = (n) => this.ar(n) + ' habits';")

# misc JS strings needing word order
P("aria: 'علّم على ' + h.name + ' لأمس'", "aria: 'Check off ' + h.name + ' for yesterday'")
P("'يصلك الساعة ' + this.fmt(ed.tm) + '، وقت العادة نفسه'", "'Arrives at ' + this.fmt(ed.tm) + ', the habit’s own time'")
P("'يصلك ' + this.whenTxt(ed, true)", "'Arrives ' + this.whenTxt(ed, true)")
P("tp.err.indexOf('الساعة') >= 0", "tp.err.indexOf('hour') >= 0")
P("tp.err.indexOf('الدقيقة') >= 0", "tp.err.indexOf('minute') >= 0")
P("ydTitle: 'بقي من أمس ' + nW(", "ydTitle: 'Left from yesterday: ' + nW(")
P("dragAria: 'إعادة ترتيب ' + h.name + '، استخدم الأسهم لأعلى ولأسفل'", "dragAria: 'Reorder ' + h.name + ', use the up and down arrow keys'")
P("'الملف بصيغة JSON، احفظه في ملفات الهاتف أو أرسله لنفسك.'" if "'الملف بصيغة JSON، احفظه" in t else ">الملف بصيغة JSON، احفظه في ملفات الهاتف أو أرسله لنفسك.<",
  ">A JSON file. Save it in your phone’s files or send it to yourself.<")

# count habits + streak
P("'في صفحة اليوم: زر + يفتح ' + stepsFor(ed.target || 10, ed.step).map((n) => '+' + this.ar(n)).join(' و') + '، و«أكملت الكل».'", "'On Today, the + button opens ' + stepsFor(ed.target || 10, ed.step).map((n) => '+' + this.ar(n)).join(', ') + ' and “Complete all”.'")
P("cnAllTxt: 'أكملت الكل', cnAllAria: ch ? 'أكملت الكل، ' + this.ar(ch.target) : ''", "cnAllTxt: 'Complete all', cnAllAria: ch ? 'Complete all, ' + this.ar(ch.target) : ''")

# ---------- phrase dictionary (whole segments) ----------
D = {
'اسمح بالتنبيهات من إعدادات الهاتف أولًا':'Allow notifications in your phone’s settings first',
# app / onboarding
'عاداتي: التطبيق':'My Habits: app','عاداتي · ٢٠٢٦':'My Habits · 2026','عامك ٢٠٢٦ في عاداتي':'Your 2026 in My Habits','عاداتي':'My Habits',
'سجّل عاداتك كل يوم، وتابع تقدّمك يومًا بعد يوم.':'Log your habits every day and watch your progress grow, one day at a time.',
'لنبدأ':'Let’s start','لديّ حساب: الدخول بجوجل':'I have an account: sign in with Google',
'خطوة ١ من ٢':'Step 1 of 2','خطوة ٢ من ٢':'Step 2 of 2','بماذا تريد أن تبدأ؟':'What would you like to start with?',
'اختر باقة أو أكثر، ويمكنك تعديل أي عادة لاحقًا، أو البدء من الصفر.':'Pick one pack or more. You can edit any habit later, or start from scratch.',
'متى نذكّرك؟':'When should we remind you?','اختر أوقات التذكير اليومية، ويمكنك ضبط تذكير لكل عادة لاحقًا.':'Pick your daily reminder times. You can set a reminder for each habit later.',
'المدينة':'City','لمواقيت الصلاة إن استخدمتها':'For prayer times, if you use them','القاهرة':'Cairo',
'تذكير الصباح':'Morning reminder','ملخص عادات اليوم':'Today’s habits at a glance','وقت تذكير الصباح':'Morning reminder time',
'تذكير آخر اليوم':'End-of-day reminder','إن بقيت عادات لم تُسجَّل':'If some habits are still open','وقت تذكير آخر اليوم':'End-of-day reminder time',
'سيطلب الهاتف إذنك بالتنبيهات. يعمل التطبيق بدونها، لكن لن نستطيع تذكيرك.':'Your phone will ask to allow notifications. The app works without them, but we won’t be able to remind you.',
'السماح بالتنبيهات والبدء':'Allow notifications and start','ليس الآن':'Not now',
# packs
'الصحة':'Health','٨ أكواب ماء':'8 glasses of water','مشي ٢٠ دقيقة':'Walk 20 minutes','النوم قبل ١٢':'Sleep before 12',
'القراءة والتعلّم':'Reading and learning','قراءة ١٠ صفحات':'Read 10 pages','ربع ساعة لغة إنجليزية':'15 minutes of a new language',
'الصلاة والأذكار':'Prayer and dhikr','صلاة الفجر في وقتها':'Pray Fajr on time','أذكار الصباح':'Morning adhkar','أذكار المساء':'Evening adhkar','ورد القرآن، صفحتان':'Quran, 2 pages',
'رمضان':'Ramadan','تعمل تلقائيًا عند بداية رمضان':'Turns on by itself when Ramadan starts','الصيام':'Fasting','التراويح':'Taraweeh','جزء من القرآن يوميًا':'One juz of Quran a day',
'ترك المشروبات الغازية':'Quit soft drinks',
# header / today
'التقويم':'Calendar','الإعدادات':'Settings','يمكنك تسجيلها حتى منتصف الليل':'You can still log them until midnight',
'لا بأس، المهم ألّا يفوتك يومان متتاليان':'That’s fine. Just try not to miss two days in a row','يوم مكتمل':'Day complete','أتممت يومك':'Day complete',
'رمضان غدًا، بإذن الله':'Ramadan is tomorrow, God willing','سنذكّرك في هذا الوقت':'We’ll remind you at this time','افتح الرابط':'Open link',
'لا توجد عادات بعد.':'No habits yet.','الخميس ١٧ ديسمبر':'Thursday 17 December','أمس، الجمعة ١٨ ديسمبر':'Yesterday, Friday 18 December','اليوم، السبت ١٩ ديسمبر':'Today, Saturday 19 December',
'يُفتح الرابط في المتصفح':'Opens the link in your browser',
'لم يأتِ هذا اليوم بعد. يمكنك التسجيل لليوم وأمس فقط':'This day hasn’t come yet. You can only log today and yesterday',
'يمكنك التسجيل لليوم وأمس فقط':'You can only log today and yesterday','للعرض فقط. التسجيل متاح لليوم وأمس':'View only. You can log today and yesterday',
'للعرض فقط':'view only','لم يأتِ بعد':'not yet','مع تذكير':'reminder','علّم على':'Check off',
'العودة إلى اليوم':'Back to today','العودة إلى الأسبوع الحالي':'Back to this week',
'اختر أي يوم لفتح أسبوعه.':'Pick any day to open its week.','اختر أي يوم لعرضه.':'Pick any day to view it.',
'الصلاة القادمة':'Next prayer','اضغط لعرض كل المواقيت':'Tap to see all prayer times','كل المواقيت':'All times','إخفاء':'Hide',
# progress
'الشهر':'Month','السنة':'Year','نسبة إنجازك هذا الشهر':'Done this month','يومًا':'days','أطول فترة أنجزت فيها كل شيء':'Longest run with everything done',
'ما لاحظناه هذا الشهر':'What we noticed this month','ما لاحظناه هذا العام':'What we noticed this year',
'ديسمبر ٢٠٢٦':'December 2026','جمادى الآخرة – رجب ١٤٤٨':'Jumada II – Rajab 1448','أقل':'Less','أكثر':'More',
'لم يأتِ هذا اليوم بعد.':'This day hasn’t come yet.','آخر ١٤ يومًا':'Last 14 days',
'نسبة ما أنجزته كل يوم، واليوم المختار ملوّن. الخط المتقطع هو متوسطك.':'How much you did each day. The selected day is coloured, and the dashed line is your average.',
'٦ ديسمبر':'6 December','١٩ ديسمبر':'19 December','١ ديسمبر':'1 December','٢٤ أغسطس':'24 August','٢ نوفمبر':'2 November',
'كل عادة على حدة':'Habit by habit','كم يومًا أنجزت كل عادة من أول الشهر حتى اليوم.':'How many days you did each habit, from the 1st of the month until today.',
'كل يوم':'Every day','عادات أنهيتها':'Finished habits','عادات التزمت بها حتى قررت أنك أنهيتها، وسجلّها محفوظ.':'Habits you kept up until you decided you were done with them. Their history is saved.',
'لم تُنهِ أي عادة هذا الشهر بعد.':'You haven’t finished any habit this month yet.','أوسمة هذا الشهر':'Badges this month',
'أوسمة تحصل عليها تلقائيًا حين تصل إلى أهداف معيّنة.':'Badges you earn automatically when you reach certain goals.',
'جاهز الآن':'Ready now','اطّلع على الملخص وشاركه':'See your recap and share it','الشهور':'Months','عادات أنهيتها هذا العام':'Habits finished this year',
'كل عادة أنهيتها تبقى هنا بسجلّها كاملًا.':'Every habit you finish stays here with its full history.','الأوسمة':'Badges',
'الأرقام في هذه الشاشة أمثلة للتصميم.':'Numbers on this screen are design samples.',
'تمت':'Done','لم تتم':'Not done','في هذا اليوم: أتممت ١٠٠ يوم مع عاداتي':'On this day: 100 days with My Habits','في هذا اليوم: ٣٠ يومًا متتالية':'On this day: 30 days in a row',
'يوم كامل ١٠٠٪':'Full day 100%','كل يوم هذا الشهر':'Every day this month','ثابت ومستمر':'Steady and consistent','كل يوم تسجّله يُحسب':'Every day you log counts',
'أول ١٠٠ يوم':'First 100 days','سجّلت عاداتك ١٠٠ يوم منذ بدأت.':'You logged your habits on 100 days since you started.','٣ ديسمبر ٢٠٢٦':'3 December 2026',
'٣٠ يومًا متتالية':'30 days in a row','أكملت عاداتك ٣٠ يومًا دون انقطاع.':'You completed your habits 30 days without a break.','١٣ ديسمبر ٢٠٢٦':'13 December 2026',
'قراءة ١٥ يومًا متتالية':'Reading, 15 days in a row','قرأت ١٠ صفحات كل يوم لمدة ١٥ يومًا متتالية.':'You read 10 pages every day for 15 days in a row.','٢٨ نوفمبر ٢٠٢٦':'28 November 2026',
'شهر فوق ٩٠٪':'A month above 90%','أنهيت شهرًا كاملًا بنسبة أعلى من ٩٠٪.':'You finished a whole month above 90%.','مارس ٢٠٢٦':'March 2026',
'٦٠ يومًا متتالية':'60 days in a row','أكمل عاداتك ٦٠ يومًا دون انقطاع.':'Complete your habits 60 days without a break.',
'عام كامل':'A full year','سجّل عاداتك كل يوم في السنة.':'Log your habits every day of the year.',
'٦٢ يومًا من ٧٠':'62 of 70 days','١٦ يومًا من ١٩':'16 of 19 days','حصلت عليه في':'Earned','أنهيت:':'Finished:','أنهيت':'Finished',
'هذا العام سجّلت':'This year you logged','٣٤١٢':'3412','عادة، أي نحو ٩ كل يوم.':'habits, about 9 a day.',
'أطول سلسلة لك':'Your longest streak','يومًا متتاليًا في المشي.':'days in a row of walking.','٩٤٪':'94%',
'كان مارس، أعلى من متوسطك بـ ٢٠ نقطة.':'It was March, 20 points above your average.','العادة الأكثر ثباتًا':'Most consistent habit',
'يومًا من ٣٦٥ في قراءة ١٠ صفحات.':'of 365 days reading 10 pages.','التالي':'Next','من البداية':'Start over',
'أقوى عاداتك':'Your strongest habit','أفضل أيامك':'Your best days','تحسّنت أكثر في':'Improved the most','أكثر عادة ثابتة':'Most steady habit',
'تُفتح المشاركة: واتساب، إنستجرام…':'Opens share: WhatsApp, Instagram…','أرقام أمثلة للتصميم':'Sample numbers for the design','شارك الصورة':'Share image',
'إغلاق':'Close','مشاركة':'Share','أنهيتها نهائيًا':'Finished for good','أنهيتها':'Finished','أنجزتها':'done',
# habits tab / editor
'+ عادة جديدة':'+ New habit','+ عادات جاهزة':'+ Ready-made habits','عادة جديدة':'New habit','عادات جاهزة':'Ready-made habits',
'التنقل':'Navigation','اليوم':'Today','اليوم،':'Today,','التقدّم':'Progress','العادات':'Habits','هذا الأسبوع':'This week',
'تم':'Done','ترتيب':'Reorder','اسحب من النقاط لتغيير الترتيب':'Drag the dots to change the order','اضغط على أي عادة لتعديلها':'Tap any habit to edit it',
'اضغط «تم» عندما تنتهي. الترتيب يُحفظ تلقائيًا.':'Tap “Done” when you finish. The order saves automatically.',
'لتغيير ترتيب العادات اضغط «ترتيب» بالأعلى.':'To change the order, tap “Reorder” at the top.',
'تبدأ مع رمضان':'Starts with Ramadan','أي وقت':'Any time','وقت معيّن':'Set time','مع صلاة':'With a prayer',
'فُعّلت مواقيت الصلاة':'Prayer times turned on','الأذان':'Adhan','الفجر':'Fajr','الشروق':'Sunrise','الظهر':'Dhuhr','العصر':'Asr','المغرب':'Maghrib','العشاء':'Isha',
'أُضيفت:':'Added:','كل يوم منذ بدأت':'Every day since you started','أمثلة جاهزة':'Ready examples','اختر مثالًا وسترى التطبيق كله بأرقامه. في بعض الأمثلة يبدأ الأسبوع يوم الأحد ليظهر كاملًا.':'Pick one to see the whole app with its numbers. In some examples the week starts on Sunday so you see all of it.','الوضع المعتاد':'Usual state','مستخدم له شهور، والأرقام كلها ممتلئة':'Someone who has used it for months, with full numbers','أول يوم':'First day','لا عادات بعد، واختيار أول عاداتك':'No habits yet, choosing the first ones','بعد ٦ أيام':'After 6 days','بداية جيدة، وفيها أيام فائتة ويوم محمي':'A good start, with missed days and a protected day','أسبوع مكتمل':'A complete week','كل عاداتك تمت ٧ أيام، ومنها اليوم':'Every habit done for 7 days, today included','أسبوع صعب':'A hard week','أسبوعان، والأخير فيه أيام فائتة كثيرة':'Two weeks, with many missed days in the last one','١٩ يومًا بلا انقطاع':'19 days without a miss','من أول الشهر ولم يفت أي يوم':'Since the start of the month, no day missed','بعد سنة':'After a year','النبتة كبرت وأزهرت':'The plant has grown and bloomed','تجرّب الآن:':'Now trying:','الأسبوع الماضي':'Last week','الأسبوع القادم':'Next week','الأسبوع':'Week','التذكير':'Reminder','اضغط على أي عادة لعرض تفاصيلها':'Tap any habit to see its details','الأيام المتتالية تتصل ببعضها.':'Days in a row join together.','يوم محمي':'Protected day','في أي وقت':'Any time','تذكير بإشعار الساعة':'Notification at','تذكير بإشعار':'Notification reminder','بدون تذكير':'No reminder','يوم واحد حتى الآن':'1 day so far','تبدأ سلسلتك مع أول يوم':'Your streak starts with the first day','هذه العادة في أي وقت. لتغيير ساعة الإشعار افتح «تعديل».':'This habit has no set time. To change when the notification comes, open “Edit”.','الإشعار يأتي في وقت العادة نفسه. لتغيير الوقت افتح «تعديل».':'It comes at the habit’s own time. To change the time, open “Edit”.','ستختفي من قائمتك، ويبقى سجلّها كاملًا في «التقدّم» تحت «عادات أنهيتها».':'It will leave your list. Its full history stays in Progress under “Finished habits”.','نعم، أنهيتها':'Yes, finished','شغّلت تذكير:':'Reminder on:','أوقفت تذكير:':'Reminder off:','أقل من يوم':'less than a day','لم تبدأ بعد':'Not started yet','بلا تسجيل':'Nothing logged','عن نوفمبر':'vs November','باقية في الشهر':'left this month','تظهر أرقامك بعد أول يوم كامل معنا.':'Your numbers appear after your first full day.','إنجاز الشهر':'This month','إنجاز العام':'This year','أطول سلسلة':'Longest streak','أفضل شهر':'Best month','تظهر المقارنة من الشهر القادم.':'The comparison appears next month.','يوم قادم':'Upcoming','يوم راحة':'Rest day','ابدأ يومك':'Start your day','تصفّح كل العادات':'Browse all habits','اكتب عادتك':'Write your own','أُزيلت:':'Removed:','حُذفت:':'Deleted:','سجلّها محفوظ':'history saved',
'إلغاء':'Cancel','حفظ':'Save','اسم العادة':'Habit name','اللون':'Colour','لون العادة':'Habit colour',
'أخضر':'Green','أزرق':'Blue','بنفسجي':'Purple','برتقالي':'Orange','وردي':'Pink','زيتوني':'Olive',
'أيام الأسبوع':'Days of the week','متى؟':'When?','الساعة':'Time','اختيار الساعة':'Choose time','الصلاة':'Prayer',
'قبل الأذان':'Before adhan','بعد الأذان':'After adhan','الفارق عن الأذان':'Offset from adhan','بالدقائق':'in minutes',
'تظهر في قائمة اليوم دون وقت محدد.':'Shows in today’s list with no set time.','ذكّرني بإشعار':'Remind me with a notification',
'وقت الإشعار':'Notification time','اختيار وقت الإشعار':'Choose notification time','رابط':'Link','الصق الرابط':'Paste link',
'يظهر زر صغير بجانب العادة في صفحة اليوم يفتح الرابط مباشرة، مثل صفحة الورد أو فيديو التمرين.':'A small button next to the habit on Today opens the link right away, like a reading page or a workout video.',
'اسم مختلف لأيام معينة':'Different name on some days','اختر اليوم، ثم اكتب اسم العادة فيه':'Pick a day, then type the habit’s name for it',
'اتركه فارغًا ليبقى الاسم الأصلي. الأيام التي لها اسم خاص تحتها خط.':'Leave it empty to keep the usual name. Days with their own name are underlined.',
'الاسم يوم':'Name on','إضافة':'Add','حذف العادة':'Delete habit','حذف':'Delete',
'تُبقي سجلّها في التقدّم.':'keeps its history in Progress.','يمسحها وسجلّها تمامًا.':'erases it and its history completely.',
'يُطبَّق التعديل من اليوم، وتبقى الشهور السابقة كما هي.':'Changes apply from today on. Past months stay as they were.',
'تعديل العادة':'Edit habit','ساعة العادة':'Habit time','لم تُضف العادة':'Habit not added','لم تُحفظ التغييرات':'Changes not saved',
'التنبيهات متوقفة من الإعدادات':'Notifications are off in Settings','لن نرسل إشعارًا لهذه العادة':'We won’t send a notification for this habit',
'العادة بلا وقت، فاختر متى يصلك الإشعار':'This habit has no time, so pick when the notification arrives',
'عادات شائعة بإعدادات جاهزة. أضف ما يناسبك بضغطة، ثم عدّلها كما تحب.':'Popular habits with ready settings. Add what suits you in one tap, then edit as you like.',
'مضافة':'Added','إزالة':'Remove','اختر ما تريده من هذه الباقة:':'Pick what you want from this pack:',
'سبت':'Sat','أحد':'Sun','اثنين':'Mon','ثلاثاء':'Tue','أربعاء':'Wed','خميس':'Thu','جمعة':'Fri',
'السبت':'Saturday','الأحد':'Sunday','الاثنين':'Monday','الثلاثاء':'Tuesday','الأربعاء':'Wednesday','الخميس':'Thursday','الجمعة':'Friday',
'يناير':'January','فبراير':'February','مارس':'March','أبريل':'April','مايو':'May','يونيو':'June','يوليو':'July','أغسطس':'August','سبتمبر':'September','أكتوبر':'October','نوفمبر':'November','ديسمبر':'December',
# settings
'رجوع':'Back','عام':'General','اللغة':'Language','تتبع لغة هاتفك':'Follows your phone language','الصلاة والتقويم':'Prayer and calendar',
'إعدادات المواقيت':'Prayer time settings','كل ميزة هنا يمكن تشغيلها أو إيقافها في أي وقت، دون أن تُحذف عاداتك.':'Turn any feature here on or off at any time. Your habits are never deleted.',
'التنبيهات':'Notifications','بياناتك':'Your data','المزامنة بحساب جوجل':'Sync with Google account','متزامن':'Synced',
'النسخ الاحتياطي والاستعادة':'Backup and restore','آخر نسخة: اليوم ٩:٠٠ ص':'Last backup: today 9:00 AM',
'مواقيت الصلاة':'Prayer times','ربط العادات بالصلاة وإظهار الصلاة القادمة':'Tie habits to prayers and show the next prayer',
'التاريخ الهجري':'Hijri date','تحت التاريخ في صفحة اليوم':'Under the date on Today','تحت التاريخ، مع سطر عند اقتراب رمضان':'Under the date, with a line when Ramadan is near','عادات رمضان':'Ramadan habits','تظهر وحدها في رمضان وتختفي بعده':'Show up by themselves in Ramadan and hide after',
'إيقافها يوقف كل التذكيرات':'Turning this off stops all reminders',
'اتباع مظهر الهاتف':'Follow phone appearance','يتغيّر مع الهاتف تلقائيًا':'Changes with your phone automatically','زر الشمس والقمر في الأعلى يبدّل مباشرة':'The sun and moon button at the top switches right away',
'الوضع الفاتح':'Light mode','الوضع الغامق':'Dark mode',
'تتبع اللغة لغة هاتفك تلقائيًا، ويمكنك تغييرها من هنا.':'The language follows your phone automatically. You can change it here.',
'يوم':'Day','أسبوع':'Week','الشهر السابق':'Previous month','الشهر التالي':'Next month',
'اختيار الوقت':'Choose time','الدقيقة':'Minute','اكتب الساعة من ١ إلى ١٢':'Enter an hour from 1 to 12','اكتب الدقيقة من ٠ إلى ٥٩':'Enter a minute from 0 to 59',
'تراجع':'Undo','حسنًا':'OK',
# backup
'النسخ الاحتياطي':'Backup','بياناتك في أمان':'Your data is safe','متزامنة مع حساب جوجل · منذ دقيقتين':'Synced with Google account · 2 minutes ago',
'نسخة على هاتفك':'Copy on your phone','إنشاء نسخة الآن':'Create backup now','ملف واحد فيه كل عاداتك وسجلّ كل الشهور والسنين':'One file with all your habits and every month and year of history',
'استعادة من ملف':'Restore from file','من هذا التطبيق أو من موقع عاداتي القديم':'From this app or the old My Habits website',
'نسخة تلقائية كل أسبوع':'Weekly auto backup','تُحفظ في ملفات الهاتف كل جمعة':'Saved to your phone’s files every Friday',
'آخر النسخ':'Recent backups','استعادة':'Restore','التواريخ والأحجام أمثلة للتصميم.':'Dates and sizes are design samples.',
'دمج مع بياناتي الحالية':'Merge with my current data','استبدال بياناتي بالملف':'Replace my data with the file',
'اليوم ٩:٠٠ ص':'Today 9:00 AM','الجمعة ١٨ ديسمبر':'Friday 18 December','الجمعة ١١ ديسمبر':'Friday 11 December',
'نسخة تلقائية · ٤٨ ك.ب':'Auto backup · 48 KB','نسخة تلقائية · ٤٧ ك.ب':'Auto backup · 47 KB','نسخة يدوية · ٤٥ ك.ب':'Manual backup · 45 KB','نسخة':'Backup',
'استيراد هذه النسخة؟':'Import this backup?','تعذّر قراءة الملف':'Couldn’t read the file','اختر طريقة الاستيراد:':'Choose how to import:',
'تم الاستيراد ودُمج مع بياناتك':'Imported and merged with your data','تم الاستيراد واستُبدلت بياناتك':'Imported and your data was replaced',
'لا يوجد بعد':'None yet',
'شرب الماء':'Drink water','صلاة على النبي ﷺ':'Salawat on the Prophet ﷺ',
'أكواب':'cups','كوبًا':'cups','كوب':'cups','صفحات':'pages','صفحة':'pages','مرات':'times','مرة':'times','دقائق':'minutes','دقيقة':'minutes','خطوات':'steps','خطوة':'steps',
'أضف إلى':'Add to','أضف':'Add','مرة واحدة':'Once','بعدد':'Count','نوع العادة':'Habit type','الهدف كل يوم':'Daily target','الوحدة':'Unit','الهدف':'Target','عرض الأسبوع':'Week view',
'قليلٌ يدوم':'A little that lasts','تمّت، قليلٌ يدوم':'Tammat, a little that lasts','تمّت':'Tammat','هكذا يصلك التذكير':'This is how a reminder looks','قراءة ١٠ صفحات 📖':'Read 10 pages 📖','صفحة واحدة تكفي لتبدأ. هذا يومك السادس.':'One page is enough to start. This is your day 6.','عادتان فقط، وتُتمّ يومك ⭐':'Just 2 habits left to complete your day ⭐','بعد ساعة':'In 1 hour','يوم مكتمل، تصبح على خير':'Day complete. Good night','نبتتك كبرت يومًا. ':'Your plant grew one more day. ','نلتقي غدًا مع ':'See you tomorrow with ','نلتقي غدًا.':'See you tomorrow.','نبتتك ما زالت هنا. ابدأ من اليوم بعادة واحدة.':'Your plant is still here. Start today with one habit.','نبتتك عمرها ':'Your plant is ','نبتتك تبدأ مع أول عادة تسجّلها':'Your plant starts with the first habit you log','نبتة صغيرة':'a small plant','نبتة يافعة':'a young plant','شجرة صغيرة':'a small tree','شجرة مزهرة':'a tree in bloom','لو غبت لا تذبل، تنتظرك فقط.':'If you’re away it won’t wilt. It just waits for you.',' اليوم':' today','أيقونة التطبيق':'App icon','تتغيّر على شاشة هاتفك الرئيسية.':'Changes on your phone’s home screen.','أخضر':'Green','توتي':'Berry','أزرق':'Blue','فحمي':'Charcoal','ليلي':'Night','تغيّرت أيقونة التطبيق: ':'App icon changed: ','اعرض رسالة آخر الشهر':'Show the end-of-month letter','أوقف تجربة آخر الليل':'Stop the late-night demo','جرّب آخر الليل (بعد ٩ م)':'Try late night (after 9 PM)','اعرض شاشة الفتح':'Show the splash screen','ابحث عن عادة':'Search habits','لم نجد «':'We couldn’t find “','أضف «':'Add “','لا بأس، اكتبها بنفسك وستكون عادتك الخاصة.':'That’s fine. Write it yourself and it will be your own habit.','شهرك الأول معنا':'Your first month with us','شهر ديسمبر معنا':'Your December with us','سجّلت ':'You logged ','، وأكثر عادة حافظت عليها «':', and the habit you kept up most was “','لم تكن مثاليًا، ولم يكن مطلوبًا منك ذلك. المهم أنك ما زلت هنا.':'You weren’t perfect, and no one asked you to be. What matters is that you’re still here.','ما زال في اليوم متّسع':'There’s still time today','تمّت: التطبيق':'Tammat: app','لنبدأ بخطوة صغيرة':'Let’s start small','اختر عادة واحدة أو اثنتين. القليل الذي يدوم أفضل.':'Pick one habit or two. A little that lasts is better.','تصفّح كل العادات الجاهزة':'Browse all ready-made habits','أو اكتب عادتك بنفسك':'Or write your own habit','أهلًا بعودتك':'Welcome back','ابدأ بأسهل عادة':'Start with the easiest habit','أو سجّل ما فعلته أمس':'Or log what you did yesterday','حجم الخط':'Text size','معاينة: هكذا ستظهر عاداتك':'Preview: this is how your habits will look','للتجربة فقط':'For testing only','جرّب العودة بعد غياب ٣ أيام':'Try coming back after 3 days away',"'صغير'":"'Small'","'عادي'":"'Default'","'كبير'":"'Large'",'أنجزتها اليوم':'Done today','>أنجزتها<':'>Done<',"'غبت ' + (n === 2 ? 'يومين' : n <= 10 ? this.ar(n) + ' أيام' : this.ar(n) + ' يومًا') + '، ولا بأس. ما فات لن يُحسب عليك، ابدأ من اليوم بعادة واحدة.'":"'You were away ' + this.ar(n) + ' days. That’s okay. Missed days won’t count against you. Start today with one habit.'",'شرب ٨ أكواب ماء':'Drink 8 glasses of water','قراءة ١٠ صفحات':'Read 10 pages','مشي ٢٠ دقيقة':'Walk 20 minutes',"'أضف '":"'Add '",
"'مرة'":"'Once'","' هذا الأسبوع'":"' this week'",
'أكملت هدف الأسبوع':'Weekly goal done','كم مرة؟':'How often?','عدد المرات في الأسبوع':'Times per week','خيارات أكثر':'More options','رابط، اسم مختلف لأيام معينة':'Link, a different name on some days','السماح بالتنبيهات':'Allow notifications','أول يوم في الأسبوع':'First day of the week','بياناتك وخصوصيتك':'Your data and privacy','قفل التطبيق بالبصمة':'Lock app with fingerprint','لا يفتحه غيرك':'Only you can open it','عن التطبيق':'About','سياسة الخصوصية':'Privacy policy','اقترح فكرة أو أبلغ عن مشكلة':'Suggest an idea or report a problem','قيّم التطبيق':'Rate the app','الإصدار':'Version','١٫٠٫٠':'1.0.0','حذف حسابي وبياناتي':'Delete my account and data','حذف حسابك وبياناته؟':'Delete your account and its data?','نحذف عاداتك وسجلّك من السحابة نهائيًا خلال ٣٠ يومًا. ما على هاتفك يبقى كما هو.':'We permanently delete your habits and history from the cloud within 30 days. What is on your phone stays as it is.','حذف نهائيًا':'Delete for good','المدينة الحالية':'Current city','عاداتك وسجلّك محفوظة على هاتفك. لا نرى منها شيئًا.':'Your habits and history are kept on your phone. We see none of it.','إذا سجّلت الدخول، نحفظ نسخة في حسابك للمزامنة فقط، ولا يقرؤها أحد غيرك.':'If you sign in, we keep a copy in your account only for sync, and no one else can read it.','لا إعلانات، ولا نبيع بياناتك، ولا نتتبّعك.':'No ads. We never sell your data or track you.','يمكنك حذف حسابك وبياناته في أي وقت من صفحة الحساب.':'You can delete your account and its data at any time from the account page.','آخر نسخة: ':'Last backup: ','لا توجد نسخ بعد':'No backups yet','يبدأ الأسبوع يوم ':'Week starts on ','أُلغي قفل التطبيق':'App lock turned off','سيطلب التطبيق بصمتك عند فتحه':'The app will ask for your fingerprint when it opens','يفتح بريدك برسالة جاهزة إلينا':'Opens your email with a message ready for us','يفتح صفحة التطبيق في Google Play':'Opens the app page on Google Play','أسبوعان متتاليان':'2 weeks in a row',' أسابيع متتالية':' weeks in a row',' أسبوعًا متتاليًا':' weeks in a row',"' من ٣ أسابيع'":"' of 3 weeks'",'كل أسبوع هذا الشهر':'Every week this month','كل أسبوع تكمله يُحسب':'Every week you complete counts','أيام محددة':'Set days','عدد في الأسبوع':'Times a week',"'مرتان'":"'Twice'",' في الأسبوع، في أي يوم تختاره':' a week, on any day you choose',"' في الأسبوع'":"' a week'",'نذكّرك الساعة ':'We will remind you at ',"'نذكّرك '":"'We will remind you '",'». سيطلب الهاتف إذنك مرة واحدة فقط.':'”. Your phone will ask for permission only once.',"'بـ «'":"'For “'",'حُذف حسابك، وعاداتك باقية على هذا الهاتف':'Your account was deleted. Your habits stay on this phone.',' من ٣ أسابيع':' of 3 weeks',

'نحتفظ بآخر ١٠ نسخ، والأقدم يُحذف تلقائيًا.':'We keep your last 10 backups and delete older ones automatically.','حُفظت أول نسخة تلقائية، والتالية يوم الجمعة':'First automatic backup saved. The next one is on Friday','تمت الاستعادة':'Restored',
'لا توجد نسخ بعد. احفظ نسخة على هاتفك، أو شغّل النسخة التلقائية.':'No backups yet. Save one to your phone, or turn on automatic backups.',

'احفظ عاداتك في حسابك':'Save your habits to your account','سجّل الدخول بجوجل لتنقلها إلى أي هاتف ولا تضيع.':'Sign in with Google to move them to any phone and never lose them.','الدخول بحساب جوجل':'Sign in with Google','حسابك على جوجل':'Your Google account',
'التنبيهات مقفلة من الهاتف':'Notifications are off on your phone','لن تصلك أي تذكيرات حتى تسمح بها.':'You won’t get any reminders until you allow them.','افتح إعدادات الهاتف':'Open phone settings','سمحت بالتنبيهات':'Notifications allowed',
'دمج العادات':'Merge habits','استبدال عادات الهاتف':'Replace phone habits','استبدال عاداتي بالملف':'Replace my habits with the file','في حسابك عادات أخرى':'Your account has other habits',
'تأكد أنه ملف نسخة احتياطية (JSON) صدّرته من تمّت.':'Make sure it is a backup (JSON) file exported from Tammat.','تعذّر حفظ الملف. حاول مرة أخرى.':'Couldn’t save the file. Try again.','حُفظ الملف: ':'File saved: ',
'دُمج السجل، ولا عادات جديدة':'History merged, no new habits','استُبدلت عادات الهاتف بعادات حسابك':'Phone habits replaced with your account’s','استُبدلت عاداتك بالملف':'Your habits were replaced with the file',
'متزامنة':'Synced','آخر مزامنة منذ دقيقتين':'Last synced 2 minutes ago','جارٍ المزامنة…':'Syncing…','لحظات وتنتهي':'Just a moment','لا يوجد اتصال بالإنترنت':'No internet connection','تُحفظ تغييراتك على الهاتف، وتُزامن عند الاتصال.':'Your changes are saved on the phone and sync when you’re back online.',
'تعذّرت المزامنة':'Sync failed','آخر مزامنة ناجحة أمس ١١:٢٠ م':'Last successful sync yesterday 11:20 PM','بدون إنترنت':'Offline','متصلة':'Online','خطأ':'Error','بدون إنترنت · ستُزامن لاحقًا':'Offline · will sync later',
'زامن الآن (يحتاج إنترنت)':'Sync now (needs internet)','زامن الآن':'Sync now','تمت المزامنة':'Synced','تُحفظ كل تغييراتك في حسابك تلقائيًا':'All your changes are saved to your account automatically','زامن يدويًا من «زامن الآن»':'Sync manually with “Sync now”','المزامنة التلقائية':'Auto sync',
'سجّلت الخروج، وعاداتك باقية على الهاتف':'Signed out. Your habits stay on this phone','بياناتك في أمان':'Your data is safe','المزامنة متوقفة الآن':'Sync is paused','عاداتك محفوظة على هاتفك':'Your habits are saved on your phone','متزامنة مع حسابك · منذ دقيقتين':'Synced with your account · 2 minutes ago','ستُزامن عند عودة الاتصال':'Will sync when you’re back online','سجّل الدخول بجوجل من الإعدادات لحفظها في حسابك أيضًا':'Sign in with Google in Settings to save them to your account too',
'الحساب':'Account','تسجيل الخروج':'Sign out','تسجيل الخروج؟':'Sign out?','عند تسجيل الخروج تبقى عاداتك على هذا الهاتف.':'When you sign out, your habits stay on this phone.','تبقى عاداتك على هذا الهاتف، ولن تُزامن حتى تسجّل الدخول مرة أخرى.':'Your habits stay on this phone and won’t sync until you sign in again.',
'للتجربة فقط: جرّب حالات المزامنة':'Demo only: try the sync states','حالة المزامنة للتجربة':'Demo sync state','حاول مرة أخرى':'Try again',

'عادة لم تفوّتها يومًا':'1 habit you never missed','عادتان لم تفوّتهما يومًا':'2 habits you never missed','عادات لم تفوّتها يومًا':'habits you never missed',
'أبرز ما في شهرك':'Highlight of your month','أبرز ما في عامك':'Highlight of your year','مقارنة بالشهر الماضي':'Compared with last month','مقارنة ببداية العام':'Compared with January',
'الماضي':'Last','هذا الشهر':'This month','كما هو':'Same','أكبر تحسّن لك هذا الشهر':'Your biggest improvement this month','زادت كل واحدة':'each up','زادت':'up','أقوى عاداتك هذا العام':'Your strongest habit this year','الآن':'Now',
'الفرائض، السنن الرواتب، الضحى، الوتر':'Obligatory prayers, Sunnah prayers, Duha, Witr','الصباح، المساء، الاستغفار، النوم، الصلاة على النبي ﷺ':'Morning, evening, istighfar, bedtime, salawat',
'سورة الملك، سورة الكهف يوم الجمعة، الورد اليومي':'Al-Mulk, Al-Kahf on Friday, daily portion','الأيام البيض، الاثنين والخميس، عشر ذي الحجة':'White days, Mon & Thu, first 10 of Dhul-Hijjah',
'تظهر كل عادة في أيامها فقط. مرتبة من الأسهل للأصعب.':'Each habit shows only on its days. Sorted from easiest to hardest.','مرتبة من الأسهل للأصعب. اختر ما يناسبك.':'Sorted from easiest to hardest. Pick what suits you.',
'صحتي وحياتي':'Health & life','شرب الماء، المشي، القراءة، النوم مبكرًا':'Water, walking, reading, sleeping early','المشي ٢٠ دقيقة':'Walk 20 minutes','القراءة ١٠ صفحات':'Read 10 pages','النوم مبكرًا':'Sleep early','٨ أكواب':'8 glasses',
'لا عادات بعد':'No habits yet','ابدأ بعادة واحدة صغيرة. اختر من العادات الجاهزة أو اكتب عادتك.':'Start with one small habit. Pick a ready-made one or write your own.','أضف أول عادة':'Add your first habit',
'لا عادات بعد. أضف أول عادة لك.':'No habits yet. Add your first one.','أضف عادة':'Add a habit','إضافة عادة':'Add a habit','اكتب عادة جديدة':'Write a new habit','بالاسم والوقت الذي يناسبك':'With the name and time you choose','أو اختر من العادات الجاهزة':'Or pick a ready-made habit',
'المس الخط أو اسحب عليه لعرض أي يوم':'Tap or slide along the line to see any day','المتوسط ':'Average ','أيامك':'Your days','يومًا بيوم':'Day by day','شهرًا بشهر':'Month by month','مسارك':'Your trend','شكل الرسم':'Chart style','عمود لكل يوم، المس أي يوم لعرض تفاصيله':'One bar per day. Tap a day for details','نسبة إنجازك كل يوم مقارنة بالشهر الماضي':'Your daily rate compared with last month','متوسط إنجازك في كل شهر':'Your average for each month','كل مربع يوم، ولونه على قد إنجازك':'Each square is a day, colored by how much you did','أيامك في ٢٠٢٦':'Your days in 2026','نسبة إنجازك هذا العام':'Your rate this year','أفضل شهر لك':'Your best month','ديسمبر':'December','نوفمبر':'November','أقصى عدد ١٠٠٠٠ مرة':'Max 10,000 times','العدد كبير. أقصى عدد ١٠٠٠٠ مرة':'Too high. Max is 10000 times','العودة إلى هذا الأسبوع':'Back to this week','عدد تختاره أنت':'A number you choose','وردك اليومي':'Your daily count','عدد آخر':'Other','مرة كل يوم':'times a day','اكتب العدد':'Type the number','عدد الورد اليومي':'Daily count','اكتب عدد الورد أولًا':'Type your daily count first','الاثنين والخميس، الأيام البيض، عشر ذي الحجة':'Monday and Thursday, White Days, first days of Dhu al-Hijjah','صيام العشر من ذي الحجة':'Fast the first days of Dhu al-Hijjah','من ١ إلى ٩، ويوم ١٠ هو العيد':'Days 1 to 9; the 10th is Eid','١ إلى ٩ ذو الحجة':'Dhu al-Hijjah 1 to 9','الفرائض':'Obligatory prayers','السنن':'Sunnah prayers','الأذكار':'Adhkar','القرآن':'Quran','يوم الجمعة':'Friday','البر والصدقة':'Kindness and charity','عادات عامة':'General habits','الصلوات الخمس في وقتها':'The five prayers on time','السنن الرواتب':'Regular sunnah prayers','١٢ ركعة مع الصلوات':'12 rakʿahs with the prayers','صلاة الضحى':'Duha prayer','الوتر':'Witr','أذكار النوم':'Bedtime adhkar','الاستغفار':'Istighfar','الصلاة على النبي ﷺ':'Salawat on the Prophet ﷺ','سورة الملك قبل النوم':'Surat al-Mulk before sleep','حفظ آية جديدة':'Memorize a new verse','سورة الكهف':'Surat al-Kahf','الإكثار من الصلاة على النبي ﷺ':'Extra salawat on the Prophet ﷺ','صيام الاثنين والخميس':'Fast Monday and Thursday','صيام الأيام البيض':'Fast the White Days','بر الوالدين':'Honor your parents','صلة الرحم':'Keep family ties','صدقة الجمعة':'Friday charity','زيارة أو مكالمة':'A visit or a call','تواصل مع قريب':'Reach out to a relative','ولو بالقليل':'Even a little','الرواتب، الضحى، الوتر':'Rawatib, Duha, Witr','اختر السنن التي تحب أن تواظب عليها.':'Choose the sunnah prayers you want to keep up.','الصباح، المساء، النوم، الاستغفار':'Morning, evening, bedtime, istighfar','اختر الأذكار التي تحب أن تضيفها.':'Choose the adhkar you want to add.','ورد يومي، سورة الملك':'Daily portion, al-Mulk','اختر ما يناسبك من ورد القرآن.':'Choose what suits you from your Quran routine.','سورة الكهف، الصلاة على النبي ﷺ':'al-Kahf, salawat on the Prophet ﷺ','عادات تظهر يوم الجمعة فقط.':'Habits that show on Fridays only.','الاثنين والخميس، الأيام البيض':'Monday and Thursday, White Days','لمن يريد خطوة أكبر. تظهر كل عادة في أيامها فقط.':'For a bigger step. Each habit shows only on its own days.','ابدأ بيوم واحد في الأسبوع، وزِد عندما تتعوّد.':'Start with one day a week, and add more once it feels natural.','بر الوالدين، صلة الرحم، صدقة الجمعة':'Parents, family ties, Friday charity','عادات أسبوعية، وليست يومية. اختر اليوم الذي يناسبك.':'Weekly habits, not daily. Pick the day that suits you.','شرب الماء، النوم بدري، القراءة، المشي':'Water, early sleep, reading, walking','عادات بسيطة لكل يوم.':'Simple everyday habits.','الصيام، التراويح، جزء يوميًا':'Fasting, Taraweeh, a juz a day','العادات الجاهزة':'Ready-made habits','الفرائض تُضاف بضغطة. افتح أي باقة أخرى واختر منها ما يناسبك.':'Obligatory prayers add with one tap. Open any other pack and pick what suits you.','رجوع إلى الباقات':'Back to packs','يوم العادة':'Habit day','بداية':'Beginner','متوسط':'Intermediate','متقدم':'Advanced','عامة':'General','مواسم':'Seasons','تُضاف بضغطة':'Adds with one tap','اختر عادة واحدة على الأقل':'Choose at least one habit','مرة في الأسبوع':'Once a week','أيام ١٣ و١٤ و١٥ هجري':'Hijri days 13, 14 and 15','سبت':'Sat','أحد':'Sun','اثنين':'Mon','ثلاثاء':'Tue','أربعاء':'Wed','خميس':'Thu','جمعة':'Fri','ترتيب خاص لهذا اليوم':'Custom order for this day','الترتيب لـ':'Order for','المس النقاط لحظة، ثم اسحب':'Touch the dots for a moment, then drag','شغّل «ترتيب خاص» لترتيب هذا اليوم':'Turn on “Custom order” to reorder this day','اختر اليوم':'Choose a day','كل الأيام':'All days','سيُحذف الترتيب الخاص بهذا اليوم، ولن تتغيّر بقية الأيام.':'This day’s custom order will be removed. Other days won’t change.','الأساسي':'Default','عاداتك اليوم':'Your habits today','عادات هذا اليوم':'Habits this day','كلها تمت':'All done','لا بأس، المهم ألّا يفوتك يومان متتاليان':'That’s fine. Just don’t miss two days in a row','لون التطبيق':'App colour','تيل':'Teal','توتي':'Berry','أزرق بحري':'Sea blue','فحمي':'Charcoal','أيام الأسبوع':'Days of the week','صحّح العدد إن لزم':'Fix the number if needed','✓ اكتملت عادة اليوم':'✓ Done for today','أحسنت. يبدأ العدّ من جديد غدًا.':'Well done. The count starts again tomorrow.','حفظ':'Save','سلسلتك محمية: ما معنى هذا؟':'Streak protected: what does this mean?','بداية موفقة':'Great start','بداية جديدة':'Fresh start','محمية: ما معنى هذا؟':'Protected: what does this mean?','سلسلتك محمية':'Your streak is protected','يومٌ واحد فائت لا يكسر السلسلة.':'One missed day doesn’t break your streak.','لك حماية واحدة كل أسبوع، تتجدد يوم السبت.':'You get one protection per week. It renews on Saturday.','يومان متتاليان يكسران السلسلة.':'Two missed days in a row break it.','فهمت':'Got it','الباهت يعني تمت. المس أي يوم لعرض تفاصيله.':'Faded means done. Tap any day to see its plan.','اليوم السابق':'Previous day','اليوم التالي':'Next day','لا عادات في هذا اليوم.':'No habits on this day.','محمية':'Protected','غدًا':'Tomorrow','تعديل':'Edit','اختر يومًا من التقويم':'Pick a day from the calendar',
'أنجزتها أمس':'Done yesterday','أنجزتها':'Done','تمت لأمس: ':'Done for yesterday: ','اكتملت عادة أمس':'Yesterday’s habit is complete','اكتملت عادة اليوم':'Today’s habit is complete','سُجّلت لأمس فقط، ولا تغيّر عدد اليوم.':'Saved for yesterday only. Today’s count stays the same.','أمس':'Yesterday','اكتب العدد بنفسك':'Type the number','عدّ بالضغط':'Tap to count','وصلت للهدف، أحسنت':'Goal reached. Well done','المس الشاشة للعدّ':'Tap the screen to count',
'يُحفظ تلقائيًا':'Saved automatically','إنهاء':'Finish','سلسلتك محمية':'Your streak is protected','سلسلتك محمية: يوم واحد فائت لا يكسرها':'Streak protected: one missed day doesn’t break it','حدّد المدينة':'Set city','من':'of',
'ستختفي العادة وسجلّها كله من التطبيق.':'The habit and all its history will be removed from the app.',
}

PROT = lambda line: ('prD() { return this._prd' in line or 'prNorm(t)' in line or 'prDig(t)' in line or line.lstrip().startswith('en(t)') or "this.prLang() === 'ar' ?" in line)
AR = r'\u0621-\u064A\u0640-\u0652\u0670'
keys = sorted(D, key=len, reverse=True)
rx = re.compile('|'.join('(?<![%s])%s(?![%s])' % (AR, re.escape(k), AR) for k in keys))
DIG = str.maketrans('٠١٢٣٤٥٦٧٨٩٪٬،؟؛', '0123456789%,,?;')
out = []
for line in t.split('\n'):
    if PROT(line): out.append(line); continue
    line = rx.sub(lambda m: D[m.group(0)], line)
    line = line.translate(DIG).replace('«', '“').replace('»', '”')
    out.append(line)
t = '\n'.join(out).replace('@@AR@@', 'العربية')
bad = []
for i, line in enumerate(t.split('\n'), 1):
    if PROT(line) or line.lstrip().startswith('//'): continue
    for m in re.finditer(r'[\u0600-\u06FF][^<>"\'{}]{0,60}', line):
        if 'العربية' in line[max(0, m.start()-2):m.end()+2] and 'lang="ar"' in line: continue
        bad.append('%d: %s' % (i, m.group(0)))
if missed or bad:
    raise SystemExit('\n'.join(['NO MATCH: ' + x[:200] for x in missed] + ['LEFT IN ARABIC: ' + x for x in bad]))
for name, part in zip(('app.en.html', 'app.en.js'), t.split(SPLIT)):
    open(sys.argv[3] + '/' + name, 'w', encoding='utf-8').write(part)
