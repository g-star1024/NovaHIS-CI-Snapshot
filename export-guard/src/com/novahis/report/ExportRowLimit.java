package com.novahis.report;

public final class ExportRowLimit {
    public static final int DETAIL_ROWS = 50000;

    private ExportRowLimit() {
    }

    public static void checkDetailRows(int rows) {
        checkRows(rows, DETAIL_ROWS);
    }

    public static void checkRows(int rows, int maxRows) {
        if (rows > maxRows) {
            throw new IllegalArgumentException("导出超过 " + maxRows + " 行，请缩小查询范围");
        }
    }
}
