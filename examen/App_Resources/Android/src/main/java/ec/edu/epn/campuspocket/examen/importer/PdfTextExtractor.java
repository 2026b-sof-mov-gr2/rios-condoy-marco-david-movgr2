package ec.edu.epn.campuspocket.examen.importer;

import android.content.Context;
import android.util.Log;

import com.tom_roush.pdfbox.android.PDFBoxResourceLoader;
import com.tom_roush.pdfbox.pdmodel.PDDocument;
import com.tom_roush.pdfbox.text.PDFTextStripper;
import com.tom_roush.pdfbox.text.TextPosition;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Extractor de texto con posiciones desde PDF (equivalente a PdfTextExtractor.kt).
 * Sobrescribe PDFTextStripper.processTextPosition para agrupar glifos en fragmentos.
 * Inicializa PDFBoxResourceLoader una sola vez.
 */
public class PdfTextExtractor {

    private static final String TAG = "PdfTextExtractor";
    private static boolean sInitialized = false;

    /**
     * Fragmento de texto con posición en la página.
     * Equivalente a PositionedText.kt: { page, x, y, width, text }
     */
    public static class PositionedText {
        public final int page;
        public final float x;
        public final float y;
        public final float width;
        public final String text;

        public PositionedText(int page, float x, float y, float width, String text) {
            this.page = page;
            this.x = x;
            this.y = y;
            this.width = width;
            this.text = text;
        }

        public JSONObject toJson() throws JSONException {
            JSONObject json = new JSONObject();
            json.put("page", page);
            json.put("x", x);
            json.put("y", y);
            json.put("width", width);
            json.put("text", text);
            return json;
        }
    }

    /**
     * Inicializa PDFBoxResourceLoader (una sola vez por proceso).
     * Debe llamarse antes de cualquier operación con PDFBox.
     */
    public static synchronized void initialize(Context context) {
        if (!sInitialized) {
            PDFBoxResourceLoader.init(context);
            sInitialized = true;
            Log.d(TAG, "PDFBoxResourceLoader inicializado");
        }
    }

    /**
     * Extrae fragmentos de texto con posición desde un PDF.
     *
     * @param context   Contexto de la app (para inicializar PDFBoxResourceLoader)
     * @param inputStream InputStream del PDF (desde contentResolver.openInputStream(uri))
     * @return Lista de PositionedText (uno por fragmento de texto con posición)
     */
    public static List<PositionedText> extract(Context context, InputStream inputStream) throws Exception {
        initialize(context);

        List<PositionedText> result = new ArrayList<>();

        PDDocument document = PDDocument.load(inputStream);
        try {
            int pageCount = document.getNumberOfPages();
            Log.d(TAG, "PDF pages: " + pageCount);

            for (int pageIndex = 0; pageIndex < pageCount; pageIndex++) {
                final int pageNum = pageIndex + 1; // 1-based
                final List<PositionedText> pageFragments = new ArrayList<>();

                PDFTextStripper stripper = new PDFTextStripper() {
                    @Override
                    protected void processTextPosition(TextPosition text) {
                        String character = text.getUnicode();
                        if (character == null || character.isEmpty()) {
                            return;
                        }

                        // Coordenadas: x, y (origen esquina superior izquierda, y hacia abajo)
                        // width: ancho del carácter
                        // pageNum: página actual (1-based)
                        pageFragments.add(new PositionedText(
                                pageNum,
                                text.getX(),
                                text.getY(),
                                text.getWidth(),
                                character
                        ));
                    }

                    @Override
                    protected void writeString(String text, List<TextPosition> textPositions) {
                        // No escribimos el texto plano, solo recolectamos posiciones en processTextPosition
                    }
                };

                stripper.setStartPage(pageNum);
                stripper.setEndPage(pageNum);
                stripper.getText(document); // Esto dispara processTextPosition para cada carácter

                // Agrupar caracteres contiguos en la misma línea en "palabras"/fragmentos
                List<PositionedText> merged = mergeFragments(pageFragments);
                result.addAll(merged);
            }
        } finally {
            document.close();
        }

        Log.d(TAG, "Extraídos " + result.size() + " fragmentos de texto");
        return result;
    }

    /**
     * Agrupa caracteres contiguos (misma línea Y, X cercano) en fragmentos de "palabras".
     * Reglas simples: mismo Y (±2pt), X contiguo (gap < 5pt).
     */
    private static List<PositionedText> mergeFragments(List<PositionedText> fragments) {
        if (fragments.isEmpty()) return fragments;

        // Ordenar por Y descendente (arriba -> abajo), luego X ascendente (izq -> der)
        fragments.sort((a, b) -> {
            int yCmp = Float.compare(b.y, a.y); // Y mayor = más arriba
            if (yCmp != 0) return yCmp;
            return Float.compare(a.x, b.x);
        });

        List<PositionedText> merged = new ArrayList<>();
        StringBuilder currentText = new StringBuilder();
        Float currentX = null;
        Float currentY = null;
        Float currentWidth = 0f;
        int currentPage = -1;

        for (PositionedText f : fragments) {
            boolean sameLine = (currentY != null && Math.abs(f.y - currentY) <= 2f);
            boolean contiguousX = (currentX != null && f.x - (currentX + currentWidth) <= 5f);
            boolean samePage = (currentPage == f.page);

            if (sameLine && contiguousX && samePage) {
                // Continuar fragmento actual
                currentText.append(f.text);
                currentWidth = (f.x + f.width) - currentX;
            } else {
                // Guardar fragmento anterior
                if (currentText.length() > 0) {
                    merged.add(new PositionedText(currentPage, currentX, currentY, currentWidth, currentText.toString()));
                }
                // Iniciar nuevo fragmento
                currentText = new StringBuilder(f.text);
                currentX = f.x;
                currentY = f.y;
                currentWidth = f.width;
                currentPage = f.page;
            }
        }

        // Último fragmento
        if (currentText.length() > 0) {
            merged.add(new PositionedText(currentPage, currentX, currentY, currentWidth, currentText.toString()));
        }

        return merged;
    }

    /**
     * Convierte lista de PositionedText a JSON string para pasar a TypeScript.
     */
    public static String toJsonString(List<PositionedText> fragments) {
        JSONArray array = new JSONArray();
        for (PositionedText f : fragments) {
            try {
                array.put(f.toJson());
            } catch (JSONException e) {
                Log.e(TAG, "Error serializando fragmento", e);
            }
        }
        return array.toString();
    }

    /**
     * Método de conveniencia que extrae y devuelve JSON string directamente.
     * Para llamada desde TypeScript via JNI.
     */
    public static String extractJson(Context context, InputStream inputStream) throws Exception {
        List<PositionedText> fragments = extract(context, inputStream);
        return toJsonString(fragments);
    }
}