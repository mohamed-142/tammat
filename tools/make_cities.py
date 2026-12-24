#!/usr/bin/env python3
"""Makes src/cities.js, the offline city list, from GeoNames (geonames.org, CC BY 4.0).
Usage: make_cities.py cities5000.json   (the file inside the geonamescache package on PyPI)
Arab countries: towns from 10,000 people. Other Muslim-majority countries: 120,000. Everywhere else: 200,000."""
import json, re, sys, unicodedata
from collections import Counter
ARAB = 'EG SA AE KW QA BH OM YE JO PS LB SY IQ LY TN DZ MA SD MR SO DJ KM'.split()
MUSLIM = 'TR PK BD ID MY BN IR AF UZ KZ KG TJ TM AZ NG SN ML NE GM GN SL TD AL XK BA MV'.split()
LETTERS = re.compile(r'^[ء-ي\u064b-\u0652 ]+$')
SKIP = re.compile(r'^(استان|مدينة|مدينه|محافظة|ولاية|بلدة|قسم|مركز|واحة) ')
DROP = {'Old City', 'East Jerusalem', 'West Jerusalem', 'Wadi al-Joz', 'The Palm Jumeirah', 'Ar Rumaylah', 'Kampung Larkin Lama', 'Woodlands', 'Yishun New Town', 'Umm Lakhba'}
# names that GeoNames spells wrongly or lists under an old form
FIX = dict(x.split('=') for x in """Suez=السويس;Cairo=القاهرة;Siwah=سيوة;Makkah=مكة المكرمة;Mecca=مكة المكرمة;Madinah=المدينة المنورة;Medina=المدينة المنورة;Jerusalem=القدس;Khartoum=الخرطوم;Kassala=كسلا
El Obeid=الأبيض;Kosti=كوستي;Tyre=صور;Nabatiye et Tahta=النبطية;Tartus=طرطوس;Al Qamishli=القامشلي;Dara=درعا;Setif=سطيف;Chlef=الشلف;Karbala=كربلاء;Ajman=عجمان;Ras Al Khaimah=رأس الخيمة;Seeb=السيب;Ibri=عبري
Az Zaayin=الظعاين;Al Khawr=الخور;Lahij=لحج;Haifa=حيفا;Istanbul=إسطنبول;Gaziantep=غازي عنتاب;London=لندن;Glasgow=غلاسكو;Chicago=شيكاغو;Los Angeles=لوس أنجلوس;Queens=كوينز;Amman=عمّان;Tripoli=طرابلس;Dallas=دالاس
Al Ghanayim=الغنايم;Safwa=صفوى;As Santah=السنطة;Sidi Barani=سيدي براني;Nag Hammadi=نجع حمادي;Madinat Wadi an Natrun=وادي النطرون;Burj al Arab al Jadidah=برج العرب الجديدة;Aley=عاليه;Jounieh=جونية
Ankara=أنقرة;Rome=روما;Barcelona=برشلونة;Milan=ميلانو;Quito=كيتو;Lima=ليما;Manila=مانيلا;Kayseri=قيصرية;Munich=ميونخ;Koln=كولونيا;Oslo=أوسلو;Tehran=طهران;Marseille=مرسيليا;Ottawa=أوتاوا;Edmonton=إدمونتون;Sydney=سيدني
Astana=أستانا;Bursa=بورصة;Abuja=أبوجا;Quetta=كويتا;Rotterdam=روتردام;Tbilisi=تبليسي;Ashgabat=عشق آباد;Abidjan=أبيدجان;San Jose=سان خوسيه;Harare=هراري;Dar es Salaam=دار السلام;Libreville=ليبرفيل;Lome=لومي
Mexico City=مدينة المكسيك;Freetown=فريتاون;Jos=جوس;Cebu City=سيبو;Bucharest=بوخارست;Odesa=أوديسا;Luanda=لواندا;Buenos Aires=بوينس آيرس""".replace('\n', ';').split(';'))

