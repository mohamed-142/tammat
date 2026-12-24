package app.tammat.habits;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.KeyguardManager;
import android.content.Context;
import android.location.Location;
import android.location.LocationManager;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.WindowManager;
import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.core.location.LocationManagerCompat;
import androidx.core.os.CancellationSignal;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.List;

/** The phone's approximate place, for prayer times, and its fingerprint or screen lock, for the app lock. */
@CapacitorPlugin(name = "Phone", permissions = @Permission(alias = "place", strings = { Manifest.permission.ACCESS_COARSE_LOCATION }))
public class PhonePlugin extends Plugin {

    /** A position this new is used as it is; an older one only when the phone finds no new one, and never past RECENT. */
    private static final long FRESH = 2 * 60_000L;
    private static final long RECENT = 30 * 60_000L;
    /** Metres. Anything vaguer could name the wrong city. */
    private static final float VAGUE = 10_000f;
    private static final int KEYS = BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL;

    @PluginMethod
    public void locate(PluginCall call) {
        if (getPermissionState("place") == PermissionState.GRANTED) find(call);
        else if (call.getBoolean("ask", false)) requestPermissionForAlias("place", call, "asked");
        else call.reject("denied");
    }

    @PermissionCallback
    private void asked(PluginCall call) {
        if (getPermissionState("place") == PermissionState.GRANTED) find(call);
        else call.reject("denied");
    }

    @SuppressLint("MissingPermission")
    private void find(PluginCall call) {
        LocationManager lm = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
        List<String> on = lm.getProviders(true);
        Location last = null;
        for (String p : on) {
            Location l = known(lm, p);
            if (l != null && usable(l, RECENT) && (last == null || l.getTime() > last.getTime())) last = l;
        }
        if (last != null && usable(last, FRESH)) {
            answer(call, last);
            return;
        }
        String provider = null;
        for (String p : new String[] { "fused", LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER }) if (provider == null && on.contains(p)) provider = p;
        if (provider == null) {
            finish(call, last);
            return;
        }
        final Location old = last;
        final boolean[] answered = { false };
        CancellationSignal stop = new CancellationSignal();
        Handler main = new Handler(Looper.getMainLooper());
        main.postDelayed(() -> {
            if (answered[0]) return;
            answered[0] = true;
            stop.cancel();
            finish(call, old);
        }, 15_000);
        try {
            LocationManagerCompat.getCurrentLocation(lm, provider, stop, ContextCompat.getMainExecutor(getContext()), (l) -> {
                if (answered[0]) return;
                answered[0] = true;
                finish(call, l != null && usable(l, RECENT) ? l : old);
            });
        } catch (SecurityException e) {
            answered[0] = true;
            finish(call, old);
        }
    }

    @SuppressLint("MissingPermission")
    private static Location known(LocationManager lm, String provider) {
        try {
            return lm.getLastKnownLocation(provider);
        } catch (SecurityException e) {
            return null; // GPS needs the precise permission, which this app does not ask for
        }
    }

    private static boolean usable(Location l, long age) {
        long ns = SystemClock.elapsedRealtimeNanos() - l.getElapsedRealtimeNanos();
        return ns / 1_000_000L < age && (!l.hasAccuracy() || l.getAccuracy() <= VAGUE);
    }

    private static void finish(PluginCall call, Location l) {
        if (l == null) call.reject("none");
        else answer(call, l);
    }

    private static void answer(PluginCall call, Location l) {
        call.resolve(new JSObject().put("lat", l.getLatitude()).put("lng", l.getLongitude()));
    }

    @PluginMethod
    public void canLock(PluginCall call) {
        call.resolve(new JSObject().put("ok", BiometricManager.from(getContext()).canAuthenticate(KEYS) == BiometricManager.BIOMETRIC_SUCCESS));
    }

    @PluginMethod
    public void unlock(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            // The person removed the phone's own lock: nothing is left to check against, and their habits must stay reachable
            if (!((KeyguardManager) getContext().getSystemService(Context.KEYGUARD_SERVICE)).isDeviceSecure()) {
                call.resolve(new JSObject().put("ok", true));
                return;
            }
            BiometricPrompt prompt = new BiometricPrompt(getActivity(), ContextCompat.getMainExecutor(getContext()), new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                    call.resolve(new JSObject().put("ok", true));
                }

                @Override
                public void onAuthenticationError(int code, @NonNull CharSequence message) {
                    call.resolve(new JSObject().put("ok", false));
                }
            });
            prompt.authenticate(new BiometricPrompt.PromptInfo.Builder().setTitle(call.getString("title", "")).setAllowedAuthenticators(KEYS).build());
        });
    }

    @PluginMethod
    public void setPrivate(PluginCall call) {
        boolean on = call.getBoolean("on", false);
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            call.resolve();
        });
    }
}
