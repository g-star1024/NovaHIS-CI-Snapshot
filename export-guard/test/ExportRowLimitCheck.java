import com.novahis.report.ExportRowLimit;

public class ExportRowLimitCheck {
    public static void main(String[] args) {
        ExportRowLimit.checkDetailRows(0);
        ExportRowLimit.checkDetailRows(ExportRowLimit.DETAIL_ROWS);
        try {
            ExportRowLimit.checkDetailRows(ExportRowLimit.DETAIL_ROWS + 1);
            throw new AssertionError("50001 rows must be rejected");
        } catch (IllegalArgumentException expected) {
            if (!"导出超过 50000 行，请缩小查询范围".equals(expected.getMessage())) {
                throw new AssertionError("Unexpected error message: " + expected.getMessage());
            }
        }
        System.out.println("export row limit: 0 and 50000 allowed; 50001 rejected");
    }
}