# towns that GeoNames has without an Arabic name
NAMES = dict(x.split('=') for x in """353225=مدينة نصر;360890=الخصوص;353802=كوم أمبو;353219=مدينة السادس من أكتوبر;361179=الحوامدية;358600=بوش;347907=سنورس;361473=البدرشين;362865=أبو النمرس;12640357=الخارجة;356000=حوش عيسى;360928=الخانكة;352679=مشتول السوق;358970=بسيون;347542=طامية;353223=مدينة السادات;355595=إهناسيا;362882=أبو المطامير;358388=دراو
106297=حفر الباطن;101732=عنيزة;110325=الدوادمي;103369=بيشة;12495725=بارق;103035=رابغ;109253=الليث;110619=أبو عريش;101313=طريف;13512674=لوسيل;286647=صحم;2216885=الزاوية;2213618=قصر بن غشير;2210394=تاجوراء;10303650=سيميل;92511=قلعة سكر
379302=الجنينة;379149=المناقل;380129=الدويم;377108=برام;2529013=تمارة;10374934=آيت ملول;2552615=دار بوعزة;2556272=برشيد;2558470=الخميسات;2545957=إنزكان;2544001=القصر الكبير;2530048=تاوريرت;2554006=بوسكورة;2548830=الفقيه بن صالح;2549979=قلعة السراغنة;2532945=سيدي سليمان
2548489=جرسيف;2539134=أولاد تايمة;2556018=بن جرير;2528659=تيفلت;2537545=صفرو;2548818=الفنيدق;2526488=اليوسفية;2542987=مرتيل;2562055=الصخيرات;2540810=وزان;2555519=بنسليمان;2542898=المضيق;2536074=سيدي بنور;2542227=ميدلت
2498392=العلمة;2508287=عين البيضاء;2487772=مسعد;2508737=آفلو;2497849=الخروب;2490584=مغنية;2494073=حاسي بحبح;2479247=السوقر;2481246=سيدي عيسى;2504072=البسباس;2501404=الشريعة;2508002=عين مليلة;2489865=المشرية;2487293=المحمدية;2491578=القليعة;2479609=سيق
2467243=ساقية الدائر;11204413=المروج;2467242=ساقية الزيت;2473540=المرسى;2472431=بن قردان;2467920=قربة;2473483=القلعة الكبرى;2473496=المكنين""".replace('\n', ';').split(';'))

def arabic(c):
    if str(c['geonameid']) in NAMES: return NAMES[str(c['geonameid'])]
    if latin(c['name']) in FIX: return FIX[latin(c['name'])]
    v = [re.sub('[\u064b-\u0652]', '', x).strip() for x in c['alternatenames'] if LETTERS.match(x) and not re.search('ى[ء-ي]|ئا', x)]
    n = Counter(x for x in v if len(x) > 1)
    if not n: return ''
    if c['countrycode'] not in ARAB: return max(n, key=lambda x: (n[x], not re.search('[أإآ].*[أإآ]', x), -len(x)))
    # the full, correctly spelled form: with the article, hamzas and a closed taa
    return max(n, key=lambda x: (not SKIP.match(x), x.startswith('ال'), x.endswith('ة') - x.endswith('ه') - x.endswith('ى') * (c['name'][-1] == 'i'), len(re.findall('[أإآ]', x)), n[x], -len(x)))

def latin(s): return re.sub("[‘’ʻʼ`']", '', ''.join(x for x in unicodedata.normalize('NFD', s) if not unicodedata.combining(x))).replace('đ', 'd').replace('ı', 'i')

# places that GeoNames puts in the wrong spot, and new cities it does not know yet
MOVE = {'6th of October City': (29.973, 30.944)}
NEW = [('nac', 'العاصمة الإدارية الجديدة', 'New Administrative Capital', 'EG', 30.015, 31.735, 'Africa/Cairo', 100_000)]

# towns that GeoNames lists under an old or a wrong governorate
GOV = {'القاهرة الجديدة': '11', 'إسنا': '28', 'أرمنت': '28', 'التل الكبير': '07', 'القصاصين': '07', 'مدينة السادات': '09', 'عزبة البرج': '20'}

rows, zones, seen = [], [], set()
for c in sorted(json.load(open(sys.argv[1], encoding='utf-8')).values(), key=lambda c: -c['population']):
    cc, ar = c['countrycode'], arabic(c)
    if c['population'] < (10_000 if cc in ARAB else 120_000 if cc in MUSLIM else 200_000): continue
    if cc in ARAB and not ar or latin(c['name']) in DROP: continue
    if c['name'] == 'Jerusalem': cc = ''
    if (cc, ar or c['name']) in seen: continue
    seen.add((cc, ar or c['name']))
    if c['timezone'] not in zones: zones.append(c['timezone'])
    lat, lng = MOVE.get(c['name'], (c['latitude'], c['longitude']))
    rows.append('%d|%s|%s|%s|%.3f|%.3f|%d|%d' % (c['geonameid'], ar, latin(c['name']), cc, lat, lng, zones.index(c['timezone']), round(c['population'] / 1000)) + ('|' + GOV.get(ar, c['admin1code']) if cc == 'EG' else ''))
rows += ['%s|%s|%s|%s|%.3f|%.3f|%d|%d' % (i, a, e, cc, lat, lng, zones.index(z), pop / 1000) + '|11' for i, a, e, cc, lat, lng, z, pop in NEW]
with open('src/cities.js', 'w', encoding='utf-8') as f:
    f.write('// Made by tools/make_cities.py from GeoNames (geonames.org, CC BY 4.0). One city per line, biggest first:\n// id|Arabic name|English name|country|latitude|longitude|index in ZONES|thousands of people|governorate, in Egypt\n')
    f.write('export const ZONES = %s;\nexport const CITIES = `%s`;\n' % (json.dumps(zones), '\n'.join(rows)))
print(len(rows), 'cities')
