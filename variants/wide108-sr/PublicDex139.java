// Keep the public APK's common Android / Kotlin libraries while dropping the
// bundled navigation SDK, its UI, and the key manager from the pinned base.
import com.android.tools.smali.dexlib2.DexFileFactory;
import com.android.tools.smali.dexlib2.Opcodes;
import com.android.tools.smali.dexlib2.writer.io.FileDataStore;
import com.android.tools.smali.dexlib2.writer.pool.DexPool;
import java.io.File;

class PublicDex139 {
    private static boolean excluded(String name) {
        return name.startsWith("Lcom/navdashn/") ||
               name.startsWith("Lcom/navipilot/google/") ||
               name.startsWith("Lcom/google/android/apps/gmm/") ||
               name.startsWith("Lcom/google/android/libraries/") ||
               name.startsWith("Lcom/google/android/gms/maps/") ||
               name.startsWith("Lcom/google/android/gms/internal/maps/");
    }

    public static void main(String[] args) throws Exception {
        var api = new Opcodes(31, -1);
        var apk = DexFileFactory.loadDexContainer(new File(args[0]), api);
        for (int i : new int[]{2, 5}) {
            String entry = "classes" + i + ".dex";
            var pool = new DexPool(api);
            int removed = 0;
            for (var cls : apk.getEntry(entry).getDexFile().getClasses()) {
                if (excluded(cls.getType())) removed++;
                else pool.internClass(cls);
            }
            if (removed < 200) throw new IllegalStateException("Unrecognized " + entry);
            if (i == 5) {
                // D8 shared a single compareAndSet helper with Kotlin coroutines
                // across three dex files. Preserve only this atomic utility from
                // classes7. It has no maps code, resources or dependencies.
                int kept = 0;
                for (var cls : apk.getEntry("classes7.dex").getDexFile().getClasses()) {
                    if (cls.getType().equals("Lcom/google/android/libraries/navigation/internal/abt/ba$$ExternalSyntheticBackportWithForwarding0;")) {
                        pool.internClass(cls);
                        kept++;
                    } else if (!excluded(cls.getType())) {
                        throw new IllegalStateException("Unexpected shared class " + cls.getType());
                    }
                }
                if (kept != 1) throw new IllegalStateException("Missing Kotlin helper");
            }
            var output = new FileDataStore(new File(args[1], entry));
            try { pool.writeTo(output); }
            finally { output.close(); }
            System.out.println("Removed " + removed + " bundled classes from " + entry);
        }
    }
}
