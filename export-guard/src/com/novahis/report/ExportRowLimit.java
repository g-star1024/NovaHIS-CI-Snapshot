package com.novahis.report;

public final class ExportRowLimit {
    public static final int DETAIL_ROWS = 50000;

    private ExportRowLimit() {
    }

    public static void checkDetailRows(int rows) {
        if (rows > DETAIL_ROWS) {
            throw new IllegalArgumentException("导出超过 50000 行，请缩小查询范围");
        }
    }
}
