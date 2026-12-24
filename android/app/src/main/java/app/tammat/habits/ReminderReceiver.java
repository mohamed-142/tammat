package app.tammat.habits;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import org.json.JSONException;

/** Wakes up for a due reminder, for the two buttons on it, and after a restart or a clock change. */
public class ReminderReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context c, Intent intent) {
        String action = intent.getAction() == null ? "" : intent.getAction(), key = intent.getStringExtra("key");
        if (action.equals(Reminders.FIRE)) Reminders.fire(c);
        else if (action.equals(Reminders.DONE) && key != null) Reminders.done(c, key);
        else if (action.equals(Reminders.LATER) && key != null) {
            try {
                Reminders.later(c, key, intent.getStringExtra("item"));
            } catch (JSONException e) {
                Reminders.setAlarm(c);
            }
        } else Reminders.setAlarm(c);
    }
}
