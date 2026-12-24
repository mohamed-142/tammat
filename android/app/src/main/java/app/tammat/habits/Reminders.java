package app.tammat.habits;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Keeps the list of coming notifications that the app worked out, and shows each one at its time.
 * Only the next one is set as an alarm; showing it sets the one after it.
 */
final class Reminders {

    static final String FIRE = "app.tammat.habits.FIRE", DONE = "app.tammat.habits.DONE", LATER = "app.tammat.habits.LATER";
    private static final String ITEMS = "items", MARKS = "marks", TEXTS = "texts", CHANNEL = "habits";
    private static final long HOUR = 3600_000L, TOO_LATE = 3 * HOUR;

    private Reminders() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("reminders", Context.MODE_PRIVATE);
    }

    private static JSONArray list(Context c, String name) {
        try {
            return new JSONArray(prefs(c).getString(name, "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    /** Replaces the plan. "An hour later" reminders stay, unless their habit was done meanwhile. */
    static synchronized void set(Context c, JSONArray items, Set<String> doneKeys, JSONObject texts) throws JSONException {
        // Something may be due that the phone has not shown yet: a late alarm, or one that a battery saver dropped.
        // The new plan only holds what is still to come, so it is shown now.
        showDue(c, doneKeys);
        JSONArray old = list(c, ITEMS), next = new JSONArray();
        for (int i = 0; i < items.length(); i++) next.put(items.getJSONObject(i));
        for (int i = 0; i < old.length(); i++) {
            JSONObject o = old.getJSONObject(i);
            if (o.optBoolean("snoozed") && !doneKeys.contains(o.optString("key"))) next.put(o);
        }
        prefs(c).edit().putString(ITEMS, next.toString()).putString(TEXTS, texts.toString()).commit();
        for (String k : doneKeys) NotificationManagerCompat.from(c).cancel(k, 1);
        setAlarm(c);
    }

    /** The habits marked from a notification since the app last asked. */
    static synchronized JSONArray takeMarks(Context c) {
        JSONArray m = list(c, MARKS);
        prefs(c).edit().remove(MARKS).commit();
        return m;
    }

    private static long timeOf(JSONObject o) {
        String wall = o.optString("wall");
        if (!wall.isEmpty()) {
            try {
                return LocalDateTime.parse(wall).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
            } catch (RuntimeException e) {
                return o.optLong("at");
            }
        }
        return o.optLong("at");
    }

    private static PendingIntent alarm(Context c, int id) {
        Intent i = new Intent(c, ReminderReceiver.class).setAction(FIRE);
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static synchronized void setAlarm(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        JSONArray items = list(c, ITEMS);
        long next = Long.MAX_VALUE;
        for (int i = 0; i < items.length(); i++) next = Math.min(next, timeOf(items.optJSONObject(i)));
        if (next == Long.MAX_VALUE) {
            am.cancel(alarm(c, 1));
            am.cancel(alarm(c, 2));
            return;
        }
        next = Math.max(next, System.currentTimeMillis() + 500);
        boolean exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms();
        if (exact) {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, alarm(c, 1));
            am.cancel(alarm(c, 2));
        } else {
            // Without that permission: at most ten minutes late while the phone is in use, and still delivered when it sleeps
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, alarm(c, 1));
            am.setWindow(AlarmManager.RTC_WAKEUP, next, 10 * 60_000L, alarm(c, 2));
        }
    }

    /** Shows what is due, drops it from the list, and sets the next alarm. */
    static synchronized void fire(Context c) {
        showDue(c, new HashSet<>());
        setAlarm(c);
    }

    private static void showDue(Context c, Set<String> doneKeys) {
        JSONArray items = list(c, ITEMS), rest = new JSONArray();
        Set<String> marked = marks(c);
        marked.addAll(doneKeys);
        long now = System.currentTimeMillis();
        for (int i = 0; i < items.length(); i++) {
            JSONObject o = items.optJSONObject(i);
            long at = timeOf(o);
            if (at > now + 1000) rest.put(o);
            else if (now - at < TOO_LATE && !marked.contains(o.optString("key"))) show(c, o, marked);
        }
        if (rest.length() < items.length()) prefs(c).edit().putString(ITEMS, rest.toString()).commit();
    }

    private static Set<String> marks(Context c) {
        Set<String> s = new HashSet<>();
        JSONArray m = list(c, MARKS);
        for (int i = 0; i < m.length(); i++) s.add(m.optString(i));
        return s;
    }

    private static PendingIntent action(Context c, String action, JSONObject o, String key) {
        Intent i = new Intent(c, ReminderReceiver.class).setAction(action).putExtra("key", key).putExtra("item", o.toString());
        return PendingIntent.getBroadcast(c, (action + key).hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void show(Context c, JSONObject o, Set<String> marked) {
        NotificationManagerCompat nm = NotificationManagerCompat.from(c);
        if (!nm.areNotificationsEnabled()) return;
        String key = o.optString("key"), body = o.optString("body");
        JSONArray left = o.optJSONArray("left"), bodies = o.optJSONArray("bodies");
        if (left != null && bodies != null) {
            int n = 0;
            for (int i = 0; i < left.length(); i++) if (!marked.contains(left.optString(i))) n++;
            if (n == 0) return;
            body = bodies.optString(n - 1);
        }
        JSONObject t;
        try {
            t = new JSONObject(prefs(c).getString(TEXTS, "{}"));
        } catch (JSONException e) {
            t = new JSONObject();
        }
        NotificationChannel ch = new NotificationChannel(CHANNEL, t.optString("channel", "Reminders"), NotificationManager.IMPORTANCE_DEFAULT);
        c.getSystemService(NotificationManager.class).createNotificationChannel(ch);

        Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(c.getColor(R.color.brand))
            .setContentTitle(o.optString("title"))
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setContentIntent(PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        boolean habit = !key.contains(":@");
        if (habit && !o.optBoolean("count")) b.addAction(0, t.optString("done", "Done"), action(c, DONE, o, key));
        if (habit) b.addAction(0, t.optString("later", "In 1 hour"), action(c, LATER, o, key));
        try {
            nm.notify(key, 1, b.build());
        } catch (SecurityException e) {
            // the permission was taken away a moment ago
        }
    }

    static synchronized void done(Context c, String key) {
        JSONArray m = list(c, MARKS);
        if (!marks(c).contains(key)) m.put(key);
        prefs(c).edit().putString(MARKS, m.toString()).commit();
        NotificationManagerCompat.from(c).cancel(key, 1);
        RemindersPlugin.marked();
    }

    static synchronized void later(Context c, String key, String item) throws JSONException {
        JSONObject o = new JSONObject(item);
        o.remove("wall");
        o.put("at", System.currentTimeMillis() + HOUR).put("snoozed", true);
        JSONArray items = list(c, ITEMS);
        items.put(o);
        prefs(c).edit().putString(ITEMS, items.toString()).commit();
        NotificationManagerCompat.from(c).cancel(key, 1);
        setAlarm(c);
    }
}
