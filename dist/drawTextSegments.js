"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.drawTextSegments = void 0;
const pdf_lib_incremental_save_1 = require("pdf-lib-incremental-save");
const drawTextSegments = (lines, base) => {
    const { x: x0, y: y0, font: fontObj, fontName: baseName, size: baseSize, color: baseColor = (0, pdf_lib_incremental_save_1.rgb)(0, 0, 0), rotate: baseRotate = (0, pdf_lib_incremental_save_1.degrees)(0), xSkew: baseXSkew = (0, pdf_lib_incremental_save_1.degrees)(0), ySkew: baseYSkew = (0, pdf_lib_incremental_save_1.degrees)(0), lineHeight = baseSize + 2, } = base;
    return lines.flatMap((line, rowIdx) => {
        let cursorX = x0;
        return line.segments.flatMap((segment) => {
            const { texto, font = fontObj, fontName = baseName, size = baseSize, color = baseColor, rotate = baseRotate, xSkew = baseXSkew, ySkew = baseYSkew, } = segment;
            const gap = 5;
            const textWidth = font.widthOfTextAtSize(texto, size);
            const characterSpacingOp = (0, pdf_lib_incremental_save_1.setCharacterSpacing)(0);
            const ops = (0, pdf_lib_incremental_save_1.drawText)(font.encodeText(texto), {
                x: cursorX,
                y: y0 - lineHeight * rowIdx,
                font: fontName,
                size,
                color,
                rotate,
                xSkew,
                ySkew,
            });
            cursorX += textWidth + gap;
            return [characterSpacingOp, ...ops];
        });
    });
};
exports.drawTextSegments = drawTextSegments;
