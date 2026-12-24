package app.tammat.habits;

import android.Manifest;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.lang.ref.WeakReference;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;

/** What the app's screens can ask of the phone's notifications. */
@CapacitorPlugin(name = "Reminders", permissions = @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS }))
public class RemindersPlugin extends Plugin {

    private static WeakReference<RemindersPlugin> running = new WeakReference<>(null);

    @Override
    public void load() {
        running = new WeakReference<>(this);
    }

    /** A habit was marked from its notification while the app is open. */
    static void marked() {
        RemindersPlugin p = running.get();
        if (p != null) p.notifyListeners("marked", new JSObject());
    }

    private void answer(PluginCall call) {
        call.resolve(new JSObject().put("granted", NotificationManagerCompat.from(getContext()).areNotificationsEnabled()));
    }

    @PluginMethod
    public void check(PluginCall call) {
        answer(call);
    }

    @PluginMethod
    public void ask(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) answer(call);
        else requestPermissionForAlias("notifications", call, "asked");
    }

    @PermissionCallback
    private void asked(PluginCall call) {
        answer(call);
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        if (i.resolveActivity(getContext().getPackageManager()) == null) {
            i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getContext().getPackageName(), null));
        }
        getActivity().startActivity(i);
        call.resolve();
    }

    @PluginMethod
    public void set(PluginCall call) {
        JSArray items = call.getArray("items", new JSArray()), done = call.getArray("done", new JSArray());
        Set<String> keys = new HashSet<>();
        for (int i = 0; i < done.length(); i++) keys.add(done.optString(i));
        try {
            Reminders.set(getContext(), items, keys, call.getObject("texts", new JSObject()));
            call.resolve();
        } catch (JSONException e) {
            call.reject("The reminders could not be read", e);
        }
    }

    @PluginMethod
    public void takeMarks(PluginCall call) {
        JSONArray m = Reminders.takeMarks(getContext());
        call.resolve(new JSObject().put("keys", m));
    }
}
