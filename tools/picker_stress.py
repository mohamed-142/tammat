# temporary: opens and closes the time picker many times to see whether the emulator survives
import os, sys
src = open(os.path.join(os.path.dirname(__file__), 'phone_check.py')).read().split("# jump to a minute before")[0]
exec(src)
tap('^\\s*(Habits|العادات)\\s*$'); tap('Walk 20|مشي ٢٠'); tap('^Edit|^تعديل')
for i in range(25):
    tap('Choose time|اختيار الساعة'); tap('^\\s*(%s)\\s*$' % ('AM' if i % 2 else 'PM')); tap('^\\s*(Done|تم)\\s*$'); print('picker', i + 1, flush=True)
print('The picker survived')
