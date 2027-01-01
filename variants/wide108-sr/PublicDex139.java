// Keep the public APK's common Android / Kotlin libraries while dropping the
// bundled navigation SDK, its UI, and the key manager from the pinned base.
import com.android.tools.smali.dexlib2.DexFileFactory;
import com.android.tools.smali.dexlib2.Opcodes;
import com.android.tools.smali.dexlib2.writer.io.FileDataStore;
import brut.androlib.mod.SmaliMod;
import com.android.tools.smali.baksmali.Baksmali;
import com.android.tools.smali.baksmali.BaksmaliOptions;
import com.android.tools.smali.dexlib2.writer.builder.DexBuilder;
import java.nio.file.Files;
import java.nio.file.Path;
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
        // The pinned apktool provides Baksmali and DexBuilder, matching
        // wide69/Dalvik.java. Class descriptors come from the .class line
        // because filenames can be escaped or de-duplicated by baksmali.
        var options = new BaksmaliOptions();
        options.localsDirective = true;
        options.debugInfo = true;
        for (int i : new int[]{2, 5}) {
            String entry = "classes" + i + ".dex";
            var dex = new DexBuilder(api);
            int removed = 0, kept = 0, shared = 0;
            for (int index : (i == 5 ? new int[]{5,7} : new int[]{2})) {
                var dir = Path.of(args[1], "public" + index);
                Files.createDirectories(dir);
                var original = apk.getEntry("classes" + index + ".dex").getDexFile();
                Baksmali.disassembleDexFile(original, dir.toFile(),
                        Runtime.getRuntime().availableProcessors(), options);
                int total = 0;
                try (var files = Files.walk(dir)) {
                    for (var path : files.filter(f -> f.toString().endsWith(".smali")).sorted().toList()) {
                        String descriptor;
                        try (var lines = Files.lines(path)) {
                            var line = lines.filter(t -> t.startsWith(".class ")).findFirst().orElseThrow();
                            descriptor = line.substring(line.lastIndexOf(' ') + 1);
                        }
                        total++;
                        if (index == 7 && descriptor.equals("Lcom/google/android/libraries/navigation/internal/abt/ba$$ExternalSyntheticBackportWithForwarding0;")) {
                            // D8 shared this atomic compare-and-set with Kotlin coroutines.
                            shared++;
                        } else if (excluded(descriptor)) {
                            removed++;
                            continue;
                        } else if (index == 7) {
                            throw new IllegalStateException("Unexpected shared class " + descriptor);
                        }
                        if (!SmaliMod.assembleSmaliFile(path.toFile(), dex, 31))
                            throw new IllegalStateException("Invalid smali " + path);
                        kept++;
                    }
                }
                int expected = index == 2 ? 6709 : index == 5 ? 9791 : 15140;
                if (total != expected) throw new IllegalStateException("Unexpected classes" + index + " size " + total);
            }
            if (kept != (i == 2 ? 6490 : 3361) || shared != (i == 2 ? 0 : 1))
                throw new IllegalStateException("Unrecognized " + entry + " kept " + kept);
            dex.writeTo(new FileDataStore(new File(args[1], entry)));
            System.out.println("Removed " + removed + " bundled classes, retained " + kept + " classes in " + entry);
        }
    }
}
