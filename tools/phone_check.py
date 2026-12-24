#!/usr/bin/env python3
"""Tries the built file on an Android phone or emulator, the way a person would. Usage: phone_check.py tammat.apk SCREENS_DIR
Needs adb. Stops at the first step that does not work; screenshots are kept either way."""
import os, re, subprocess, sys, time
import xml.etree.ElementTree as ET
APK, OUT = sys.argv[1], sys.argv[2]
APP = 'app.tammat.habits.test'
os.makedirs(OUT, exist_ok=True)
shots = 0

def adb(*a, ok=True):
    r = subprocess.run(['adb', *a], capture_output=True, text=True, timeout=120)
    if ok and r.returncode: raise SystemExit('adb %s: %s' % (' '.join(a), r.stdout + r.stderr))
    return r.stdout
def sh(c, ok=True): return adb('shell', c, ok=ok)
def shot(name):
    global shots; shots += 1
    with open('%s/%02d-%s.png' % (OUT, shots, name), 'wb') as f: f.write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True, timeout=60).stdout)
def screen():
    # without the rm, a look that fails would show the screen from the time before
    said = sh('rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml 2>&1', ok=False).strip()
    if 'dumped' not in said: print('could not read the screen:', said[-200:], flush=True)
    return sh('cat /sdcard/ui.xml', ok=False)
def nodes(xml):
    try: return list(ET.fromstring(xml).iter('node'))
    except ET.ParseError: return []
