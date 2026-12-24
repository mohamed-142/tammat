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
DROP = {'Old City', 'East Jerusalem', 'West Jerusalem'}
# names that GeoNames spells wrongly or lists under an old form
FIX = dict(x.split('=') for x in """Suez=السويس;Cairo=القاهرة;Siwah=سيوة;Makkah=مكة المكرمة;Mecca=مكة المكرمة;Madinah=المدينة المنورة;Medina=المدينة المنورة;Jerusalem=القدس;Khartoum=الخرطوم;Kassala=كسلا
El Obeid=الأبيض;Kosti=كوستي;Tyre=صور;Nabatiye et Tahta=النبطية;Tartus=طرطوس;Al Qamishli=القامشلي;Dara=درعا;Setif=سطيف;Chlef=الشلف;Karbala=كربلاء;Ajman=عجمان;Ras Al Khaimah=رأس الخيمة;Seeb=السيب;Ibri=عبري
Az Zaayin=الظعاين;Al Khawr=الخور;Lahij=لحج;Haifa=حيفا;Istanbul=إسطنبول;Gaziantep=غازي عنتاب;London=لندن;Glasgow=غلاسكو;Chicago=شيكاغو;Los Angeles=لوس أنجلوس;Queens=كوينز;Amman=عمّان;Tripoli=طرابلس;Dallas=دالاس
Al Ghanayim=الغنايم;Safwa=صفوى;As Santah=السنطة;Sidi Barani=سيدي براني;Nag Hammadi=نجع حمادي;Madinat Wadi an Natrun=وادي النطرون;Burj al Arab al Jadidah=برج العرب الجديدة;Aley=عاليه;Jounieh=جونية
Ankara=أنقرة;Rome=روما;Barcelona=برشلونة;Milan=ميلانو;Quito=كيتو;Lima=ليما;Manila=مانيلا;Kayseri=قيصرية;Munich=ميونخ;Koln=كولونيا;Oslo=أوسلو;Tehran=طهران;Marseille=مرسيليا;Ottawa=أوتاوا;Edmonton=إدمونتون;Sydney=سيدني
Astana=أستانا;Bursa=بورصة;Abuja=أبوجا;Quetta=كويتا;Rotterdam=روتردام;Tbilisi=تبليسي;Ashgabat=عشق آباد;Abidjan=أبيدجان;San Jose=سان خوسيه;Harare=هراري;Dar es Salaam=دار السلام;Libreville=ليبرفيل;Lome=لومي
Mexico City=مدينة المكسيك;Freetown=فريتاون;Jos=جوس;Cebu City=سيبو;Bucharest=بوخارست;Odesa=أوديسا;Luanda=لواندا;Buenos Aires=بوينس آيرس""".replace('\n', ';').split(';'))

def arabic(c):
    if latin(c['name']) in FIX: return FIX[latin(c['name'])]
    v = [re.sub('[\u064b-\u0652]', '', x).strip() for x in c['alternatenames'] if LETTERS.match(x) and not re.search('ى[ء-ي]|ئا', x)]
    n = Counter(x for x in v if len(x) > 1)
    if not n: return ''
    if c['countrycode'] not in ARAB: return max(n, key=lambda x: (n[x], not re.search('[أإآ].*[أإآ]', x), -len(x)))
    # the full, correctly spelled form: with the article, hamzas and a closed taa
    return max(n, key=lambda x: (not SKIP.match(x), x.startswith('ال'), x.endswith('ة') - x.endswith('ه') - x.endswith('ى') * (c['name'][-1] == 'i'), len(re.findall('[أإآ]', x)), n[x], -len(x)))

def latin(s): return re.sub("[‘’ʻʼ`']", '', ''.join(x for x in unicodedata.normalize('NFD', s) if not unicodedata.combining(x))).replace('đ', 'd').replace('ı', 'i')

rows, zones, seen = [], [], set()
for c in sorted(json.load(open(sys.argv[1], encoding='utf-8')).values(), key=lambda c: -c['population']):
    cc, ar = c['countrycode'], arabic(c)
    if c['population'] < (10_000 if cc in ARAB else 120_000 if cc in MUSLIM else 200_000): continue
    if cc in ARAB and not ar or c['name'] in DROP: continue
    if c['name'] == 'Jerusalem': cc = ''
    if (cc, ar or c['name']) in seen: continue
    seen.add((cc, ar or c['name']))
    if c['timezone'] not in zones: zones.append(c['timezone'])
    rows.append('%d|%s|%s|%s|%.3f|%.3f|%d' % (c['geonameid'], ar, latin(c['name']), cc, c['latitude'], c['longitude'], zones.index(c['timezone'])))
with open('src/cities.js', 'w', encoding='utf-8') as f:
    f.write('// Made by tools/make_cities.py from GeoNames (geonames.org, CC BY 4.0). One city per line, biggest first:\n// id|Arabic name|English name|country|latitude|longitude|index in ZONES\n')
    f.write('export const ZONES = %s;\nexport const CITIES = `%s`;\n' % (json.dumps(zones), '\n'.join(rows)))
print(len(rows), 'cities')