def find(text, wait=20, only={}):
    end = time.time() + wait; looks = 0
    while True:
        for n in nodes(screen()):
            b = re.match(r'\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]', n.get('bounds', ''))
            if b and all(n.get(k) == v for k, v in only.items()) and any(re.search(text, n.get(k, '')) for k in ('text', 'content-desc')):
                x1, y1, x2, y2 = map(int, b.groups())
                if x2 > x1 and y2 - y1 > 8 and y1 > 0: return (x1 + x2) // 2, (y1 + y2) // 2
        if time.time() > end: shot('stuck'); print(re.findall('(?:text|content-desc)="([^"]+)"', screen())); print(sh('logcat -d -t 4000 | grep -iE "tammat|biometric|chromium|am_|ActivityManager: (Kill|Process)" | tail -60', ok=False)); raise SystemExit('Not on the screen: ' + text)
        looks += 1
        # a slow emulator sometimes says that its own screens do not answer; the app itself must never do that
        ui = screen()
        if 'android:id/aerr_wait' in ui and 'Tammat' not in ui:
            x1, y1, x2, y2 = map(int, re.search(r'aerr_wait"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', ui).groups()); sh('input tap %d %d' % ((x1 + x2) // 2, (y1 + y2) // 2)); end += 15
        if looks > 2 and wait <= 20: sh('input swipe 500 1300 500 900 400') # further down the page
        time.sleep(1)
def tap(text, wait=20, only={}):
    x, y = find(text, wait, only); sh('input tap %d %d' % (x, y)); time.sleep(1); print('tapped', text, flush=True)
def force_stop():
    # Android clears up after a stopped app for a moment, and can take a newly opened one away with it
    sh('am force-stop ' + APP); end = time.time() + 10
    while time.time() < end and sh('pidof ' + APP, ok=False).strip(): time.sleep(.5)
    time.sleep(2)
def start(): sh('am start -W -n %s/app.tammat.habits.MainActivity' % APP)
def opened():
    # the opening animation covers a page that already answers searches, so wait until it is gone
    start(); end = time.time() + 40
    while time.time() < end:
        ui = screen()
        if re.search('A little that lasts|قليلٌ يدوم', ui) is None and re.search('Progress|التقدّم', ui): time.sleep(1); return
        time.sleep(1)
    shot('stuck'); print('app process: [%s]' % sh('pidof ' + APP, ok=False).strip()); print(sh('logcat -d -b crash -t 200', ok=False)[-8000:])
    print(sh('logcat -d -t 6000 | grep -iE "tammat|chromium|capacitor|WebView|lowmemory|ActivityManager: (Kill|Process|Start)|ActivityTaskManager: (START|Force)" | tail -80', ok=False))
    raise SystemExit('The app did not finish opening')

adb('install', '-r', APK)
sh('settings put secure show_ime_with_hard_keyboard 0') # typing comes from adb; an on-screen keyboard would move the page while it is being tapped
sh('logcat -c'); start(); time.sleep(1.2); shot('opening')
tap("Get started|Let.s (start|go|begin)|لنبدأ", 40); shot('first-day')
# the first habits: a draft until the button adds them, also after going back
tap('^Choose your first|^اختر عاداتك'); tap('Quran, 2 pages|صفحتان من القرآن'); shot('first-habits'); sh('input keyevent KEYCODE_BACK'); time.sleep(1)
tap('^Finish choosing|^أكمل اختيارك'); tap('^Add 1 habit and start|^أضف عادة واحدة وابدأ'); find('Quran, 2 pages|صفحتان من القرآن'); shot('added')
# a habit of one's own, at the time the editor suggests (8 PM)
def write(name):
    tap('^\\s*(Habits|العادات)\\s*$'); tap('^\\W*(Add a habit|أضف عادة)'); tap('Write (your own|a new habit)|اكتب عاد')
    if name:
        tap('^(New habit|عادة جديدة)$', only={'class': 'android.widget.EditText'}); sh('input keyevent KEYCODE_MOVE_END'); sh('input keyevent ' + ' '.join(['KEYCODE_DEL'] * 12)); sh('input text ' + name.replace(' ', '%s')); time.sleep(2)
write('Walk 20 minutes'); shot('own-habit'); tap('^\\s*(Save|حفظ)\\s*$'); time.sleep(2); shot('ask')
tap('Allow notifications|السماح بالتنبيهات'); time.sleep(1); shot('permission')
tap('^\\s*(Allow|السماح)\\s*$'); time.sleep(1); tap('^\\s*(Today|اليوم)\\s*$'); shot('today')
print(sh('dumpsys alarm | grep -A3 "app.tammat.habits" | head -12', ok=False))
# jump to a minute before the habit's time and wait for its notification
sh('su root settings put global auto_time 0', ok=False)
day = sh('date +%m%d').strip(); year = sh('date +%Y').strip()
print(sh('su root date %s1959%s.50' % (day, year), ok=False)); sh('input keyevent KEYCODE_HOME')
for _ in range(40):
    time.sleep(3)
    if 'app.tammat.habits' in sh('dumpsys notification --noredact | grep "NotificationRecord"', ok=False): break
else: print(sh('date'), sh('dumpsys alarm | grep -B2 -A8 tammat | head -60', ok=False)); raise SystemExit('No notification came')
sh('cmd statusbar expand-notifications'); time.sleep(2); shot('notification')
print(sh('dumpsys notification --noredact | grep -A40 "pkg=app.tammat" | grep -E "android.title|android.text|actions" | head', ok=False))
x, y = find('Walk 20|مشي ٢٠'); sh('input swipe %d %d %d %d 600' % (x, y, x, y + 500)); time.sleep(2); shot('notification-open')
tap('^\\s*(Done|DONE|تمّت)\\s*$'); time.sleep(1); sh('cmd statusbar collapse'); opened(); shot('marked')
find('Done today|أنجزتها اليوم|Day complete|أتممت يومك')
force_stop(); opened(); find('Done today|أنجزتها اليوم|Day complete|أتممت يومك'); shot('after-restart')
x, y = find('Walk 20|مشي ٢٠'); sh('input swipe 250 %d 850 %d 250' % (y, y + 40)); time.sleep(2); shot('yesterday')
if 'Walk 20' in screen(): raise SystemExit('The swipe did not open yesterday')
rx, ry = find('Back to today|عد إلى اليوم'); tap('Back to today|عد إلى اليوم'); find('Walk 20|مشي ٢٠'); print('The ring goes back to today')
# the first tap right after a swipe must count (Android's web view used to spend it on stopping the swipe)
x, y = find('Walk 20|مشي ٢٠'); sh('input swipe 250 %d 850 %d 120; input tap %d %d' % (y, y + 40, rx, ry)); time.sleep(2); shot('tap-after-swipe')
if 'Walk 20' not in screen(): raise SystemExit('The first tap after a swipe was lost')
print('The first tap after a swipe counts')
x, y = find('Walk 20|مشي ٢٠'); sh('input swipe 250 %d 850 %d 250' % (y, y + 40)); time.sleep(2)
sh('input swipe 850 1500 250 1500 250'); time.sleep(2); find('Walk 20|مشي ٢٠'); print('Swiping between days works')
for t in ['Progress|التقدّم', 'Habits|العادات']: tap('^\\s*(%s)\\s*$' % t); shot(t.split('|')[0].lower())
tap('^\\s*(Progress|التقدّم)\\s*$'); tap('^(Your plant|Your tree|نبتتك|شجرتك)'); x, y = find('Tap a twig|المس غصن'); shot('tree')
sh('input tap %d %d' % (x, y - 350)); find('Back to the tree|العودة إلى الشجرة'); shot('tree-twig'); sh('input keyevent KEYCODE_BACK'); time.sleep(1); find('Tap a twig|المس غصن'); print('Touching the tree works')
sh('input keyevent KEYCODE_BACK'); time.sleep(1)
tap('^\\s*(Habits|العادات)\\s*$')
tap('Settings|الإعدادات'); shot('settings')
open('phone-basics-ok', 'w').close() # reminders, saving and the main screens work: the file is good enough to try
# ---- a habit's own reminder with the app closed, the way people close it
def shown(title): return title in sh('dumpsys notification --noredact | grep "android.title"', ok=False)
def swipe_away():
    sh('input keyevent KEYCODE_HOME'); time.sleep(1); sh('input keyevent KEYCODE_APP_SWITCH'); time.sleep(3); sh('input swipe 540 1200 540 100 200'); time.sleep(2); sh('input keyevent KEYCODE_HOME')
    sh('am kill ' + APP, ok=False); time.sleep(1); print('app process after closing: [%s]' % sh('pidof ' + APP, ok=False).strip(), flush=True)
def comes(title, day, clock, name):
    print(sh('su root date %s%s%s.45' % (day, clock, year), ok=False).strip(), flush=True)
    for _ in range(20):
        time.sleep(3)
        if shown(title): print('reminder arrived:', name, flush=True); break
    else: shot('no-reminder'); print(sh('dumpsys alarm | grep -B2 -A8 tammat | head -60', ok=False)); raise SystemExit('No reminder: ' + name)
    sh('cmd statusbar expand-notifications'); find(title, 15); shot('reminder-' + name); print('reminder seen on the screen:', name, flush=True); tap('Clear all|مسح الكل', 5); sh('cmd statusbar collapse', ok=False); time.sleep(1)
def tomorrow(n): return time.strftime('%m%d', time.localtime(time.mktime(time.strptime(year + day, '%Y%m%d')) + n * 86400 + 7200))
def edit(): tap('^\\s*(Habits|العادات)\\s*$'); tap('Walk 20|مشي ٢٠'); tap('^Edit|^تعديل')
# an edited time, closed at once after saving
edit(); tap('Choose time|اختيار الساعة'); tap('^\\s*(AM|ص)\\s*$'); tap('^\\s*(Done|تم)\\s*$'); x, y = find('^\\s*(Save|حفظ)\\s*$')
sh('input tap %d %d; input keyevent KEYCODE_HOME; sleep 0.4; am kill %s' % (x, y, APP), ok=False); swipe_away()
comes('Walk 20', tomorrow(1), '0759', 'edited-time')
# a new habit of one's own, at the time the editor suggests (8 PM)
opened(); write(''); tap('^\\s*(Save|حفظ)\\s*$'); swipe_away()
comes('New habit', tomorrow(1), '1959', 'new-habit')
# after the phone restarts (its alarms are gone, and it tells the app)
force_stop(); opened(); swipe_away()
sh('su root am broadcast -a android.intent.action.BOOT_COMPLETED -p ' + APP, ok=False); time.sleep(2)
comes('Walk 20', tomorrow(2), '0759', 'after-restart')
opened(); tap('Settings|الإعدادات')
# the prayer city from the phone's location (a stand-in for the network provider says Alexandria)
sh('appops set com.android.shell android:mock_location allow', ok=False)
where = 'cmd location providers set-test-provider-location network --location 31.2,29.92 --accuracy 500'
print(sh('cmd location providers add-test-provider network; cmd location providers set-test-provider-enabled network true; ' + where, ok=False))
tap('^Prayer times$|^مواقيت الصلاة$', only={'checkable': 'true'}); tap('Use my (current )?location|استخدم موقعي'); time.sleep(2); shot('location-permission')
tap('While using the app|أثناء استخدام التطبيق')
for _ in range(3): sh(where, ok=False); time.sleep(1)
shot('location'); tap('^Prayer time settings|^إعدادات المواقيت'); find('Alexandria|الإسكندرية'); shot('prayer-times'); sh('input keyevent KEYCODE_BACK'); time.sleep(1)
# the app lock, with a PIN on the phone
sh('locksettings set-pin 1234')
def asking(): return re.search('BiometricPrompt|Credential', sh('dumpsys window | grep mCurrentFocus', ok=False)) is not None
def pin():
    # the phone's own PIN screen can be slow to come; a PIN typed before it would go nowhere
    end = time.time() + 15
    while time.time() < end and not asking(): time.sleep(.5)
    print('PIN screen:', sh('dumpsys window | grep mCurrentFocus', ok=False).strip(), flush=True)
    time.sleep(1); sh('input text 1234'); time.sleep(1); sh('input keyevent KEYCODE_ENTER'); time.sleep(3)
sh('input swipe 500 700 500 2000 200'); time.sleep(1); tap('Lock app|قفل التطبيق', only={'checkable': 'true'}); pin()
find('Lock app|قفل التطبيق', only={'checked': 'true'}); time.sleep(1); print('The lock is on')
force_stop(); start(); end = time.time() + 20
while time.time() < end and not asking(): time.sleep(.5)
ui = screen(); shot('locked')
if not asking() or 'Your habits today' in ui:
    print('In front:', sh('dumpsys window | grep mCurrentFocus', ok=False).strip()); print(ui[:3000]); print(sh('logcat -d -t 3000 | grep -iE "tammat|biometric|Capacitor" | tail -60', ok=False))
    raise SystemExit('The app opened without the lock')
pin(); find('Your habits today|عاداتك اليوم'); print('The lock works')
tap('Settings|الإعدادات'); tap('Lock app|قفل التطبيق', only={'checkable': 'true'}); pin(); sh('locksettings clear --old 1234', ok=False)
[sh('input swipe 500 1800 500 700 300') for _ in range(2)]; tap('Backup and restore|النسخ الاحتياطي'); tap('Create backup now|إنشاء نسخة'); time.sleep(2); shot('backup')
files = sh('ls /sdcard/Documents/Tammat', ok=False); print(files)
if 'tammat-' not in files: raise SystemExit('The backup file is not in Documents/Tammat')
sh('input keyevent KEYCODE_BACK'); sh('input keyevent KEYCODE_BACK'); time.sleep(1); shot('back')
# the separate app with a made-up year, beside this one
year_apk = APK.replace('tammat.apk', 'tammat-year.apk')
if os.path.exists(year_apk):
    adb('install', '-r', year_apk); sh('am start -W -n app.tammat.habits.year/app.tammat.habits.MainActivity'); time.sleep(8)
    find('Drink water|شرب الماء', 40); shot('year-today'); tap('^\\s*(Progress|التقدّم)\\s*$'); time.sleep(2); shot('year-progress')
    opened(); time.sleep(2); ui = screen(); shot('own-habits-after-year')
    if 'New habit' not in ui or 'Drink water' in ui: raise SystemExit('The year app changed the habits of the other app')
    print('The year app opens full, and the other app keeps its own habits')
crash = sh('logcat -d -b crash', ok=False).strip(); print(crash[-3000:])
errors = [l for l in sh('logcat -d', ok=False).split('\n') if 'Capacitor/Console' in l and ' E ' in l]; print('\n'.join(errors[:20]))
if 'tammat' in crash or errors: raise SystemExit('The app reported errors')
print('The phone check passed')
